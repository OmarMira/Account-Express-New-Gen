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
import { executeApplyAllUseCase } from '@/lib/services/apply-all-use-case';
import { bankClarificationKey,saveBankClarifications } from '@/lib/services/assistant-conversation-memory';
import { revertApplyRecord } from '@/lib/services/rollback-apply.service';
async function confirmedContext(f:Awaited<ReturnType<typeof fixture>>,id:string){
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[id]);if(!key)throw Error('Missing evidence key');
 await saveBankClarifications(f.company.id,key,[{question:'What was the purpose of the payment?',answer:'service income'},{question:economicClarificationQuestions.recognition_basis.en,answer:receiptBasisLabels.earned_service.en,receiptBasis:'earned_service'}]);
}
const options=(f:Awaited<ReturnType<typeof fixture>>)=>({requirePostingReview:true,userId:f.user.id});
it('one reviewed application can classify without posting and post another rule, with exact provenance and reversible result',async()=>{
 const f=await fixture();
 const post=await f.rule({name:'Service receipt A',intent:'CUSTOMER_PAYMENT',conditionValue:'SERVICE RECEIPT A',conditions:[{field:'description',operator:'contains',value:'SERVICE RECEIPT A'}]});
 const only=await f.rule({name:'Service receipt B',intent:'CUSTOMER_PAYMENT',postingMode:'classify_only',conditionValue:'SERVICE RECEIPT B',conditions:[{field:'description',operator:'contains',value:'SERVICE RECEIPT B'}]});
 const a=await f.movement(150,'SERVICE RECEIPT A'),b=await f.movement(75,'SERVICE RECEIPT B');
 await confirmedContext(f,a.id);await confirmedContext(f,b.id);
 const preview=await executeApplyAllUseCase(f.company.id,options(f));
 console.log('REVIEW_BATCH',JSON.stringify({status:preview.enforcement?.status,rows:preview.postingReview?.rows.map(r=>({mode:r.postingMode,reasons:r.reasons}))}));
 expect(preview.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
 expect((await f.load(a.id)).matchedRuleId).toBeNull();expect((await f.load(b.id)).matchedRuleId).toBeNull();
 const stale=await executeApplyAllUseCase(f.company.id,{...options(f),confirmed:true,reviewSnapshot:'0'.repeat(64)});
 expect(stale.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 const result=await executeApplyAllUseCase(f.company.id,{...options(f),confirmed:true,reviewSnapshot:preview.postingReview!.snapshot});
 expect(result.enforcement?.status).toBe('EXECUTED');
 expect(result.applyResult.appliedCount).toBe(2);expect(result.applyResult.journalEntryCount).toBe(1);expect(result.applyResult.classifyOnlyCount).toBe(1);
 const ra=await f.load(a.id),rb=await f.load(b.id);
 expect(ra.matchedRuleId).toBe(post.id);expect(ra.journalEntryId).not.toBeNull();
 expect(rb.matchedRuleId).toBe(only.id);expect(rb.journalEntryId).toBeNull();expect(rb.isReconciled).toBe(false);
 expect(ra.ruleApplyRecordId).toBeTruthy();expect(rb.ruleApplyRecordId).toBe(ra.ruleApplyRecordId);
 const linked=await db.journalEntry.findUniqueOrThrow({where:{id:ra.journalEntryId!}});
 expect(linked.ruleApplyRecordId).toBe(ra.ruleApplyRecordId);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(1);
 expect((await revertApplyRecord(f.company.id,ra.ruleApplyRecordId!,f.user.id)).status).toBe('reverted');
 expect((await db.journalEntry.findUniqueOrThrow({where:{id:ra.journalEntryId!}})).status).toBe('void');
 expect((await f.load(a.id)).journalEntryId).toBeNull();expect((await f.load(b.id)).glAccountId).toBeNull();
 expect((await revertApplyRecord(f.company.id,ra.ruleApplyRecordId!,f.user.id)).status).toBe('already-reverted');
});
it('an unrelated unverified rule does not prevent explicitly selecting a verified rule; it stays untouched',async()=>{
 const f=await fixture();
 const a=await f.rule({name:'Service A',intent:'CUSTOMER_PAYMENT',conditionValue:'SERVICE A',conditions:[{field:'description',operator:'contains',value:'SERVICE A'}]});
 const b=await f.rule({name:'Unverified movement B',conditionValue:'UNKNOWN B',conditions:[{field:'description',operator:'contains',value:'UNKNOWN B'}],glAccountId:f.bankGL.id,creditGlAccountId:f.bankGL.id});
 const x=await f.movement(150,'SERVICE A'),y=await f.movement(50,'UNKNOWN B');
 await confirmedContext(f,x.id);
 const all=await executeApplyAllUseCase(f.company.id,options(f));
 expect(all.enforcement?.status).toBe('BLOCKED');
 const selected={...options(f),selectedRuleIds:[a.id]};
 const preview=await executeApplyAllUseCase(f.company.id,selected);
 expect(preview.enforcement?.status).toBe('CONFIRMATION_REQUIRED');expect(preview.postingReview?.rows.map(r=>r.ruleId)).toEqual([a.id]);
 const out=await executeApplyAllUseCase(f.company.id,{...selected,confirmed:true,reviewSnapshot:preview.postingReview!.snapshot});
 expect(out.applyResult.appliedCount).toBe(1);
 expect((await f.load(x.id)).matchedRuleId).toBe(a.id);
 expect((await f.load(y.id)).matchedRuleId).toBeNull();expect((await f.load(y.id)).journalEntryId).toBeNull();
 expect((await db.bankRule.findUniqueOrThrow({where:{id:b.id}})).isActive).toBe(true);
});
it('after reviewing, a changed amount invalidates confirmation and never posts',async()=>{
 const f=await fixture();await f.rule({intent:'CUSTOMER_PAYMENT'});
 const a=await f.movement(75);await confirmedContext(f,a.id);
 const preview=await executeApplyAllUseCase(f.company.id,options(f));expect(preview.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 await db.bankTransaction.update({where:{id:a.id},data:{amount:78}});
 const changed=await executeApplyAllUseCase(f.company.id,{...options(f),confirmed:true,reviewSnapshot:preview.postingReview!.snapshot});
 expect(changed.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});

async function applyOne(f:Awaited<ReturnType<typeof fixture>>,only=false){
 const rule=await f.rule({intent:'CUSTOMER_PAYMENT',...(only?{postingMode:'classify_only'}:{})});
 const movement=await f.movement(150);await confirmedContext(f,movement.id);
 const preview=await executeApplyAllUseCase(f.company.id,options(f));expect(preview.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 const applied=await executeApplyAllUseCase(f.company.id,{...options(f),confirmed:true,reviewSnapshot:preview.postingReview!.snapshot});expect(applied.applyResult.appliedCount).toBe(1);
 const row=await f.load(movement.id);expect(row.ruleApplyRecordId).toBeTruthy();
 const event=await db.auditLog.findFirst({where:{companyId:f.company.id,entityId:row.ruleApplyRecordId,action:'RULE_APPLICATION_COMMITTED'}});expect(event?.hash).toBeTruthy();
 return {rule,row,recordId:row.ruleApplyRecordId!};
}
it('does not clear a classification deliberately changed after application',async()=>{
 const f=await fixture();const {row,recordId}=await applyOne(f,true);
 await db.bankTransaction.update({where:{id:row.id},data:{glAccountId:f.second.id}});
 await expect(revertApplyRecord(f.company.id,recordId,f.user.id)).rejects.toThrow('original application has changed');
 expect((await f.load(row.id)).glAccountId).toBe(f.second.id);expect((await db.ruleApplyRecord.findUniqueOrThrow({where:{id:recordId}})).state).toBe('applied');
});
it('refuses to reverse a reconciled or subsequently closed-period application without mutation',async()=>{
 const f=await fixture();const {row,recordId}=await applyOne(f);
 const original=JSON.stringify(await db.journalEntry.findUniqueOrThrow({where:{id:row.journalEntryId!},include:{lines:{orderBy:{id: 'asc'}}}}));
 await db.bankTransaction.update({where:{id:row.id},data:{isReconciled:true}});
 await expect(revertApplyRecord(f.company.id,recordId,f.user.id)).rejects.toThrow('already reconciled');
 expect(JSON.stringify(await db.journalEntry.findUniqueOrThrow({where:{id:row.journalEntryId!},include:{lines:{orderBy:{id:'asc'}}}}))).toBe(original);
 await db.bankTransaction.update({where:{id:row.id},data:{isReconciled:false}});
 await db.fiscalPeriod.create({data:{companyId:f.company.id,name:'Closed period',startDate:new Date('2025-03-01'),endDate:new Date('2025-03-31'),isLocked:true}});
 await expect(revertApplyRecord(f.company.id,recordId,f.user.id)).rejects.toMatchObject({details:{code:'FISCAL_PERIOD_LOCKED'}});
 expect((await f.load(row.id)).journalEntryId).toBe(row.journalEntryId);expect(JSON.stringify(await db.journalEntry.findUniqueOrThrow({where:{id:row.journalEntryId!},include:{lines:{orderBy:{id:'asc'}}}}))).toBe(original);
});
it('two simultaneous reversions make one change and the second is idempotent',async()=>{
 const f=await fixture();const {row,recordId}=await applyOne(f);
 const results=await Promise.all([revertApplyRecord(f.company.id,recordId,f.user.id),revertApplyRecord(f.company.id,recordId,f.user.id)]);
 expect(results.map(r=>r.status).sort()).toEqual(['already-reverted','reverted']);
 expect((await db.journalEntry.findUniqueOrThrow({where:{id:row.journalEntryId!}})).status).toBe('void');
 expect(await db.auditLog.count({where:{companyId:f.company.id,entityId:recordId,action:'RULE_REVERTED'}})).toBe(1);
});
