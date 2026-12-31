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
import {POST as scan} from '@/app/api/ai-rules/scan/route';
import {POST as learn} from '@/app/api/learning/rules/route';
import {GET as pending} from '@/app/api/learning/pending-entities/route';
import {POST as apply} from '@/app/api/bank-rules/apply-all/route';
const ctx={params:Promise.resolve({})};
function req(f:Awaited<ReturnType<typeof fixture>>,route:string,body?:unknown){return new NextRequest('http://localhost'+route,{method:body===undefined?'GET':'POST',headers:{authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{})});}
it('scan splits actual mixed movements into separate signed selections without losing a minority occurrence',async()=>{
 const f=await fixture();const desc='NOVA WORKS DES:PAYMENT';
 const a=await f.movement(100,desc),b=await f.movement(100,desc),c=await f.movement(-30,desc);
 const res=await scan(req(f,'/api/ai-rules/scan',{}),ctx);const body=await res.json();expect(res.status,JSON.stringify(body)).toBe(200);
 const patterns=body.patterns.filter((p:any)=>p.description==='nova works');
 expect(patterns).toHaveLength(2);expect(new Set(patterns.map((p:any)=>p.id)).size).toBe(2);
 const credit=patterns.find((p:any)=>p.direction==='credit'),debit=patterns.find((p:any)=>p.direction==='debit');
 expect(credit.directionProfile).toEqual({creditPct:1,debitPct:0});expect(debit.directionProfile).toEqual({creditPct:0,debitPct:1});
 expect(credit.occurrences).toBe(2);expect(debit.occurrences).toBe(1);
 expect(credit.movementIds.toSorted()).toEqual([a.id,b.id].toSorted());expect(debit.movementIds).toEqual([c.id]);
 expect(credit.bankAccountId).toBe(f.bank.id);expect(debit.bankAccountId).toBe(f.bank.id);
});
it('draft without previously confirmed meaning never creates remembered context; a confirmed existing context is linked',async()=>{
 const f=await fixture();const res=await learn(req(f,'/api/learning/rules',{pattern:'NEW VENDOR',role:'CLIENTE',glAccountCode:f.first.code,lockedDirection:'credit'}),ctx);const body=await res.json();expect(res.status,JSON.stringify(body)).toBe(200);
 const draft=await db.bankRule.findUniqueOrThrow({where:{id:body.data.id}});expect(draft.isActive).toBe(false);expect(draft.entityContextId).toBeNull();expect(await db.entityContext.count({where:{companyId:f.company.id}})).toBe(0);
 const existing=await db.entityContext.create({data:{companyId:f.company.id,pattern:'known customer',role:'CLIENTE',source:'user'}});
 const next=await learn(req(f,'/api/learning/rules',{pattern:'KNOWN CUSTOMER',role:'CLIENTE',glAccountCode:f.first.code,lockedDirection:'credit'}),ctx);const nextBody=await next.json();expect(next.status,JSON.stringify(nextBody)).toBe(200);
 expect((await db.bankRule.findUniqueOrThrow({where:{id:nextBody.data.id}})).entityContextId).toBe(existing.id);
 expect(await db.entityContext.count({where:{companyId:f.company.id}})).toBe(1);
});
it('a manual active rule covers exact movements without requiring an entity-context foreign key',async()=>{
 const f=await fixture();const desc='NOVA WORKS DES:PAYMENT';
 await f.movement(100,desc);await f.movement(100,desc);
 const rule=await f.rule({name:'Manually configured Nova',conditionValue:'NOVA WORKS',conditions:[{field:'description',operator:'contains',value:'NOVA WORKS'}],entityContextId:null});
 const res=await pending(req(f,'/api/learning/pending-entities'),ctx);const body=await res.json();expect(res.status,JSON.stringify(body)).toBe(200);
 const candidate=body.candidates.find((c:any)=>c.canonicalName.toLowerCase()==='nova works');
 expect(candidate.coverageStatus).toBe('active');expect(candidate.isCovered).toBe(true);
 expect((await db.bankRule.findUniqueOrThrow({where:{id:rule.id}})).entityContextId).toBeNull();
});
it('user can select only a safe movement from one blocked rule and re-review exactly that subset',async()=>{
 const f=await fixture();await f.rule({intent:'CUSTOMER_PAYMENT'});
 const safe=await f.movement(100),blocked=await f.movement(70);
 await db.bankTransaction.update({where:{id:blocked.id},data:{date:new Date('2025-04-05')}});
 await db.fiscalPeriod.create({data:{companyId:f.company.id,name:'Closed April',startDate:new Date('2025-04-01'),endDate:new Date('2025-04-30'),isLocked:true}});
 await confirmedContext(f,safe.id);
 const all=await apply(req(f,'/api/bank-rules/apply-all',{}),ctx);const allBody=await all.json();expect(allBody.status).toBe('BLOCKED');
 const picked=await apply(req(f,'/api/bank-rules/apply-all',{selectedMovementIds:[safe.id]}),ctx);const selected=await picked.json();
 expect(picked.status,JSON.stringify(selected)).toBe(200);expect(selected.status).toBe('CONFIRMATION_REQUIRED');expect(selected.postingReview.rows.flatMap((r:any)=>r.transactionIds)).toEqual([safe.id]);
 const confirmed=await apply(req(f,'/api/bank-rules/apply-all',{selectedMovementIds:[safe.id],confirmed:true,reviewSnapshot:selected.postingReview.snapshot}),ctx);const out=await confirmed.json();
 expect(out.status).toBe('EXECUTED');expect(out.matched).toBe(1);expect((await f.load(safe.id)).journalEntryId).not.toBeNull();expect((await f.load(blocked.id)).matchedRuleId).toBeNull();expect((await f.load(blocked.id)).journalEntryId).toBeNull();
});
import {readConfirmedBankSelection} from '@/lib/services/assistant-conversation-memory';
it('the wizard saves actual confirmed meaning with the exact directional bank selection, not a guessed entity role',async()=>{
 const f=await fixture();const movement=await f.movement(100,'NOVA CONSULTING DES:PAYMENT');
 const conditions=[{field:'description',operator:'contains',value:'NOVA CONSULTING'},{field:'bankAccountId',operator:'equals',value:f.bank.id}];
 const response=await learn(req(f,'/api/learning/rules',{pattern:'NOVA CONSULTING',role:'CLIENTE',lockedDirection:'credit',glAccountCode:f.first.code,conditions,meaningEvidence:{confirmed:true,bankAccountId:f.bank.id,ids:[movement.id],answer:'Payment for consulting services'}}),ctx);
 const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(200);
 const rule=await db.bankRule.findUniqueOrThrow({where:{id:body.data.id}});expect(rule.isActive).toBe(false);expect(rule.entityContextId).toBeNull();expect(rule.conditions).toEqual(conditions);
 const other=await createTestUser('second-'+randomUUID()+'@example.com');await createTestCompanyMember(other.id,f.company.id);
 const remembered=await readConfirmedBankSelection(f.company.id,other.id,f.bank.id,[movement.id]);expect(remembered?.turns.map(turn=>typeof turn==='string'?turn:turn.answer)).toEqual(['Payment for consulting services']);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('wizard rejects forged evidence from another tenant without leaving a draft or remembered context',async()=>{
 const f=await fixture(),other=await fixture();const foreign=await other.movement(100,'NOVA CONSULTING DES:PAYMENT');
 const response=await learn(req(f,'/api/learning/rules',{pattern:'NOVA CONSULTING',role:'CLIENTE',lockedDirection:'credit',glAccountCode:f.first.code,conditions:[{field:'description',operator:'contains',value:'NOVA CONSULTING'},{field:'bankAccountId',operator:'equals',value:f.bank.id}],meaningEvidence:{confirmed:true,bankAccountId:f.bank.id,ids:[foreign.id],answer:'Payment for consulting services'}}),ctx);
 expect(response.status).toBe(409);expect(await db.bankRule.count({where:{companyId:f.company.id}})).toBe(0);expect(await db.entityContext.count({where:{companyId:f.company.id}})).toBe(0);expect(await db.systemMemory.count({where:{companyId:f.company.id}})).toBe(0);
});
import {getEntityCandidates} from '@/lib/services/entity-classifier';
it('an entity is not hidden by a name-matching rule whose additional amount condition is false',async()=>{
 const f=await fixture();const desc='NOVA WORKS DES:PAYMENT';
 await f.movement(100,desc);await f.movement(120,desc);
 await f.rule({conditionValue:'NOVA WORKS',conditions:[{field:'description',operator:'contains',value:'NOVA WORKS'},{field:'amount',operator:'amount_greater',value:1000}]});
 const candidates=await getEntityCandidates(f.company.id);
 expect(candidates.some(c=>c.canonicalName.toLowerCase()==='nova works')).toBe(true);
 const response=await scan(req(f,'/api/ai-rules/scan',{}),ctx);const body=await response.json();
 expect(body.patterns.some((p:any)=>p.description==='nova works')).toBe(true);
});
import {POST as auditRoute} from '@/app/api/bank-rules/audit/route';
import {POST as correction} from '@/app/api/bank-rules/clarification-correction/route';
async function readAudit(f:Awaited<ReturnType<typeof fixture>>,ruleId:string){
 const response=await auditRoute(req(f,'/api/bank-rules/audit',{ruleIds:[ruleId]}),ctx);const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(200);return body.data[0];
}
async function reply(f:Awaited<ReturnType<typeof fixture>>,ruleId:string,ref:string,answer:string,receiptBasis?:string,extra:Record<string,unknown>={}){
 const response=await correction(req(f,'/api/bank-rules/clarification-correction',{ruleId,editRef:ref,answer,confirmed:true,...(receiptBasis?{receiptBasis}:{}),...extra}),ctx);return {status:response.status,body:await response.json()};
}
it.each(['Ingreso por servicios que nunca se prestaron','Payment for consulting services never delivered','Es un cliente de servicios','Es una transaccion para Service Revenue (cuenta R1)'])('N2 blocks posting after free-text attack: %s',async(answer)=>{
 const f=await fixture();await f.rule({intent:'CUSTOMER_PAYMENT'});const m=await f.movement(100);
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('No evidence key');
 await saveBankClarifications(f.company.id,key,[{question:'What was the purpose of this payment?',answer}]);
 const response=await apply(req(f,'/api/bank-rules/apply-all',{}),ctx);const body=await response.json();expect(body.status).toBe('BLOCKED');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);expect((await f.load(m.id)).journalEntryId).toBeNull();
});
it('N3 records identity as identity; only actual purpose and separate explicit recognition permit a reviewed posting',async()=>{
 const f=await fixture();const m=await f.movement(150,'FICT SERVICE DES:PAYMENT');
 const response=await learn(req(f,'/api/learning/rules',{pattern:'FICT SERVICE',role:'CLIENTE',lockedDirection:'credit',glAccountCode:f.first.code,conditions:[{field:'description',operator:'contains',value:'FICT SERVICE'},{field:'bankAccountId',operator:'equals',value:f.bank.id}],meaningEvidence:{confirmed:true,bankAccountId:f.bank.id,ids:[m.id],answer:'Es un cliente de servicios',kind:'identity',locale:'es'}}),ctx);
 const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(200);const ruleId=body.data.id;
 let row=await readAudit(f,ruleId);expect(row.history[0].kind).toBe('identity');expect(row.history[0].question).toContain('FICT SERVICE');expect(row.economic[0].status).toBe('review');
 const purpose=row.followups.find((q:any)=>q.key==='missing_purpose');expect(purpose).toBeTruthy();
 const forged=await reply(f,ruleId,purpose.ref,'Cobro por servicios prestados','earned_service');expect(forged.status).toBe(400);
 const saved=await reply(f,ruleId,purpose.ref,'Clases de cerámica ya dictadas a los alumnos');expect(saved.status,JSON.stringify(saved.body)).toBe(200);row=saved.body.row;
 const recognition=row.followups.find((q:any)=>q.key==='recognition_basis');expect(recognition).toBeTruthy();expect(row.economic[0].status).toBe('review');
 const unstructured=await reply(f,ruleId,recognition.ref,'Ingreso por servicios ya prestados');expect(unstructured.status).toBe(400);
 const confirmed=await reply(f,ruleId,recognition.ref,'Ingreso por servicios ya prestados','earned_service');expect(confirmed.status,JSON.stringify(confirmed.body)).toBe(200);expect(confirmed.body.row.economic[0].status).toBe('review');
 const basis=confirmed.body.row.history.find((t:any)=>t.receiptBasis==='earned_service');
 expect(basis.editRef).toBeTruthy();
 const incomplete=await reply(f,ruleId,basis.editRef,'Ingreso por servicios ya prestados','earned_service',{receiptFacts:{providedOn:'2025-03-11',serviceDescription:'Clases de cerámica dictadas',notPreviouslyRecognized:true,correctsPriorPurpose:true}});
 expect(incomplete.status).toBe(400);
 const corrected=await reply(f,ruleId,basis.editRef,'Ingreso por servicios ya prestados','earned_service',{receiptFacts:{providedOn:'2025-03-09',serviceDescription:'Clases de cerámica dictadas',notPreviouslyRecognized:true,correctsPriorPurpose:true}});
 expect(corrected.status,JSON.stringify(corrected.body)).toBe(200);expect(corrected.body.row.economic[0].status).toBe('supported');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);expect((await f.load(m.id)).matchedRuleId).toBeNull();
});

