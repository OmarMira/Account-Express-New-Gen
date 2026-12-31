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
import { POST as apply } from '@/app/api/bank-rules/apply-all/route';
import { POST as createRule } from '@/app/api/bank-rules/route';
import { PUT as editRule } from '@/app/api/bank-rules/[id]/route';
import { bankClarificationKey,saveBankClarifications } from '@/lib/services/assistant-conversation-memory';
const context={params:Promise.resolve({})};
function request(f:Awaited<ReturnType<typeof fixture>>,body:unknown,method='POST',path='/api/bank-rules/apply-all'){
 return new NextRequest('http://localhost'+path,{method,headers:{authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'},body:JSON.stringify(body)});
}
it('two simultaneous confirmations from the real API create exactly one journal and one durable application',async()=>{
 const f=await fixture();const rule=await f.rule({intent:'CUSTOMER_PAYMENT'});const m=await f.movement(100);
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('missing key');await saveBankClarifications(f.company.id,key,[{question:'What was the purpose?',answer:'service income'},{question:economicClarificationQuestions.recognition_basis.en,answer:receiptBasisLabels.earned_service.en,receiptBasis:'earned_service'}]);
 const preview=await apply(request(f,{}),context);const body=await preview.json();expect(preview.status).toBe(200);expect(body.status).toBe('CONFIRMATION_REQUIRED');expect(body.postingReview.snapshot).toBeTruthy();
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
 const confirmed={confirmed:true,reviewSnapshot:body.postingReview.snapshot};
 const outcomes=await Promise.all([apply(request(f,confirmed),context),apply(request(f,confirmed),context)]);
 expect(outcomes.every(r=>r.status===200||r.status===409)).toBe(true);
 const payloads=await Promise.all(outcomes.map(r=>r.json()));expect(payloads.filter(x=>x.status==='EXECUTED'&&x.matched===1)).toHaveLength(1);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(1);expect(await db.ruleApplyRecord.count({where:{companyId:f.company.id}})).toBe(1);
 const row=await f.load(m.id);expect(row.matchedRuleId).toBe(rule.id);expect(row.journalEntryId).toBeTruthy();expect(row.ruleApplyRecordId).toBeTruthy();
 const journal=await db.journalEntry.findUniqueOrThrow({where:{id:row.journalEntryId!}});expect(journal.ruleApplyRecordId).toBe(row.ruleApplyRecordId);
});
it('actual rule creation and edit expose mode; invalid mode is refused and never assigns movements',async()=>{
 const f=await fixture();const raw={name:'Fictitious service',conditionType:'contains',conditionValue:f.tag,transactionDirection:'credit',glAccountId:f.first.id};
 let res=await createRule(request(f,{...raw,postingMode:'anything'},'POST','/api/bank-rules'),context);expect(res.status).toBe(400);expect(await db.bankRule.count({where:{companyId:f.company.id}})).toBe(0);
 res=await createRule(request(f,{...raw,postingMode:'classify_only'},'POST','/api/bank-rules'),context);const body=await res.json();expect(res.status,JSON.stringify(body)).toBe(201);const ruleId=body.data.id;
 const first=await db.bankRule.findUniqueOrThrow({where:{id:ruleId}});expect(first.postingMode).toBe('classify_only');expect(first.isActive).toBe(false);
 res=await editRule(request(f,{postingMode:'post'},'PUT','/api/bank-rules/'+ruleId),{params:Promise.resolve({id:ruleId})});expect(res.status).toBe(200);expect((await db.bankRule.findUniqueOrThrow({where:{id:ruleId}})).postingMode).toBe('post');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('audit failure rolls back movement, journal, balance and application as one operation',async()=>{
 const f=await fixture();await f.rule({intent:'CUSTOMER_PAYMENT'});const m=await f.movement(100);
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('missing key');await saveBankClarifications(f.company.id,key,[{question:'Purpose?',answer:'service income'},{question:economicClarificationQuestions.recognition_basis.en,answer:receiptBasisLabels.earned_service.en,receiptBasis:'earned_service'}]);
 const snapshot=async()=>JSON.stringify({movement:await f.load(m.id),journals:await db.journalEntry.findMany({where:{companyId:f.company.id},orderBy:{id:'asc'},include:{lines:{orderBy:{id:'asc'}}}}),accounts:await db.glAccount.findMany({where:{companyId:f.company.id},orderBy:{id:'asc'}}),applications:await db.ruleApplyRecord.findMany({where:{companyId:f.company.id},orderBy:{id:'asc'}}),audit:await db.auditLog.findMany({where:{companyId:f.company.id},orderBy:{id:'asc'}})});
 const preview=await apply(request(f,{}),context);const p=await preview.json();expect(p.status).toBe('CONFIRMATION_REQUIRED');
 const before=await snapshot();
 await db.$executeRawUnsafe(`CREATE FUNCTION lab_reject_application_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action = 'RULE_APPLICATION_COMMITTED' THEN RAISE EXCEPTION 'lab audit interruption'; END IF; RETURN NEW; END; $$`);
 await db.$executeRawUnsafe(`CREATE TRIGGER lab_reject_application_audit BEFORE INSERT ON "AuditLog" FOR EACH ROW EXECUTE FUNCTION lab_reject_application_audit()`);
 try{
   const response=await apply(request(f,{confirmed:true,reviewSnapshot:p.postingReview.snapshot}),context);expect(response.status).not.toBe(200);
   expect(await snapshot()).toBe(before);
 }finally{
   await db.$executeRawUnsafe(`DROP TRIGGER lab_reject_application_audit ON "AuditLog"`);
   await db.$executeRawUnsafe(`DROP FUNCTION lab_reject_application_audit()`);
 }
 const fresh=(await (await apply(request(f,{}),context)).json());expect(fresh.status).toBe('CONFIRMATION_REQUIRED');
 const done=await apply(request(f,{confirmed:true,reviewSnapshot:fresh.postingReview.snapshot}),context);expect(done.status).toBe(200);expect((await done.json()).matched).toBe(1);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(1);expect(await db.ruleApplyRecord.count({where:{companyId:f.company.id}})).toBe(1);
});
import { POST as previewSingle } from '@/app/api/bank-rules/[id]/apply-preview/route';
import { POST as applySingle } from '@/app/api/bank-rules/[id]/apply/route';
it('single-rule history review supports explicit classify-only without journal, as the other routes do',async()=>{
 const f=await fixture();const rule=await f.rule({intent:'CUSTOMER_PAYMENT',postingMode:'classify_only'});const m=await f.movement(100);
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('missing key');await saveBankClarifications(f.company.id,key,[{question:'Purpose?',answer:'service income'},{question:economicClarificationQuestions.recognition_basis.en,answer:receiptBasisLabels.earned_service.en,receiptBasis:'earned_service'}]);
 const ctx={params:Promise.resolve({id:rule.id})};const base='/api/bank-rules/'+rule.id;
 const preview=await previewSingle(request(f,{period:'2025-03'},'POST',base+'/apply-preview'),ctx);const p=await preview.json();expect(preview.status,JSON.stringify(p)).toBe(200);expect(p.postingReview.rows[0].postingMode).toBe('classify_only');expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
 const response=await applySingle(request(f,{reviewedTxIds:[m.id],period:'2025-03',previewSnapshot:p.previewSnapshot,postingReviewSnapshot:p.postingReview.snapshot},'POST',base+'/apply'),ctx);const result=await response.json();expect(response.status,JSON.stringify(result)).toBe(200);expect(result.status).toBe('APPLIED');expect(result.classifyOnlyCount).toBe(1);expect(result.journalEntryCount).toBe(0);
 const actual=await f.load(m.id);expect(actual.matchedRuleId).toBe(rule.id);expect(actual.journalEntryId).toBeNull();expect(actual.isReconciled).toBe(false);expect(actual.ruleApplyRecordId).toBeTruthy();expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
