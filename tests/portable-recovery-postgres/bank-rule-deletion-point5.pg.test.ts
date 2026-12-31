import {economicClarificationQuestions,receiptBasisLabels} from '@/lib/services/economic-clarification-contract';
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
import { DELETE as deleteOne } from '@/app/api/bank-rules/[id]/route';
import { DELETE as deleteMany } from '@/app/api/bank-rules/route';
import { executeApplyAllUseCase } from '@/lib/services/apply-all-use-case';
import { bankClarificationKey,saveBankClarifications } from '@/lib/services/assistant-conversation-memory';
import { revertApplyRecord } from '@/lib/services/rollback-apply.service';
it('single and bulk deletion refuse a used rule atomically, including after reversion; unused rule can be deleted',async()=>{
 const f=await fixture();const used=await f.rule({intent:'CUSTOMER_PAYMENT',postingMode:'classify_only'});const unused=await f.rule({name:'Unused',conditionValue:'UNUSED',conditions:[{field:'description',operator:'contains',value:'UNUSED'}]});
 const m=await f.movement(100);const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('missing key');await saveBankClarifications(f.company.id,key,[{question:'Purpose?',answer:'service income'},{question:economicClarificationQuestions.recognition_basis.en,answer:receiptBasisLabels.earned_service.en,receiptBasis:'earned_service'}]);
 const opts={requirePostingReview:true,userId:f.user.id};const review=await executeApplyAllUseCase(f.company.id,opts);expect(review.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 const output=await executeApplyAllUseCase(f.company.id,{...opts,confirmed:true,reviewSnapshot:review.postingReview!.snapshot});expect(output.applyResult.appliedCount).toBe(1);
 const header={authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'};
 const single=(id:string)=>deleteOne(new NextRequest('http://localhost/api/bank-rules/'+id,{method:'DELETE',headers:header}),{params:Promise.resolve({id})});
 const bulk=(ids:string[])=>deleteMany(new NextRequest('http://localhost/api/bank-rules',{method:'DELETE',headers:header,body:JSON.stringify({ids})}),{params:Promise.resolve({})});
 const before=await f.load(m.id);let res=await single(used.id);expect(res.status).toBe(409);expect((await res.json()).code).toBe('RULE_HISTORY_PROTECTED');
 res=await bulk([used.id,unused.id]);expect(res.status).toBe(409);expect(await db.bankRule.count({where:{companyId:f.company.id}})).toBe(2);expect(JSON.stringify(await f.load(m.id))).toBe(JSON.stringify(before));
 expect((await revertApplyRecord(f.company.id,before.ruleApplyRecordId!,f.user.id)).status).toBe('reverted');
 res=await single(used.id);expect(res.status).toBe(409);expect((await res.json()).code).toBe('RULE_HISTORY_PROTECTED');
 res=await single(unused.id);expect(res.status).toBe(200);expect(await db.bankRule.count({where:{companyId:f.company.id}})).toBe(1);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