it('N5 preserves the exact user-confirmed context without claiming rule coverage or trusting another tenant',async()=>{
 const f=await fixture(),other=await fixture();const desc='NOVA WORKS DES:PAYMENT';
 await f.movement(100,desc);await f.movement(120,desc);
 await db.entityContext.create({data:{companyId:f.company.id,pattern:'nova works',role:'CLIENTE',source:'user',transactionDirection:'credit',glAccountId:f.first.id}});
 await db.entityContext.create({data:{companyId:other.company.id,pattern:'nova works',role:'SOCIO',source:'user',transactionDirection:'credit',glAccountId:other.second.id}});
 const candidates=await getEntityCandidates(f.company.id);const candidate=candidates.find(c=>c.canonicalName.toLowerCase()==='nova works');
 expect(candidate).toMatchObject({hasContext:true,contextRole:'CLIENTE',suggestedAccountId:f.first.id,suggestedAccountCode:f.first.code,occurrences:2});
 expect(await db.bankRule.count({where:{companyId:f.company.id}})).toBe(0);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
 await db.entityContext.updateMany({where:{companyId:f.company.id},data:{transactionDirection:'debit'}});
 const incompatible=(await getEntityCandidates(f.company.id)).find(c=>c.canonicalName.toLowerCase()==='nova works');expect(incompatible?.hasContext).toBe(false);expect(incompatible?.suggestedAccountId).toBeUndefined();
});

