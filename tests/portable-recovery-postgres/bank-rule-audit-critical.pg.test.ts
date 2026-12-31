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
import { POST as journalAction } from '@/app/api/journal/[id]/route';
import { evaluateBankRuleDecision } from '@/lib/services/bank-rule-decision';

it('a conflicting legacy representation does not block an unrelated valid rule in import, batch and reconciliation',async()=>{
 const f=await fixture();
 const good=await f.rule({name:'Verified workshop',conditionValue:'WORKSHOP',conditions:[{field:'description',operator:'contains',value:'WORKSHOP'}],intent:'CUSTOMER_PAYMENT'});
 const bad=await f.rule({name:'Historical divergent rule',conditionValue:'NORTH',conditions:[{field:'description',operator:'contains',value:'NORTH RENTAL'}]});
 const m=await f.movement(150,'WORKSHOP'); await confirmedContext(f,m.id);
 const stored=await db.bankRule.findMany({where:{companyId:f.company.id,isActive:true}});
 const resolved=await resolveImportRule({id:m.id,date:m.date,description:m.description,amount:Number(m.amount),bankAccountId:f.bank.id},stored,f.company.id);
 expect(resolved.matchedRuleId).toBe(good.id);
 const preview=await executeApplyAllUseCase(f.company.id,options(f));
 expect(preview.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 expect(preview.matchResult.matchedRules.map(r=>r.rule.id)).toEqual([good.id]);
 expect((await f.run({createJournalEntries:false})).status).toBe(200);
 expect((await db.bankRule.findUniqueOrThrow({where:{id:bad.id}})).isActive).toBe(true);
 expect((await f.load(m.id)).journalEntryId).toBeNull();
});
it('a movement possibly claimed by either representation of an invalid rule remains pending even when another valid rule matches',async()=>{
 const f=await fixture();
 const good=await f.rule({name:'Broad verified rule',conditionValue:'NORTH',conditions:[{field:'description',operator:'contains',value:'NORTH'}],intent:'CUSTOMER_PAYMENT'});
 const bad=await f.rule({name:'Historical inconsistent rule',conditionValue:'NORTH',conditions:[{field:'description',operator:'contains',value:'NORTH RENTAL'}]});
 const m=await f.movement(60,'NORTH OTHER'); await confirmedContext(f,m.id);
 const stored=await db.bankRule.findMany({where:{companyId:f.company.id,isActive:true}});
 const decision=evaluateBankRuleDecision({id:m.id,date:m.date,description:m.description,amount:Number(m.amount),bankAccountId:f.bank.id,companyId:f.company.id},stored);
 expect(decision.winner).toBeUndefined();expect(decision.reason).toBe('RULE_DEFINITION_REVIEW');
 const result=await executeApplyAllUseCase(f.company.id,options(f));
 expect(result.matchResult.matchedRules).toHaveLength(0);
 expect(result.matchResult.conflicts?.some(c=>c.transaction.id===m.id&&c.rules.some(r=>r.id===bad.id))).toBe(true);
 expect((await f.load(m.id)).matchedRuleId).toBeNull();expect((await f.load(m.id)).journalEntryId).toBeNull();
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
async function reviewedDraft(){
 const f=await fixture();await f.rule({intent:'CUSTOMER_PAYMENT'});const m=await f.movement(150);await confirmedContext(f,m.id);
 const preview=await executeApplyAllUseCase(f.company.id,options(f));expect(preview.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 const out=await executeApplyAllUseCase(f.company.id,{...options(f),confirmed:true,reviewSnapshot:preview.postingReview!.snapshot});expect(out.applyResult.appliedCount).toBe(1);
 const row=await f.load(m.id);const journal=await db.journalEntry.findUniqueOrThrow({where:{id:row.journalEntryId!},include:{lines:true}});
 expect(journal.status).toBe('draft');expect(row.ruleApplyRecordId).toBeTruthy();
 return {f,row,journal};
}
async function postDraft(f:Awaited<ReturnType<typeof fixture>>,id:string){
 const r=await journalAction(new NextRequest('http://localhost/api/journal/'+id,{method:'POST',headers:{authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'},body:JSON.stringify({action:'post'})}),{params:Promise.resolve({id})});
 expect(r.status,await r.text()).toBe(200);
}
it('a rule draft posted legitimately through the journal API can be reverted exactly once',async()=>{
 const {f,row,journal}=await reviewedDraft();await postDraft(f,journal.id);
 expect((await db.journalEntry.findUniqueOrThrow({where:{id:journal.id}})).status).toBe('posted');
 expect((await revertApplyRecord(f.company.id,row.ruleApplyRecordId!,f.user.id)).status).toBe('reverted');
 expect((await db.journalEntry.findUniqueOrThrow({where:{id:journal.id}})).status).toBe('void');
 expect((await f.load(row.id)).journalEntryId).toBeNull();expect((await f.load(row.id)).glAccountId).toBeNull();
 expect((await revertApplyRecord(f.company.id,row.ruleApplyRecordId!,f.user.id)).status).toBe('already-reverted');
});
it('an unaudited change from draft to posted must not be accepted as a legitimate posting',async()=>{
 const {f,row,journal}=await reviewedDraft();await db.journalEntry.update({where:{id:journal.id},data:{status:'posted'}});
 await expect(revertApplyRecord(f.company.id,row.ruleApplyRecordId!,f.user.id)).rejects.toThrow('original application has changed');
 expect((await f.load(row.id)).journalEntryId).toBe(journal.id);
 expect((await db.ruleApplyRecord.findUniqueOrThrow({where:{id:row.ruleApplyRecordId!}})).state).toBe('applied');
});
import { ImportService } from '@/lib/services/import.service';
it('a real CSV import preserves all rows, classifies only safe rows and reports invalid-rule review',async()=>{
 const f=await fixture();
 const safe=await f.rule({name:'Safe workshop',conditionValue:'WORKSHOP',conditions:[{field:'description',operator:'contains',value:'WORKSHOP'}],postingMode:'classify_only'});
 await f.rule({name:'Other north',conditionValue:'NORTH',conditions:[{field:'description',operator:'contains',value:'NORTH'}],postingMode:'classify_only'});
 const invalid=await f.rule({name:'Historical north',conditionValue:'NORTH',conditions:[{field:'description',operator:'contains',value:'NORTH RENTAL'}],postingMode:'classify_only'});
 const csv=['Date,Description,Amount','2025-04-01,WORKSHOP,150.00','2025-04-02,NORTH OTHER,60.00','2025-04-03,NORTH RENTAL,80.00'].join('\n');
 const result=await ImportService.importFile({companyId:f.company.id,bankAccountId:f.bank.id,fileName:'fictitious.csv',extension:'csv',buffer:Buffer.from(csv),content:csv,userId:f.user.id});
 expect(result.transactionCount).toBe(3);expect(result.autoCategorizedCount).toBe(1);
 const rows=await db.bankTransaction.findMany({where:{statementId:result.statementId},orderBy:{date:'asc'}});
 expect(rows.map(r=>r.matchedRuleId)).toEqual([safe.id,null,null]);expect(rows.every(r=>r.journalEntryId===null)).toBe(true);
 expect(result.conflicts?.filter(c=>c.reason==='rule_definition_review'&&c.rules.some(r=>r.id===invalid.id))).toHaveLength(2);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('a posted draft whose original financial lines changed still cannot be reversed',async()=>{
 const {f,row,journal}=await reviewedDraft();await postDraft(f,journal.id);
 await db.journalLine.update({where:{id:journal.lines[0].id},data:{debit:Number(journal.lines[0].debit)+1}});
 await expect(revertApplyRecord(f.company.id,row.ruleApplyRecordId!,f.user.id)).rejects.toThrow('original application has changed');
 expect((await f.load(row.id)).journalEntryId).toBe(journal.id);
});
it('an unreadable rule remains safely blocked in its provable scope, never a silent no-match',async()=>{
 const f=await fixture();
 const malformed=await f.rule({name:'Unreadable historical record',conditions:[{field:'unknown',operator:'unknown',value:'x'}]});
 const negative=await f.rule({name:'Ordinary debit',conditionValue:'OTHER',conditions:[{field:'description',operator:'contains',value:'OTHER'}],transactionDirection:'debit',debitGlAccountId:f.first.id});
 const stored=await db.bankRule.findMany({where:{companyId:f.company.id}});
 const tx={date:new Date(),description:'OTHER',amount:-10,bankAccountId:f.bank.id,companyId:f.company.id};
 expect(evaluateBankRuleDecision(tx,stored).winner?.ruleId).toBe(negative.id);
 const blocked=evaluateBankRuleDecision({...tx,amount:10},stored);
 expect(blocked).toMatchObject({reason:'RULE_DEFINITION_REVIEW',definitionReviewRuleIds:[malformed.id]});
});
it('N1 isolates a persisted negative amount condition without blocking unrelated matching rules',async()=>{
 const f=await fixture();
 const safe=await f.rule({name:'Safe workshop',conditionValue:'WORKSHOP',conditions:[{field:'description',operator:'contains',value:'WORKSHOP'}],postingMode:'classify_only'});
 const bad=await f.rule({name:'Legacy invalid amount',conditionValue:'LARGE',conditions:[{field:'description',operator:'contains',value:'LARGE'},{field:'amount',operator:'amount_greater',value:-500}],postingMode:'classify_only'});
 const stored=await db.bankRule.findMany({where:{companyId:f.company.id}});
 const a={date:new Date('2025-04-05'),description:'WORKSHOP',amount:150,bankAccountId:f.bank.id,companyId:f.company.id};
 const b={...a,description:'LARGE',amount:600};
 expect(evaluateBankRuleDecision(a,stored).winner?.ruleId).toBe(safe.id);
 expect(evaluateBankRuleDecision(b,stored)).toMatchObject({reason:'RULE_DEFINITION_REVIEW',definitionReviewRuleIds:[bad.id]});
 expect((await resolveImportRule(a,stored,f.company.id)).matchedRuleId).toBe(safe.id);
 expect((await resolveImportRule(b,stored,f.company.id)).matchedRuleId).toBeNull();
 const csv=['Date,Description,Amount','2025-04-01,WORKSHOP,150.00','2025-04-02,LARGE,600.00'].join('\n');
 const result=await ImportService.importFile({companyId:f.company.id,bankAccountId:f.bank.id,fileName:'n1-fictitious.csv',extension:'csv',buffer:Buffer.from(csv),content:csv,userId:f.user.id});
 const rows=await db.bankTransaction.findMany({where:{statementId:result.statementId},orderBy:{date:'asc'}});
 expect(rows.map(r=>r.matchedRuleId)).toEqual([safe.id,null]);expect(rows.every(r=>r.journalEntryId===null)).toBe(true);
 expect((await db.bankRule.findUniqueOrThrow({where:{id:bad.id}})).conditions).toEqual([{field:'description',operator:'contains',value:'LARGE'},{field:'amount',operator:'amount_greater',value:-500}]);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});

it('N1 exact debit attack: valid fee candidate survives a persisted invalid negative amount across apply and auto reconciliation',async()=>{
 const f=await fixture();const expense=await createTestGlAccount({companyId:f.company.id,code:'F-'+f.tag,name:'Bank Fees',accountType:'expense',normalBalance:'debit'});
 const account={transactionDirection:'debit',glAccountId:expense.id,debitGlAccountId:expense.id,creditGlAccountId:null,postingMode:'classify_only',intent:'OPERATING_EXPENSE'};
 const safe=await f.rule({...account,name:'Fictitious valid fee',conditionValue:'WORKSHOP',conditions:[{field:'description',operator:'contains',value:'WORKSHOP'}]});
 const bad=await f.rule({...account,name:'Fictitious invalid historical rule',conditionValue:'LARGE',conditions:[{field:'description',operator:'contains',value:'LARGE'},{field:'amount',operator:'amount_greater',value:-500}]});
 const a=await f.movement(-25,'WORKSHOP EXAMPLE'),b=await f.movement(-600,'LARGE EXAMPLE');
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[a.id]);if(!key)throw Error('No evidence key');await saveBankClarifications(f.company.id,key,[{question:'Purpose?',answer:'bank fee'}]);
 const preview=await executeApplyAllUseCase(f.company.id,options(f));expect(preview.matchResult.matchedRules.map(r=>r.rule.id)).toEqual([safe.id]);expect(preview.matchResult.conflicts?.find(c=>c.transaction.id===b.id)?.rules.map(r=>r.id)).toContain(bad.id);expect(preview.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 const autoPreview=await f.run({createJournalEntries:false});expect(autoPreview.status).toBe(200);expect((await f.load(b.id)).matchedRuleId).toBeNull();expect((await f.load(b.id)).journalEntryId).toBeNull();
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
