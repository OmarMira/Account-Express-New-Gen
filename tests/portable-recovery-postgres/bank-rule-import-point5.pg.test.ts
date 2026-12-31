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
import { ImportService } from '@/lib/services/import.service';
import { revertApplyRecord } from '@/lib/services/rollback-apply.service';
it('import uses the shared writer only for explicit classify-only and records reversible provenance; posting still needs review',async()=>{
 const f=await fixture();
 const only=await f.rule({name:'Service classified only',intent:'CUSTOMER_PAYMENT',postingMode:'classify_only',conditionValue:'SERVICE A',conditions:[{field:'description',operator:'contains',value:'SERVICE A'}]});
 const post=await f.rule({name:'Service to post',intent:'CUSTOMER_PAYMENT',conditionValue:'SERVICE B',conditions:[{field:'description',operator:'contains',value:'SERVICE B'}]});
 const csv=['Date,Description,Amount','2025-04-01,SERVICE A,150.00','2025-04-02,SERVICE B,220.00'].join('\n');
 const result=await ImportService.importFile({companyId:f.company.id,bankAccountId:f.bank.id,fileName:'fictitious.csv',extension:'csv',buffer:Buffer.from(csv),content:csv,userId:f.user.id});
 expect(result.transactionCount).toBe(2);expect(result.autoCategorizedCount).toBe(1);expect(result.deferredRuleReviews).toEqual([{ruleId:post.id,ruleName:post.name,count:1}]);
 const rows=await db.bankTransaction.findMany({where:{statementId:result.statementId},orderBy:{date:'asc'}});const [a,b]=rows;
 expect(a.matchedRuleId).toBe(only.id);expect(a.glAccountId).toBe(f.first.id);expect(a.ruleApplyRecordId).toBeTruthy();expect(a.journalEntryId).toBeNull();expect(a.isReconciled).toBe(false);
 expect(b.matchedRuleId).toBeNull();expect(b.glAccountId).toBeNull();expect(b.ruleApplyRecordId).toBeNull();expect(b.journalEntryId).toBeNull();
 const record=await db.ruleApplyRecord.findUniqueOrThrow({where:{id:a.ruleApplyRecordId!}});expect(record.origin).toBe('import');expect(record.ruleId).toBe(only.id);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
 expect((await revertApplyRecord(f.company.id,record.id,f.user.id)).status).toBe('reverted');expect((await f.load(a.id)).glAccountId).toBeNull();expect((await f.load(b.id)).glAccountId).toBeNull();
});