it.each([
 'El servicio se prestara el mes que viene',
 'Pago por un trabajo que todavia esta pendiente de realizar',
 'Cobro de la factura 1042 que ya teniamos registrada como venta',
 'Devolvieron el dinero que les habiamos entregado',
 'We will perform the work next quarter',
 'Aporte de capital de mi socio',
])('round 3 B1: a conflicting purpose plus earned-service choice stays blocked: %s',async(answer)=>{
 const f=await fixture();const rule=await f.rule({intent:'CUSTOMER_PAYMENT'});const m=await f.movement(100);
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('No evidence key');
 await saveBankClarifications(f.company.id,key,[{question:'What was the purpose of this payment?',answer}]);
 const row=await readAudit(f,rule.id);const recognition=row.followups.find((q:any)=>q.key==='recognition_basis');expect(recognition).toBeTruthy();
 const choice=await reply(f,rule.id,recognition.ref,'Ingreso por un servicio ya prestado','earned_service');
 expect(choice.status,JSON.stringify(choice.body)).toBe(200);expect(choice.body.row.economic[0].status).toBe('review');
 const result=await apply(req(f,'/api/bank-rules/apply-all',{}),ctx);
 expect((await result.json()).status).toBe('BLOCKED');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('round 3 B2: future approval covers the observed concept, not merely the entity',async()=>{
 const f=await fixture();const rule=await f.rule({name:'NOVA',conditionType:'contains',conditionValue:'NOVA',conditions:[{field:'description',operator:'contains',value:'NOVA'}],intent:'CUSTOMER_PAYMENT'});
 const first=await f.movement(100,'NOVA SERVICE RECEIPT');
 await confirmedContext(f,first.id);
 const row=await readAudit(f,rule.id);const recognition=row.history.find((t:any)=>t.receiptBasis==='earned_service');expect(recognition?.editRef).toBeTruthy();
 const grant=await reply(f,rule.id,recognition.editRef,receiptBasisLabels.earned_service.en,'earned_service',{reuseForRule:true});
 expect(grant.status,JSON.stringify(grant.body)).toBe(200);expect(grant.body.reuseGranted).toBe(true);
 const same=await f.movement(100,'NOVA SERVICE RECEIPT');
 for(const description of ['NOVA ADVANCE DEPOSIT FUTURE WORK','NOVA REFUND OF OVERPAYMENT','NOVA LOAN PROCEEDS','NOVA DIFFERENT CONCEPT']){
   const movement=await f.movement(100,description);
   const response=await apply(req(f,'/api/bank-rules/apply-all',{selectedMovementIds:[movement.id]}),ctx);
   expect((await response.json()).status).toBe('BLOCKED');
   expect((await f.load(movement.id)).journalEntryId).toBeNull();
 }
 const response=await apply(req(f,'/api/bank-rules/apply-all',{selectedMovementIds:[same.id]}),ctx);
 expect((await response.json()).status).toBe('CONFIRMATION_REQUIRED');
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
import {activateLocalE5,isLocalE5Selected} from '@/lib/ai-config';
import {POST as suggestRound3} from '@/app/api/learning/suggest-role/route';
it('round 3 B3: identity-only memory asks the economic purpose through the assistant route with E5 selected',async()=>{
 process.env.AE_E5_LAB='1';process.env.AE_E5_LAB_PYTHON=process.execPath;process.env.AE_E5_LAB_WORKER='/nonexistent-round3-worker';
 expect(await activateLocalE5()).toBe(true);expect(await isLocalE5Selected()).toBe(true);
 const f=await fixture();const m=await f.movement(100,'NOVA CONSULTING DES:PAYMENT');
 const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[m.id]);if(!key)throw Error('No evidence key');
 await saveBankClarifications(f.company.id,key,[{question:'Who is this entity?',answer:'Es un cliente de servicios de consultoria',kind:'identity'}],[],{userId:f.user.id,bankAccountId:f.bank.id,ids:[m.id]});
 const response=await suggestRound3(req(f,'/api/learning/suggest-role',{description:m.description,previewCounterparty:'NOVA CONSULTING',previewRole:'CLIENTE',previewAccountOnly:true,previewSelection:{bankAccountId:f.bank.id,ids:[m.id]},directionProfile:{creditPct:1,debitPct:0},resetClarification:true}),ctx);
 const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(200);expect(body.accountId).toBeNull();expect([economicClarificationQuestions.missing_purpose.es,economicClarificationQuestions.missing_purpose.en]).toContain(body.question);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
