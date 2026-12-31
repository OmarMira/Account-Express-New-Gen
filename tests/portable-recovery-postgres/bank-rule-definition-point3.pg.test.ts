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
import { POST as createRule } from '@/app/api/bank-rules/route';
import { PUT as editRule } from '@/app/api/bank-rules/[id]/route';
import { POST as createLearningRule } from '@/app/api/learning/rules/route';
import { autoCreateRule } from '@/lib/services/entity-classifier';
import { evaluateBankRuleDecision,validateBankRuleDefinition } from '@/lib/services/bank-rule-decision';
const context={params:Promise.resolve({})};
const request=(f:Awaited<ReturnType<typeof fixture>>,body:unknown,method='POST')=>new NextRequest('http://localhost/api/bank-rules?companyId='+f.company.id,{method,headers:{authorization:'Bearer '+f.token,'x-company-id':f.company.id,'content-type':'application/json'},body:JSON.stringify(body)});
it('manual creation stores one coherent definition, never stale legacy mirror',async()=>{
 const f=await fixture();const conditions=[{field:'description',operator:'contains',value:f.tag},{field:'amount',operator:'amount_greater',value:'100'}];
 const r=await createRule(request(f,{name:'Coherent composite',conditionType:'contains',conditionValue:'Old label',conditions,transactionDirection:'credit',glAccountId:f.first.id,isActive:false}),context);
 const body=await r.json();expect(r.status,JSON.stringify(body)).toBe(201);
 const stored=await db.bankRule.findUniqueOrThrow({where:{id:body.data.id}});
 expect(stored.conditionValue).toBe(f.tag);expect(stored.conditions).toEqual(conditions);expect(stored.isActive).toBe(false);expect(validateBankRuleDefinition(stored)).toHaveLength(2);
 expect(evaluateBankRuleDecision({id:'m',date:new Date(),amount:5,bankAccountId:f.bank.id,description:f.tag},[{...stored,isActive:true}]).winner).toBeUndefined();
});
it('legacy amount condition becomes amount, never text; amount.equals avoids a misleading V1 mirror',async()=>{
 const f=await fixture();
 const r=await createRule(request(f,{name:'Amount threshold',conditionType:'amount_greater',conditionValue:'100',transactionDirection:'credit',glAccountId:f.first.id,isActive:false}),context);
 const body=await r.json();expect(r.status,JSON.stringify(body)).toBe(201);
 const first=await db.bankRule.findUniqueOrThrow({where:{id:body.data.id}});
 expect(first.conditions).toEqual([{field:'amount',operator:'amount_greater',value:'100'}]);
 const r2=await createRule(request(f,{name:'Exact amount',conditions:[{field:'amount',operator:'equals',value:'99'}],transactionDirection:'credit',glAccountId:f.first.id,isActive:false}),context);
 const b2=await r2.json();expect(r2.status,JSON.stringify(b2)).toBe(201);
 const second=await db.bankRule.findUniqueOrThrow({where:{id:b2.data.id}});
 expect(second.conditionType).toBe('amount_eq');expect(second.conditionValue).toBe('99');
 expect(validateBankRuleDefinition(second)).toEqual([{type:'amount_eq',value:'99'}]);
});
it('legacy-only edit cannot silently discard the other criteria of a composite rule',async()=>{
 const f=await fixture();const conditions=[{field:'description',operator:'contains',value:f.tag},{field:'amount',operator:'amount_greater',value:'100'}];
 const rule=await f.rule({conditions,isActive:false});
 const r=await editRule(request(f,{conditionType:'contains',conditionValue:'changed'},'PUT'),{params:Promise.resolve({id:rule.id})});
 expect(r.status).toBe(409);expect(await r.json()).toMatchObject({code:'COMPLETE_RULE_CONDITIONS_REQUIRED'});
 expect((await db.bankRule.findUniqueOrThrow({where:{id:rule.id}})).conditions).toEqual(conditions);
 const changed=[{field:'description',operator:'contains',value:'new full pattern'},{field:'amount',operator:'amount_greater',value:'250'}];
 const r2=await editRule(request(f,{conditions:changed},'PUT'),{params:Promise.resolve({id:rule.id})});
 const b=await r2.json();expect(r2.status,JSON.stringify(b)).toBe(200);
 const saved=await db.bankRule.findUniqueOrThrow({where:{id:rule.id}});
 expect(saved.conditions).toEqual(changed);expect(saved.conditionValue).toBe('new full pattern');expect(validateBankRuleDefinition(saved)).toHaveLength(2);
});
it('learning rule with a user-edited complete pattern retains those exact conditions, not the entity label',async()=>{
 const f=await fixture();
 const conditions=[{field:'description',operator:'starts_with',value:'Agreed statement pattern'},{field:'amount',operator:'amount_greater',value:'100'}];
 const r=await createLearningRule(request(f,{pattern:'Distinct business label',role:'CLIENTE',lockedDirection:'credit',glAccountCode:f.first.code,conditions}),context);
 const body=await r.json();expect(r.status,JSON.stringify(body)).toBe(200);
 const stored=await db.bankRule.findUniqueOrThrow({where:{id:body.data.id}});
 expect(stored.conditionValue).toBe('Agreed statement pattern');expect(stored.conditionType).toBe('starts_with');expect(stored.conditions).toEqual(conditions);expect(stored.isActive).toBe(false);expect(validateBankRuleDefinition(stored)).toHaveLength(2);
});
it('entity-assisted draft also uses edited conditions rather than alias as execution predicate',async()=>{
 const f=await fixture();
 const e=await db.entityContext.create({data:{companyId:f.company.id,pattern:'business alias',role:'CLIENTE',source:'user'}});
 const conditions=[{field:'description',operator:'starts_with',value:'Business receipt'},{field:'amount',operator:'amount_greater',value:'100'}];
 const result=await autoCreateRule(f.company.id,{entityContextId:e.id,pattern:'business alias',glAccountId:f.first.id,conditions},'credit');
 expect(result.ruleState).toBe('created-inactive');
 const stored=await db.bankRule.findUniqueOrThrow({where:{id:result.ruleId!}});
 expect(stored.conditionValue).toBe('Business receipt');expect(stored.conditions).toEqual(conditions);expect(stored.isActive).toBe(false);
 expect(validateBankRuleDefinition(stored)).toHaveLength(2);
 expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
it('non-finite amount condition is rejected before persistence',async()=>{
 const f=await fixture();
 const r=await createRule(request(f,{name:'Invalid amount',transactionDirection:'credit',glAccountId:f.first.id,isActive:false,conditions:[{field:'amount',operator:'amount_greater',value:'Infinity'}]}),context);
 expect(r.status).toBe(400);expect(await db.bankRule.count({where:{companyId:f.company.id}})).toBe(0);expect(await db.journalEntry.count({where:{companyId:f.company.id}})).toBe(0);
});
