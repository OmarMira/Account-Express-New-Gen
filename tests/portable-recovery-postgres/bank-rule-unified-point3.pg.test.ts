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
import { previewRuleDraft } from '@/lib/services/rule-draft-preview';
import { simulateApply } from '@/lib/services/rule-simulation.service';
import { matchTransactions } from '@/lib/services/apply-all-engine';
import { getEngineMode, isRuleEngineAdapterEnabled } from '@/lib/rule-engine/flag';
import { auditBankRules } from '@/lib/services/bank-rule-audit';
import { bankClarificationKey, saveBankClarifications } from '@/lib/services/assistant-conversation-memory';
import { ImportService } from '@/lib/services/import.service';
import { POST as createLearningRule } from '@/app/api/learning/rules/route';
import { GET as scanPending } from '@/app/api/learning/pending-entities/route';

function selectMode(mode:string) {
  delete process.env.BANK_RULE_ENGINE;
  delete process.env.RULE_ENGINE_ADAPTER_ENABLED;
  delete process.env.RULE_ENGINE_V2_ENABLED;
  if(mode==='precedence'){process.env.BANK_RULE_ENGINE='precedence';process.env.RULE_ENGINE_ADAPTER_ENABLED='true';}
  if(mode==='v2'){process.env.BANK_RULE_ENGINE='v2';process.env.RULE_ENGINE_V2_ENABLED='true';}
  expect(getEngineMode()).toBe(mode);
}
it.each(['legacy','precedence','v2'])('parity of positive/negative movements across preview, simulation, apply and import: %s',async mode=>{
  selectMode(mode);
  const f=await fixture();
  const rule=await f.rule({conditions:[{field:'description',operator:'contains',value:f.tag},{field:'amount',operator:'amount_greater',value:100}]});
  const low=await f.movement(5),high=await f.movement(150),unrelated=await f.movement(150,'Unrelated service'),outflow=await f.movement(-150);
  const snapshot=async()=>JSON.stringify(await db.bankTransaction.findMany({where:{statementId:f.statement.id},orderBy:{id:'asc'}}));
  const before=await snapshot();
  const preview=await previewRuleDraft(f.company.id,rule);
  const simulation=await simulateApply(f.company.id);
  const match=await matchTransactions(f.company.id,{conflictPolicy:'report'});
  const ctx={knownSocioPatterns:[],entityFirstMode:false,rolePriorities:{},entityContexts:[]};
  const imp:string[]=[], apply:string[]=[],conflict:string[]=[];
  for(const txn of [low,high,unrelated,outflow]){
    const input={...txn,amount:Number(txn.amount),bankAccountId:f.bank.id};
    if((await resolveImportRule(input,[rule],f.company.id)).matchedRuleId===rule.id)imp.push(txn.id);
    if((await resolveApplyAllRule(input,[rule],f.company.id,ctx)).matchedRuleId===rule.id)apply.push(txn.id);
    if((await matchingActiveRules(input,[rule],ctx,isRuleEngineAdapterEnabled())).some(r=>r.id===rule.id)) conflict.push(txn.id);
  }
  const amounts=(ids:string[])=>[low,high,unrelated,outflow].filter(t=>ids.includes(t.id)).map(t=>Number(t.amount));
  const sets={preview:preview.sample.map(t=>t.id),simulate:simulation.matchResult.matchedRules.flatMap(r=>r.txIds),match:match.matchedRules.flatMap(r=>r.txIds),import:imp,apply,conflict};
  console.log('ENGINE_PARITY',mode,JSON.stringify(Object.fromEntries(Object.entries(sets).map(([key,ids])=>[key,amounts(ids)]))));
  for(const [key,ids] of Object.entries(sets))expect.soft(ids.sort(),key).toEqual([high.id]);
  expect(await snapshot()).toEqual(before);
  expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
import { evaluateBankRuleDecision, validateBankRuleDefinition } from '@/lib/services/bank-rule-decision';
import { consultActiveImportRule } from '@/lib/services/rule-precedence-import-resolver';

it('scoped composite, boundary, opposite direction and second bank are deterministic',async()=>{
  selectMode('legacy');
  const f=await fixture();
  const otherGl=await createTestGlAccount({companyId:f.company.id,code:'B2'+f.tag,name:'Other Cash',accountType:'asset',normalBalance:'debit'});
  const otherBank=await createTestBankAccount(f.company.id,otherGl.id,'Fictitious Other');
  const rule=await f.rule({conditions:[{field:'bankAccountId',operator:'equals',value:f.bank.id},{field:'description',operator:'contains',value:f.tag},{field:'amount',operator:'amount_greater',value:100}]});
  const ctx={knownSocioPatterns:[],entityFirstMode:false,rolePriorities:{},entityContexts:[]};
  for(const [amount,bankAccountId,expected] of [[100,f.bank.id,false],[101,f.bank.id,true],[-101,f.bank.id,false],[101,otherBank.id,false],[0,f.bank.id,false]] as const){
    const movement={id:randomUUID(),date:new Date('2025-03-10'),amount,bankAccountId,description:f.tag};
    const result=await resolveApplyAllRule(movement,[rule],f.company.id,ctx);
    expect(result.matchedRuleId).toBe(expected?rule.id:null);
    expect((await resolveImportRule(movement,[rule],f.company.id)).matchedRuleId).toBe(expected?rule.id:null);
    expect((await consultActiveImportRule(movement,[rule],f.company.id)).matchedRuleId).toBe(expected?rule.id:null);
    expect((await matchingActiveRules(movement,[rule],ctx,false)).map(r=>r.id)).toEqual(expected?[rule.id]:[]);
  }
});
it('two valid overlapping rules never silently choose a winner even when priorities differ',async()=>{
  selectMode('legacy');
  const f=await fixture();
  const a=await f.rule({priority:1}),b=await f.rule({priority:19,name:'Another candidate'});
  const tx=await f.movement(75);
  const movement={...tx,amount:Number(tx.amount),bankAccountId:f.bank.id};
  const ctx={knownSocioPatterns:[],entityFirstMode:false,rolePriorities:{},entityContexts:[]};
  expect((await matchingActiveRules(movement,[a,b],ctx,false)).map(r=>r.id).sort()).toEqual([a.id,b.id].sort());
  expect((await resolveApplyAllRule(movement,[a,b],f.company.id,ctx)).matchedRuleId).toBeNull();
  expect((await resolveImportRule(movement,[a,b],f.company.id)).matchedRuleId).toBeNull();
  expect((await consultActiveImportRule(movement,[a,b],f.company.id)).status).toBe('ambiguous');
  const simulation=await simulateApply(f.company.id);
  expect(simulation.matchResult.matchedRules).toHaveLength(0);
  const res=await f.run({createJournalEntries:true});
  expect(res.status).toBe(200);
  expect((await f.load(tx.id)).matchedRuleId).toBeNull();
  expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('complete V1 rules stay compatible; contradictions and unsupported conditions require review rather than matching',async()=>{
  selectMode('legacy');
  const f=await fixture();
  const old=await f.rule({conditions:[]});
  const tx=await f.movement(75);
  const movement={...tx,amount:Number(tx.amount),bankAccountId:f.bank.id};
  expect(evaluateBankRuleDecision(movement,[old]).winner?.ruleId).toBe(old.id);
  const bad=await f.rule({name:'Disagrees',conditions:[{field:'description',operator:'contains',value:'CONTRARY PATTERN'}]});
  expect(()=>validateBankRuleDefinition(bad)).toThrow();
  expect(evaluateBankRuleDecision(movement,[old,bad])).toMatchObject({reason:'RULE_DEFINITION_REVIEW',definitionReviewRuleIds:[bad.id],candidates:[]});
  expect(()=>validateBankRuleDefinition({...old,conditions:[{field:'reference',operator:'contains',value:'x'}]})).toThrow();
  expect(()=>validateBankRuleDefinition({...old,conditions:[],conditionType:null,conditionValue:null})).toThrow();
  expect(()=>validateBankRuleDefinition({...old,conditions:[{field:'amount',operator:'amount_greater',value:'NaN'}],conditionType:null,conditionValue:null})).toThrow();
  expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
  expect((await f.load(tx.id)).matchedRuleId).toBeNull();
});
it('actual reconciliation previews the complete condition and cannot apply before explicit review; confirmed application never includes the text-only partial match',async()=>{
  selectMode('legacy');const f=await fixture();
  await createTestGlAccount({companyId:f.company.id,code:'AR-'+f.tag,name:'Accounts Receivable',accountType:'asset',normalBalance:'debit'});
  const rule=await f.rule({intent:'CUSTOMER_PAYMENT',conditions:[{field:'description',operator:'contains',value:f.tag},{field:'amount',operator:'amount_greater',value:100}]});
  const low=await f.movement(5),high=await f.movement(150);
  const noConsent=await f.run();expect(noConsent.status).toBe(200);expect(noConsent.body.unresolvedRuleMatches).toBe(1);expect((await f.load(low.id)).matchedRuleId).toBeNull();expect((await f.load(high.id)).matchedRuleId).toBeNull();
  const key=await bankClarificationKey(f.company.id,f.user.id,f.bank.id,[high.id]);if(!key)throw Error('missing evidence');await saveBankClarifications(f.company.id,key,[{question:'Purpose?',answer:'service income'},{question:economicClarificationQuestions.recognition_basis.en,answer:receiptBasisLabels.earned_service.en,receiptBasis:'earned_service'}],[],{userId:f.user.id,bankAccountId:f.bank.id,ids:[high.id]});
  const review=await f.run({createJournalEntries:true});expect(review.body.status).toBe('CONFIRMATION_REQUIRED');expect(review.body.postingReview.rows[0].transactionIds).toEqual([high.id]);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
  const confirmed=await f.run({createJournalEntries:true,confirmed:true,reviewSnapshot:review.body.postingReview.snapshot});expect(confirmed.status).toBe(200);expect(confirmed.body.status).toBe('EXECUTED');
  expect((await f.load(low.id)).matchedRuleId).toBeNull();expect((await f.load(low.id)).isReconciled).toBe(false);expect((await f.load(high.id)).matchedRuleId).toBe(rule.id);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(1);
});
