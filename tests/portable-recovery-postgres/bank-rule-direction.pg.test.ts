import { beforeAll, afterAll, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { createSession } from '@/lib/sessions';
import { POST as auto } from '@/app/api/reconciliation/auto/route';
import { matchingActiveRules } from '@/lib/services/apply-all-engine';
import { resolveApplyAllRule } from '@/lib/services/rule-precedence-apply-all-resolver';
import { resolveImportRule } from '@/lib/services/rule-precedence-import-resolver';
import { evaluateWinningRule } from '@/lib/services/rule-matching-engine';
import { createTestCompany, createTestCompanyMember, createTestUser, createTestGlAccount, createTestBankAccount, createTestBankStatement, createTestBankTransaction, createTestJournalEntry } from '../helpers/factories';

const url = new URL(process.env.DATABASE_URL ?? '');
if (url.hostname !== '127.0.0.1' || url.pathname !== '/accountexpress_bootstraptest' || !url.port || url.port === '5432' || url.port === '55481' || process.env.NODE_ENV !== 'test') throw new Error('Refusing any non-disposable database');
beforeAll(async () => {
  const [identity] = await db.$queryRaw<{name:string}[]> `SELECT current_database() AS name`;
  expect(identity.name).toBe('accountexpress_bootstraptest');
  expect(await db.company.count()).toBe(0);
  delete process.env.BANK_RULE_ENGINE;
  delete process.env.RULE_ENGINE_V2_ENABLED;
  delete process.env.RULE_ENGINE_ADAPTER_ENABLED;
});
afterAll(async () => { await db.$disconnect(); });
async function fixture() {
  const tag = 'FICT-' + randomUUID().slice(0,8);
  const company = await createTestCompany(tag);
  const user = await createTestUser(tag+'@example.com');
  await createTestCompanyMember(user.id, company.id);
  const bankGL = await createTestGlAccount({companyId:company.id, code:'B'+tag, name:'Bank cash', accountType:'asset',normalBalance:'debit'});
  const first = await createTestGlAccount({companyId:company.id,code:'R'+tag,name:'Consulting revenue',accountType:'revenue',normalBalance:'credit'});
  const second = await createTestGlAccount({companyId:company.id,code:'S'+tag,name:'Other revenue',accountType:'revenue',normalBalance:'credit'});
  const bank = await createTestBankAccount(company.id, bankGL.id, tag);
  const statement = await createTestBankStatement(company.id, bank.id);
  const token = await createSession(user.id);
  const movement = (amount:number,description=tag) => createTestBankTransaction(company.id,statement.id,{date:'2025-03-10',amount,description});
  const rule = (extra: Record<string,unknown>={}) => db.bankRule.create({data:{companyId:company.id,name:tag,conditionType:'contains',conditionValue:tag,transactionDirection:'credit',glAccountId:first.id,creditGlAccountId:first.id,isActive:true,conditions:[{field:'description',operator:'contains',value:tag}],...extra}});
  const run = async (options: Record<string,unknown>={}) => {
    const response = await auto(new NextRequest('http://localhost/api/reconciliation/auto',{method:'POST',headers:{authorization:'Bearer '+token,'x-company-id':company.id,'content-type':'application/json'},body:JSON.stringify({bankAccountId:bank.id,matchByAmount:false,...options})}));
    const body = await response.json();
    console.log('AUTO',response.status,JSON.stringify(body));
    return {status:response.status,body};
  };
  const load = (id:string) => db.bankTransaction.findUniqueOrThrow({where:{id}});
  return {company, user, token, tag, bankGL, first, second, bank, statement, movement, rule, run, load};
}
import { POST as scanRules } from '@/app/api/ai-rules/scan/route';
import { POST as conversationalParse } from '@/app/api/learning/conversational-parse/route';
import { clusterCandidates, loadConfig } from '@/lib/services/entity-detector';
it('mixed bank history retains both real directions before conversational classification',async()=>{
  const f=await fixture();
  const name='Silver Maple Workshop';
  await f.movement(75,'Zelle payment from '+name);
  await f.movement(90,'Zelle payment from '+name);
  await f.movement(-35,'Zelle payment to '+name);
  const raw=await db.bankTransaction.findMany({where:{statementId:f.statement.id}});
  const facts=clusterCandidates(raw.map(t=>({description:t.description,amount:Number(t.amount),date:t.date.toISOString()})),loadConfig(),{mode:'exact',extraNumberStrip:true});
  console.log('DIRECTION_FACTS',JSON.stringify(facts.map(c=>({name:c.canonicalName,profile:c.directionProfile}))));
  const mixed=facts.find(c=>c.canonicalName.toLowerCase()===name.toLowerCase());
  expect(mixed?.occurrences).toBe(3);expect(mixed?.directionProfile.creditPct).toBeCloseTo(2/3);expect(mixed?.directionProfile.debitPct).toBeCloseTo(1/3);
  const headers={authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json','x-locale':'es'};
  const response=await scanRules(new NextRequest('http://localhost/api/ai-rules/scan?companyId='+f.company.id,{method:'POST',headers,body:'{}'}),{params:Promise.resolve({})});
  expect(response.status).toBe(200);
  const body=await response.json();const scanned=body.patterns.filter((p:any)=>p.description.toLowerCase()===name.toLowerCase());
  console.log('DIRECTION_SCAN',JSON.stringify(scanned));
  // The current UI deliberately splits a mixed entity by actual direction.
  // Verify both groups, all exact IDs, and no amount or movement lost.
  expect(scanned).toHaveLength(2);
  const incoming=scanned.find((p:any)=>p.direction==='credit'),outgoing=scanned.find((p:any)=>p.direction==='debit');
  expect(incoming).toMatchObject({occurrences:2,directionProfile:{creditPct:1,debitPct:0}});
  expect(outgoing).toMatchObject({occurrences:1,directionProfile:{creditPct:0,debitPct:1}});
  expect([...incoming.movementIds,...outgoing.movementIds].sort()).toEqual(raw.map(t=>t.id).sort());
  expect(new Set([...incoming.movementIds,...outgoing.movementIds]).size).toBe(3);
});
it('confirmed client role uses the actual chart or abstains, not a universal account number',async()=>{
  const f=await fixture();
  const name='Silver Maple Workshop';
  await db.entityContext.create({data:{companyId:f.company.id,pattern:name.toLowerCase(),role:'CLIENTE',source:'user'}});
  const headers={authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json','x-locale':'es'};
  const response=await conversationalParse(new NextRequest('http://localhost/api/learning/conversational-parse?companyId='+f.company.id,{method:'POST',headers,body:JSON.stringify({pattern:name,userInput:'Es un cliente que paga servicios de consultoria',directionProfile:{creditPct:1,debitPct:0}})}),{params:Promise.resolve({})});
  const body=await response.json();console.log('ACTUAL_CHART',response.status,JSON.stringify({code:body.data?.glAccountCode,id:body.data?.glAccountId,role:body.data?.role,expected:f.first.code,existing:f.first.id,suggestion:body.data?.suggestedGlAccount}));
  expect(response.status).toBe(200);
  const result=body.data;
  const allowed=[f.first.code,f.second.code,'',null,undefined];
  expect(allowed).toContain(result.glAccountCode);
  expect(await db.glAccount.count({where:{companyId:f.company.id}})).toBe(3);
  expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
