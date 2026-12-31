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
  const first = await createTestGlAccount({companyId:company.id,code:'R'+tag,name:'Service Revenue',accountType:'revenue',normalBalance:'credit'});
  const second = await createTestGlAccount({companyId:company.id,code:'S'+tag,name:'Other revenue',accountType:'revenue',normalBalance:'credit'});
  await createTestGlAccount({companyId:company.id,code:'AR'+tag,name:'Accounts Receivable',accountType:'asset',normalBalance:'debit'});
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
import { executeApplyAllUseCase } from '@/lib/services/apply-all-use-case';
import { bankClarificationKey,saveBankClarifications } from '@/lib/services/assistant-conversation-memory';
import { revertApplyRecord } from '@/lib/services/rollback-apply.service';
async function confirmedContext(f:Awaited<ReturnType<typeof fixture>>,id:string){
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[id]);if(!key)throw Error('Missing evidence key');
 await saveBankClarifications(f.company.id,key,[{question:'What was the purpose of the payment?',answer:'service income'}]);
}
const options=(f:Awaited<ReturnType<typeof fixture>>)=>({requirePostingReview:true,userId:f.user.id});
import { extractStatementParticipants,extractName,loadConfig } from '@/lib/services/entity-detector';
import { POST as simulate } from '@/app/api/learning/rules/simulate/route';
import { previewRuleDraft } from '@/lib/services/rule-draft-preview';
import { validateBankRuleDefinition } from '@/lib/services/bank-rule-definition';
import { localRuleDraft } from '@/lib/services/e5-local-rule-draft';
const simulation=async(f:Awaited<ReturnType<typeof fixture>>,body:unknown)=>{
 const response=await simulate(new NextRequest('http://localhost/api/learning/rules/simulate',{method:'POST',headers:{authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'},body:JSON.stringify(body)}),{params:Promise.resolve({})});
 return {status:response.status,body:await response.json()};
};
it('channel and transaction labels are not merchant identities, but genuine participants survive',()=>{
 const desc='ACH CREDIT INDN:JOHN SMITH CO ID:98765 CCD';
 expect(extractStatementParticipants(desc)).toEqual([{kind:'indn',name:'JOHN SMITH'}]);
 expect(extractName(desc,loadConfig())).toBe('JOHN SMITH');
 expect(extractStatementParticipants('Counter Credit')).toEqual([]);
 expect(extractStatementParticipants('ACME SERVICES DES:PAYMENT INDN:JOHN SMITH CO ID:42 CCD')).toEqual([{kind:'merchant',name:'ACME SERVICES'},{kind:'indn',name:'JOHN SMITH'}]);
 expect(extractStatementParticipants('ACH CREDIT SOLUTIONS LLC DES:PAYMENT')).toEqual([{kind:'merchant',name:'ACH CREDIT SOLUTIONS LLC'}]);
});
it('wizard simulator and draft preview agree on normalized text and the explicitly selected direction',async()=>{
 const f=await fixture();await f.movement(-50,'WORKSHOP   EXAMPLE');await f.movement(50,'WORKSHOP EXAMPLE');
 const conditions=[{field:'description',operator:'contains',value:'workshop example'}];
 const expected=await previewRuleDraft(f.company.id,{conditions,transactionDirection:'debit'});
 expect(expected.matchCount).toBe(1);expect(expected.sample[0].amount).toBe(-50);
 const actual=await simulation(f,{conditions,transactionDirection:'debit'});
 expect(actual.status).toBe(200);expect(actual.body.matchCount).toBe(expected.matchCount);
 expect(actual.body.samples.map((x:any)=>[x.description,x.amount])).toEqual(expected.sample.map(x=>[x.description,x.amount]));
});
it('wizard simulator applies explicit bank scope and never assumes an unspecified direction',async()=>{
 const f=await fixture();
 const anotherGL=await createTestGlAccount({companyId:f.company.id,code:'B2'+f.tag,name:'Second bank',accountType:'asset',normalBalance:'debit'});
 const another=await createTestBankAccount(f.company.id,anotherGL.id,'SECOND'+f.tag);
 const stmt=await createTestBankStatement(f.company.id,another.id);
 await f.movement(-50,'GENERIC WORK');await createTestBankTransaction(f.company.id,stmt.id,{date:'2025-03-10',amount:-50,description:'GENERIC WORK'});
 const conditions=[{field:'description',operator:'contains',value:'GENERIC WORK'},{field:'bankAccountId',operator:'equals',value:f.bank.id}];
 const expected=await previewRuleDraft(f.company.id,{conditions,transactionDirection:'debit'});
 expect(expected.matchCount).toBe(1);
 const actual=await simulation(f,{conditions,transactionDirection:'debit'});
 expect(actual.status).toBe(200);expect(actual.body.matchCount).toBe(1);
 expect((await simulation(f,{conditions:[conditions[0]]})).status).toBe(400);
});
it('negative amount thresholds are explicitly rejected instead of silently becoming positive',async()=>{
 const f=await fixture();
 expect(()=>validateBankRuleDefinition({id:'negative',conditions:[{field:'amount',operator:'amount_greater',value:-500}],transactionDirection:'debit',conditionType:'amount_greater',conditionValue:'-500',priority:0,isActive:true})).toThrow();
 const result=await localRuleDraft('Descripción contiene "GENERIC WORK" importe mayor a -500 salida cuenta '+f.first.code,undefined,async()=>db.glAccount.findMany({where:{companyId:f.company.id},select:{code:true,name:true,accountType:true}}));
 expect(result.isComplete).toBe(false);
});