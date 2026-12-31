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
import { extractStatementParticipants,loadConfig,clusterCandidates,loadCompanyEntityDetectionConfig } from '@/lib/services/entity-detector';
import { resolveGLAccount } from '@/lib/services/conversational-service';
import { POST as scan } from '@/app/api/ai-rules/scan/route';
const ctx={params:Promise.resolve({})};
function req(f:Awaited<ReturnType<typeof fixture>>){return new NextRequest('http://localhost/api/ai-rules/scan',{method:'POST',headers:{authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'},body:'{}'});}
it('unknown businesses, names and domains are extracted by structure, while an ACH individual remains distinct',()=>{
 const unknown='ORBITAL FERN LABS DES:ACH PMT ID:481920 INDN:Jordan Quartz CO ID:998112 CCD';
 expect(extractStatementParticipants(unknown,loadConfig())).toEqual([{kind:'merchant',name:'ORBITAL FERN LABS'},{kind:'indn',name:'Jordan Quartz'}]);
 expect(extractStatementParticipants('Zelle payment from Silver Maple Workshop for equipment Conf# 89123')).toEqual([{kind:'transfer',name:'Silver Maple Workshop'}]);
 expect(extractStatementParticipants('northstar-labs.example DES:ACH PMT ID:77777')).toEqual([{kind:'merchant',name:'northstar-labs.example'}]);
 expect(extractStatementParticipants('TALLER99 LLC DES:ACH PMT ID:55522')).toEqual([{kind:'merchant',name:'TALLER99 LLC'}]);
 expect(extractStatementParticipants('MOBILE DEPOSIT')).toEqual([]);
});
it('a tenant controls minimum frequency and grouping mode independently of another company',async()=>{
 const f=await fixture(),g=await fixture();const name='Fictitious Birch Studio';for(const x of [f,g]){await x.movement(50,'Zelle payment from '+name);await x.movement(75,'Zelle payment from '+name);}
 await db.detectionConfig.create({data:{companyId:f.company.id,threshold:0.97,minOccurrences:3,clusterMode:'exact'}});await db.detectionConfig.create({data:{companyId:g.company.id,threshold:0.78,minOccurrences:1,clusterMode:'hybrid'}});
 const a=await scan(req(f),ctx),b=await scan(req(g),ctx);expect(a.status).toBe(200);expect(b.status).toBe(200);
 expect((await a.json()).patterns.some((p:any)=>p.description.toLowerCase()===name.toLowerCase())).toBe(false);
 expect((await b.json()).patterns.some((p:any)=>p.description.toLowerCase()===name.toLowerCase())).toBe(true);
 const c=await loadCompanyEntityDetectionConfig(g.company.id);expect(c.clusterMode).toBe('hybrid');expect(c.clustering.threshold).toBe(0.78);expect(c.validation.minOccurrences).toBe(1);
 const rows=[{id:'a',description:'Zelle payment from '+name,amount:50,date:'2025-01-01'},{id:'b',description:'Zelle payment from '+name,amount:-50,date:'2025-02-01'},{id:'c',description:'Zelle payment from Another Workshop',amount:50,date:'2025-02-01'}];
 const hybrid=clusterCandidates(rows,c,{includeMatchedTransactionIds:true});expect(hybrid.flatMap(x=>x.matchedTransactionIds??[]).sort()).toEqual(['a','b','c']);expect(hybrid.reduce((total,x)=>total+x.occurrences,0)).toBe(3);
});
it('account resolver uses an exact tenant account code and never derives account type or number from nonexistent codes',async()=>{
 const f=await fixture(),g=await fixture();
 const found=await resolveGLAccount(f.company.id,f.first.code);expect(found.glAccountId).toBe(f.first.id);expect(found.account.code).toBe(f.first.code);
 const notOwned=await resolveGLAccount(f.company.id,g.first.code);expect(notOwned.glAccountId).toBeNull();expect(notOwned.account.code).toBe('');
 const invented=await resolveGLAccount(f.company.id,'987654');expect(invented.glAccountId).toBeNull();expect(invented.account.code).toBe('');expect(invented.account.accountType).toBeUndefined();
 expect(await db.glAccount.count({where:{companyId:f.company.id}})).toBe(3);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
