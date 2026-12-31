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
import { auditBankRules } from '@/lib/services/bank-rule-audit';
import { bankClarificationKey,saveBankClarifications,readConfirmedBankSelection } from '@/lib/services/assistant-conversation-memory';
import { parseRuleEvidenceScope } from '@/lib/services/bank-rule-evidence';
import { ImportService } from '@/lib/services/import.service';
import { POST as correct } from '@/app/api/bank-rules/clarification-correction/route';
import { POST as create } from '@/app/api/bank-rules/route';
import { POST as learn } from '@/app/api/learning/rules/route';
import { GET as pending } from '@/app/api/learning/pending-entities/route';
const ctx={params:Promise.resolve({})};
async function feeFixture(){
 const f=await fixture();const fee=await createTestGlAccount({companyId:f.company.id,code:'F-'+f.tag,name:'Bank Fees',accountType:'expense',normalBalance:'debit'});
 const rule=await f.rule({name:'Monthly fee',conditionValue:'MONTHLY SERVICE FEE',conditions:[{field:'description',operator:'contains',value:'MONTHLY SERVICE FEE'}],transactionDirection:'debit',glAccountId:fee.id,debitGlAccountId:fee.id,creditGlAccountId:null,intent:'OPERATING_EXPENSE'});
 const other=await createTestUser('other-'+randomUUID()+'@example.com');await createTestCompanyMember(other.id,f.company.id);const otherToken=await createSession(other.id);
 const importOne=async(date:string,amount:string)=>{
   const csv='date,description,amount\n'+date+',MONTHLY SERVICE FEE,'+amount+'\n';const res=await ImportService.importFile({companyId:f.company.id,bankAccountId:f.bank.id,fileName:date+'.csv',extension:'csv',buffer:Buffer.from(csv),content:csv,userId:f.user.id});return db.bankTransaction.findFirstOrThrow({where:{statementId:res.statementId}});
 };
 return {...f,fee,rule,other,otherToken,importOne};
}
function request(f:{company:{id:string};token:string},url:string,body?:unknown,token=f.token){return new NextRequest('http://localhost'+url,{method:body===undefined?'GET':'POST',headers:{authorization:'Bearer '+token,'x-company-id':f.company.id,'content-type':'application/json','x-locale':'en'},...(body===undefined?{}:{body:JSON.stringify(body)})});}
it('legacy exact clarification remains visible to a second authorized operator; explicit correction binds the same evidence to the rule and new imports, but changed conditions invalidate it',async()=>{
 const f=await feeFixture();const row=await f.importOne('2025-04-01','-25');const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[row.id]);if(!key)throw Error('missing key');
 await saveBankClarifications(f.company.id,key,[{question:'What is the purpose?',answer:'bank fee'}]);
 const [otherBefore]=await auditBankRules(f.company.id,f.other.id,[f.rule.id]);expect(otherBefore.economic[0].status).toBe('supported');expect(otherBefore.history[0].editRef).toBeTruthy();
 const correction=await correct(request(f,'/api/bank-rules/clarification-correction',{ruleId:f.rule.id,editRef:otherBefore.history[0].editRef,answer:'monthly bank fee',confirmed:true,reuseForRule:true},f.otherToken));const body=await correction.json();expect(correction.status,JSON.stringify(body)).toBe(200);expect(body.status).toBe('SAVED');
 const memory=await db.systemMemory.findUniqueOrThrow({where:{id:key}});const scope=parseRuleEvidenceScope(memory.keywords);expect(scope?.ruleId).toBe(f.rule.id);expect(scope?.sourceIds).toEqual([row.id]);expect(scope?.confirmedBy).toBe(f.other.id);expect(scope?.coverage).toBe('matching_rule');
 await f.importOne('2025-05-01','-27');const [after]=await auditBankRules(f.company.id,f.user.id,[f.rule.id]);expect(after.outgoing).toBe(2);expect(after.history[0].answer).toBe('monthly bank fee');expect(after.economic[0].status).toBe('supported');expect(after.history[0].previousAnswers).toEqual(['bank fee']);
 await db.bankRule.update({where:{id:f.rule.id},data:{conditionValue:'SERVICE FEE',conditions:[{field:'description',operator:'contains',value:'SERVICE FEE'}]}});
 const [changed]=await auditBankRules(f.company.id,f.user.id,[f.rule.id]);expect(changed.economic[0].status).not.toBe('supported');expect(changed.followups?.length??0).toBeGreaterThan(0);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('N4 selection evidence stays available for its subset, but never automatically certifies a newly imported row',async()=>{
 const f=await feeFixture();const a=await f.importOne('2025-04-01','-25'),b=await f.importOne('2025-04-02','-26');const ids=[a.id,b.id];const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,ids);
 expect(await saveBankClarifications(f.company.id,key!,[{question:'What is the purpose?',answer:'bank fee'}],[],{userId:f.user.id,bankAccountId:f.bank.id,ids})).toBe(true);
 const subset=await readConfirmedBankSelection(f.company.id,f.other.id,f.bank.id,[a.id]);expect(subset?.turns).toEqual([{question:'What is the purpose?',answer:'bank fee'}]);expect(subset?.sourceMemoryId).toBe(key);
 const novel=await f.importOne('2025-05-01','-27');const [review]=await auditBankRules(f.company.id,f.other.id,[f.rule.id]);expect(review.outgoing).toBe(3);expect(review.history[0].answer).toBe('bank fee');expect(review.economic[0].status).toBe('review');expect(review.followups?.find(q=>q.key==='missing_purpose')?.count).toBe(1);
 expect((await auditBankRules(f.company.id,f.other.id,[f.rule.id],{forPosting:true,postingMovementIds:[a.id]}))[0].economic[0].status).toBe('supported');
 expect((await auditBankRules(f.company.id,f.other.id,[f.rule.id],{forPosting:true,postingMovementIds:[novel.id]}))[0].economic[0].status).not.toBe('supported');
 const before=await db.systemMemory.findUniqueOrThrow({where:{id:key!}});
 expect(await saveBankClarifications(f.company.id,subset!.key,[{question:'What is the purpose?',answer:'monthly bank fee'}],subset!.turns,{userId:f.other.id,bankAccountId:f.bank.id,ids:[a.id]})).toBe(true);
 const unchanged=await db.systemMemory.findUniqueOrThrow({where:{id:key!}});expect(unchanged.content).toBe(before.content);expect(unchanged.keywords).toBe(before.keywords);
 expect((await readConfirmedBankSelection(f.company.id,f.user.id,f.bank.id,[a.id]))?.turns).toEqual([{question:'What is the purpose?',answer:'monthly bank fee'}]);
 expect((await readConfirmedBankSelection(f.company.id,f.user.id,f.bank.id,[a.id,b.id,novel.id]))?.partial).toBe(true);expect((await readConfirmedBankSelection(f.company.id,f.user.id,f.bank.id,[b.id]))?.turns).toEqual([{question:'What is the purpose?',answer:'bank fee'}]);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('draft creation preserves the confirmed entity without activating; partial coverage is not declared full',async()=>{
 const f=await fixture();const name='Fictitious Workshop';await f.movement(75,'Zelle payment from '+name);await f.movement(90,'Zelle payment from '+name);
 const before=await pending(request(f,'/api/learning/pending-entities'),ctx);expect(before.status).toBe(200);expect((await before.json()).candidates?.find((c:any)=>c.canonicalName.toLowerCase()===name.toLowerCase())?.isCovered).toBe(false);
 const confirmed=await db.entityContext.create({data:{companyId:f.company.id,pattern:name.toLowerCase(),role:'CLIENTE',source:'user',transactionDirection:'credit'}});
 const result=await learn(request(f,'/api/learning/rules',{pattern:name,role:'CLIENTE',glAccountCode:f.first.code,lockedDirection:'credit'}),ctx);expect(result.status).toBe(200);
 const draft=await db.bankRule.findFirstOrThrow({where:{companyId:f.company.id}});expect(draft.isActive).toBe(false);expect(draft.entityContextId).toBe(confirmed.id);expect(await db.entityContext.count({where:{companyId:f.company.id}})).toBe(1);
 const after=await pending(request(f,'/api/learning/pending-entities'),ctx);const c=(await after.json()).candidates?.find((c:any)=>c.canonicalName.toLowerCase()===name.toLowerCase());expect(c?.isCovered).toBe(true);expect(c?.coverageStatus).toBe('draft');
 await f.movement(-45,'Zelle payment to '+name);const partial=await pending(request(f,'/api/learning/pending-entities'),ctx);const result2=(await partial.json()).candidates?.find((c:any)=>c.canonicalName.toLowerCase()===name.toLowerCase());expect(result2?.coverageStatus).toBe('partial');expect(result2?.isCovered).toBe(false);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('statement draft binds the exact selected answer without activation or posting',async()=>{
 const f=await fixture();const m=await f.movement(125,'CUSTOMER SERVICE');const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('missing key');
 await saveBankClarifications(f.company.id,key,[{question:'What is the purpose?',answer:'service income'}],[],{userId:f.user.id,bankAccountId:f.bank.id,ids:[m.id]});
 const response=await create(request(f,'/api/bank-rules',{name:'Service receipts',transactionDirection:'credit',glAccountId:f.first.id,conditions:[{field:'description',operator:'contains',value:'CUSTOMER SERVICE'},{field:'bankAccountId',operator:'equals',value:f.bank.id}],evidenceSelection:{bankAccountId:f.bank.id,ids:[m.id]}}),ctx);const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(201);const rule=await db.bankRule.findUniqueOrThrow({where:{id:body.data.id}});expect(rule.isActive).toBe(false);
 const memory=await db.systemMemory.findUniqueOrThrow({where:{id:key}});expect(parseRuleEvidenceScope(memory.keywords)?.ruleId).toBe(rule.id);expect((await f.load(m.id)).glAccountId).toBeNull();expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});

import { normalizedConfirmedPurpose } from '@/lib/services/e5-confirmed-guidance';
it('neutral schedule qualifiers do not change purpose; negation, multiple economic parts and ownership are not stripped',()=>{
 expect(normalizedConfirmedPurpose('monthly bank fee')).toBe('bank fee');expect(normalizedConfirmedPurpose('comisión bancaria mensual')).toBe('comision bancaria');expect(normalizedConfirmedPurpose('quarterly professional fees')).toBe('professional fees');expect(normalizedConfirmedPurpose('honorarios profesionales anuales')).toBe('honorarios profesionales');
 expect(normalizedConfirmedPurpose('monthly not a bank fee')).toBe('not a bank fee');expect(normalizedConfirmedPurpose('monthly loan principal and loan interest')).toBe('loan principal and loan interest');expect(normalizedConfirmedPurpose('monthly personal credit card balance')).toBe('personal credit card balance');
});
it('contradictory confirmed scopes require a new explicit clarification; never post based on the latest unreviewed answer',async()=>{
 const f=await feeFixture();const m=await f.importOne('2025-04-01','-25');
 for(const [operator,answer] of [[f.user.id,'bank fee'],[f.other.id,'professional fees']]){const k=await bankClarificationKey(f.company.id,operator,f.bank.id,[m.id]);expect(await saveBankClarifications(f.company.id,k!,[{question:'What is the purpose?',answer}],[],{userId:operator,bankAccountId:f.bank.id,ids:[m.id]})).toBe(true);}
 const [audit]=await auditBankRules(f.company.id,f.user.id,[f.rule.id]);expect(audit.findings).toContain('economic_conflict');expect(audit.economic[0].status).not.toBe('supported');expect(audit.followups?.length).toBeGreaterThan(0);
 const next=audit.followups![0];const response=await correct(request(f,'/api/bank-rules/clarification-correction',{ruleId:f.rule.id,editRef:next.ref,answer:'bank fee',confirmed:true}));const b=await response.json();expect(response.status,JSON.stringify(b)).toBe(200);
 const [after]=await auditBankRules(f.company.id,f.other.id,[f.rule.id]);expect(after.findings).not.toContain('economic_conflict');expect(after.economic[0].status).toBe('supported');expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});

import { POST as suggest } from '@/app/api/learning/suggest-role/route';
it('the real assistant route reuses the shared explanation despite a UI reset and new operator, without calling an external provider',async()=>{
 const f=await feeFixture();const first=await f.importOne('2025-04-01','-25');const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[first.id]);
 await saveBankClarifications(f.company.id,key!,[{question:'What is the purpose?',answer:'bank fee'}],[],{userId:f.user.id,bankAccountId:f.bank.id,ids:[first.id]});
 const [before]=await auditBankRules(f.company.id,f.user.id,[f.rule.id]);const consent=await correct(request(f,'/api/bank-rules/clarification-correction',{ruleId:f.rule.id,editRef:before.history[0].editRef,answer:'bank fee',confirmed:true,reuseForRule:true}));expect(consent.status,await consent.text()).toBe(200);
 const second=await f.importOne('2025-05-01','-27');
 const response=await suggest(request(f,'/api/learning/suggest-role',{description:'MONTHLY SERVICE FEE',previewCounterparty:'Monthly service fee',previewRole:'',directionProfile:{creditPct:0,debitPct:1},sampleDescriptions:[first.description,second.description],previewAccountOnly:true,previewLocalOnly:true,previewSelection:{bankAccountId:f.bank.id,ids:[first.id,second.id]},resetClarification:true},f.otherToken),ctx);const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(200);expect(body.question??null).toBeNull();expect(body.localOnly===true||body.accountId===f.fee.id).toBe(true);
 expect((await readConfirmedBankSelection(f.company.id,f.other.id,f.bank.id,[first.id,second.id]))?.turns).toMatchObject([{question:'What is the purpose?',answer:'bank fee'}]);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});

it('a mixed signed selection is not reusable as confirmed evidence for separate incoming and outgoing accounting purposes',async()=>{
 const f=await fixture();const debit=await createTestGlAccount({companyId:f.company.id,code:'D-'+f.tag,name:'Bank Fees',accountType:'expense',normalBalance:'debit'});const rule=await f.rule({name:'Mixed',transactionDirection:'any',glAccountId:debit.id,debitGlAccountId:debit.id,creditGlAccountId:f.first.id});
 const a=await f.movement(75),b=await f.movement(-25);const ids=[a.id,b.id];const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,ids);expect(await saveBankClarifications(f.company.id,key!,[{question:'Purpose?',answer:'bank fee'}],[],{userId:f.user.id,bankAccountId:f.bank.id,ids})).toBe(true);
 const memory=await db.systemMemory.findUniqueOrThrow({where:{id:key!}});expect(parseRuleEvidenceScope(memory.keywords)?.direction).toBeNull();expect(parseRuleEvidenceScope(memory.keywords)?.ruleId).toBeNull();
 const [review]=await auditBankRules(f.company.id,f.user.id,[rule.id]);expect(review.incoming).toBe(1);expect(review.outgoing).toBe(1);expect(review.economic.every(row=>row.status!=='supported')).toBe(true);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
import { executeApplyAllUseCase } from '@/lib/services/apply-all-use-case';
it('once the rule has generated a journal, later assistant answers cannot alter its historical evidence',async()=>{
 const f=await feeFixture();const row=await f.importOne('2025-04-01','-25');const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[row.id]);const answers=[{question:'Purpose?',answer:'bank fee'}];
 expect(await saveBankClarifications(f.company.id,key!,answers,[],{userId:f.user.id,bankAccountId:f.bank.id,ids:[row.id]})).toBe(true);
 const opts={requirePostingReview:true,userId:f.user.id};const review=await executeApplyAllUseCase(f.company.id,opts);expect(review.enforcement?.status).toBe('CONFIRMATION_REQUIRED');
 const done=await executeApplyAllUseCase(f.company.id,{...opts,confirmed:true,reviewSnapshot:review.postingReview!.snapshot});expect(done.applyResult.appliedCount).toBe(1);
 const before=JSON.stringify(await db.systemMemory.findUniqueOrThrow({where:{id:key!}}));
 expect(await saveBankClarifications(f.company.id,key!,[{question:'Purpose?',answer:'professional fees'}],answers,{userId:f.user.id,bankAccountId:f.bank.id,ids:[row.id]})).toBe(false);
 expect(JSON.stringify(await db.systemMemory.findUniqueOrThrow({where:{id:key!}}))).toBe(before);
 const [audit]=await auditBankRules(f.company.id,f.other.id,[f.rule.id]);expect(audit.historicalLocked).toBe(true);expect(audit.followups??[]).toHaveLength(0);
});

it('N4 saves an insufficient new explanation but denies future scope',async()=>{
 const f=await feeFixture();const m=await f.importOne('2025-04-01','-25');const [row]=await auditBankRules(f.company.id,f.user.id,[f.rule.id]);const question=row.followups?.find(q=>q.key==='missing_purpose');expect(question).toBeTruthy();
 const response=await correct(request(f,'/api/bank-rules/clarification-correction',{ruleId:f.rule.id,editRef:question!.ref,answer:'No sé con seguridad',confirmed:true,reuseForRule:true}));const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(200);expect(body.reuseGranted).toBe(false);expect(body.row.history[0].answer).toBe('No sé con seguridad');
 expect(body.row.economic[0].status).not.toBe('supported');expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});

it('N4: unchanged answer with a new scope consent invalidates a stale editor reference',async()=>{
 const f=await feeFixture();const m=await f.importOne('2025-04-01','-25');const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);
 const text=[{question:'Purpose?',answer:'bank fee',previousAnswers:[]}];expect(await saveBankClarifications(f.company.id,key!,text,[],{userId:f.user.id,bankAccountId:f.bank.id,ids:[m.id]})).toBe(true);
 const [old]=await auditBankRules(f.company.id,f.user.id,[f.rule.id]);const [other]=await auditBankRules(f.company.id,f.other.id,[f.rule.id]);
 const grant=await correct(request(f,'/api/bank-rules/clarification-correction',{ruleId:f.rule.id,editRef:other.history[0].editRef,answer:'bank fee',confirmed:true,reuseForRule:true},f.otherToken));expect(grant.status).toBe(200);expect((await grant.json()).reuseGranted).toBe(true);
 expect((await db.systemMemory.findUniqueOrThrow({where:{id:key!}})).content).toBe(JSON.stringify(text));
 const stale=await correct(request(f,'/api/bank-rules/clarification-correction',{ruleId:f.rule.id,editRef:old.history[0].editRef,answer:'professional fee',confirmed:true}));expect(stale.status).toBe(409);
 const [fresh]=await auditBankRules(f.company.id,f.user.id,[f.rule.id]);expect(fresh.history[0]).toMatchObject({answer:'bank fee',reusableScope:true});expect(fresh.history[0].editRef).not.toBe(old.history[0].editRef);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
