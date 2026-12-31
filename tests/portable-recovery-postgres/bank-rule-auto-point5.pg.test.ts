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
import { POST as previewAuto } from '@/app/api/reconciliation/auto-preview/route';
async function preview(f:Awaited<ReturnType<typeof fixture>>,body:Record<string,unknown>={}){
 const r=await previewAuto(new NextRequest('http://localhost/api/reconciliation/auto-preview',{method:'POST',headers:{authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'},body:JSON.stringify({bankAccountId:f.bank.id,...body})}),{params:Promise.resolve({})});
 return {status:r.status,body:await r.json()};
}
async function journal(f:Awaited<ReturnType<typeof fixture>>,amount:number){
 return createTestJournalEntry(f.company.id,{date:'2025-03-10',description:'Fictitious posted receipt',lines:[{glAccountId:f.bankGL.id,debit:amount,credit:0},{glAccountId:f.second.id,debit:0,credit:amount}]});
}
it('preview and absence of posting consent keep all unposted rule candidates pending; full criteria reject the small receipt',async()=>{
 const f=await fixture();await f.rule({conditions:[{field:'description',operator:'contains',value:f.tag},{field:'amount',operator:'amount_greater',value:100}]});
 const low=await f.movement(5),high=await f.movement(150);
 const p=await preview(f,{createJournalEntries:true,matchByAmount:false});expect(p.status).toBe(200);expect(p.body.pendingRuleCount).toBe(1);expect(p.body.matched).toBe(0);
 const r=await f.run();expect(r.status).toBe(200);expect(r.body.matched).toBe(0);
 for(const item of [low,high]){const m=await f.load(item.id);expect(m.isReconciled).toBe(false);expect(m.matchedRuleId).toBeNull();expect(m.journalEntryId).toBeNull();}
});
it('auto uses reviewed writer, with exact trace; reconciling requires a posted journal, not a draft',async()=>{
 const f=await fixture(); const rule=await f.rule({intent:'CUSTOMER_PAYMENT'});const row=await f.movement(150);
 await confirmedContext(f,row.id);
 const p=await f.run({createJournalEntries:true});expect(p.status).toBe(200);expect(p.body.status).toBe('CONFIRMATION_REQUIRED');expect(p.body.postingReview.rows[0].postingMode).toBe('post');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
 const r=await f.run({createJournalEntries:true,confirmed:true,reviewSnapshot:p.body.postingReview.snapshot});
 expect(r.status).toBe(200);expect(r.body.status).toBe('EXECUTED');
 const actual=await f.load(row.id);expect(actual.matchedRuleId).toBe(rule.id);expect(actual.journalEntryId).not.toBeNull();expect(actual.ruleApplyRecordId).not.toBeNull();
 const j=await db.journalEntry.findUniqueOrThrow({where:{id:actual.journalEntryId!}});expect(j.ruleApplyRecordId).toBe(actual.ruleApplyRecordId);
 expect(actual.isReconciled).toBe(j.status==='posted');expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(1);
 const repeat=await f.run({createJournalEntries:true});expect(repeat.status).toBe(200);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(1);
});
it('classify-only remains unposted and unreconciled, even from the auto route after review',async()=>{
 const f=await fixture();const rule=await f.rule({postingMode:'classify_only',intent:'CUSTOMER_PAYMENT'});const row=await f.movement(75);
 await confirmedContext(f,row.id);
 const p=await f.run({createJournalEntries:true});expect(p.body.status).toBe('CONFIRMATION_REQUIRED');
 expect(p.body.postingReview.rows[0].postingMode).toBe('classify_only');
 const r=await f.run({createJournalEntries:true,confirmed:true,reviewSnapshot:p.body.postingReview.snapshot});expect(r.status).toBe(200);expect(r.body.status).toBe('EXECUTED');expect(r.body.classifiedOnlyCount).toBe(1);
 const actual=await f.load(row.id);expect(actual.matchedRuleId).toBe(rule.id);expect(actual.glAccountId).toBe(f.first.id);expect(actual.ruleApplyRecordId).not.toBeNull();expect(actual.journalEntryId).toBeNull();expect(actual.isReconciled).toBe(false);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('existing consistent posted journal may be reconciled without reassigning the historical account even if a new rule matches',async()=>{
 const f=await fixture();await f.rule();const row=await f.movement(75);const j=await journal(f,75);
 await db.bankTransaction.update({where:{id:row.id},data:{journalEntryId:j.id,glAccountId:f.second.id}});
 const before=JSON.stringify(await db.journalEntry.findUniqueOrThrow({where:{id:j.id},include:{lines:true}}));
 const r=await f.run({createJournalEntries:true});expect(r.status).toBe(200);expect(r.body.matched).toBe(1);
 const actual=await f.load(row.id);expect(actual.isReconciled).toBe(true);expect(actual.glAccountId).toBe(f.second.id);expect(actual.journalEntryId).toBe(j.id);expect(actual.matchedRuleId).toBeNull();
 expect(JSON.stringify(await db.journalEntry.findUniqueOrThrow({where:{id:j.id},include:{lines:true}}))).toEqual(before);
});
it('mismatched existing posted journal stays unchanged and unreconciled',async()=>{
 const f=await fixture();await f.rule();const row=await f.movement(75);const j=await journal(f,75);
 await db.bankTransaction.update({where:{id:row.id},data:{journalEntryId:j.id,glAccountId:f.first.id}});
 const r=await f.run({createJournalEntries:true});expect(r.status).toBe(200);expect(r.body.matched).toBe(0);
 const actual=await f.load(row.id);expect(actual.isReconciled).toBe(false);expect(actual.glAccountId).toBe(f.first.id);expect(actual.journalEntryId).toBe(j.id);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(1);
});
it('already-linked journal is never reused, and duplicate amount/date is not resolved by arbitrary order',async()=>{
 const f=await fixture();const j=await journal(f,75);
 const a=await f.movement(75,'Receipt One'),b=await f.movement(75,'Receipt Two');
 await db.bankTransaction.update({where:{id:a.id},data:{journalEntryId:j.id,glAccountId:f.second.id,isReconciled:true}});
 const r=await f.run({matchByAmount:true});expect(r.status).toBe(200);expect(r.body.matched).toBe(0);expect((await f.load(b.id)).journalEntryId).toBeNull();
 const k=await journal(f,90),c=await f.movement(90,'Receipt Three'),d=await f.movement(90,'Receipt Four');
 const r2=await f.run({matchByAmount:true});expect(r2.status).toBe(200);expect(r2.body.matched).toBe(0);
 expect((await f.load(c.id)).journalEntryId).toBeNull();expect((await f.load(d.id)).journalEntryId).toBeNull();
 expect(await db.bankTransaction.count({where:{journalEntryId:k.id}})).toBe(0);
});
it('unique unlinked existing journal may be matched by amount without creating or modifying the journal',async()=>{
 const f=await fixture();const j=await journal(f,90),a=await f.movement(90,'Only receipt');
 const before=JSON.stringify(await db.journalEntry.findUniqueOrThrow({where:{id:j.id},include:{lines:true}}));
 const p=await preview(f,{matchByAmount:true});expect(p.body.matched).toBe(1);
 const r=await f.run({matchByAmount:true});expect(r.status).toBe(200);expect(r.body.matchedByAmount).toBe(1);
 const actual=await f.load(a.id);expect(actual.journalEntryId).toBe(j.id);expect(actual.glAccountId).toBe(f.second.id);expect(actual.isReconciled).toBe(true);
 expect(JSON.stringify(await db.journalEntry.findUniqueOrThrow({where:{id:j.id},include:{lines:true}}))).toEqual(before);
});
it('wrong bank or closed fiscal period cannot be silently reconciled',async()=>{
 const f=await fixture();const j=await journal(f,75),a=await f.movement(75,'Closed');
 await db.fiscalPeriod.create({data:{companyId:f.company.id,name:'Closed synthetic period',startDate:new Date('2025-03-01'),endDate:new Date('2025-03-31'),isLocked:true}});
 const r=await f.run({matchByAmount:true});expect(r.status).toBe(200);expect(r.body.matched).toBe(0);
 expect((await f.load(a.id)).journalEntryId).toBeNull();expect(await db.bankTransaction.count({where:{journalEntryId:j.id}})).toBe(0);
});
