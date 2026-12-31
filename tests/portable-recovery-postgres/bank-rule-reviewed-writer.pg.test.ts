import {beforeAll,afterAll,it,expect} from 'vitest';
import {randomUUID} from 'node:crypto';
import {db} from '@/lib/db';
import {executeSingleRuleClassificationApply} from '@/lib/services/single-rule-apply.service';
import {executeApplyAll,matchTransactions} from '@/lib/services/apply-all-engine';
import {createTestCompany,createTestUser,createTestCompanyMember,createTestGlAccount,createTestBankAccount,createTestBankStatement,createTestBankTransaction} from '../helpers/factories';
const url=new URL(process.env.DATABASE_URL??'');
if(url.hostname!=='127.0.0.1'||url.pathname!=='/accountexpress_bootstraptest'||!url.port||['5432','55481'].includes(url.port)||process.env.NODE_ENV!=='test')throw Error('Refusing any non-disposable database');
beforeAll(async()=>{expect((await db.$queryRaw<{name:string}[]>`SELECT current_database() AS name`)[0].name).toBe('accountexpress_bootstraptest');expect(await db.company.count()).toBe(0);});
afterAll(async()=>{await db.$disconnect()});
async function fixture(){
 const tag=randomUUID().slice(0,8),company=await createTestCompany('Fictitious writer '+tag),user=await createTestUser(tag+'@example.com');await createTestCompanyMember(user.id,company.id);
 const cash=await createTestGlAccount({companyId:company.id,code:'C-'+tag,name:'Bank cash',accountType:'asset',normalBalance:'debit'}),expense=await createTestGlAccount({companyId:company.id,code:'E-'+tag,name:'Office supplies',accountType:'expense',normalBalance:'debit'});
 const bank=await createTestBankAccount(company.id,cash.id,'Fictitious bank'),statement=await createTestBankStatement(company.id,bank.id);
 const makeRule=(pattern:string)=>db.bankRule.create({data:{companyId:company.id,name:'Fictitious '+pattern,conditionType:'contains',conditionValue:pattern,conditions:[{field:'description',operator:'contains',value:pattern}],priority:10,transactionDirection:'debit',glAccountId:expense.id,debitGlAccountId:expense.id,isActive:true}});
 const rule=await makeRule('OFFICE');const movement=(description='OFFICE SUPPLIES')=>createTestBankTransaction(company.id,statement.id,{date:'2025-03-10',description,amount:-150});
 const m=await movement();const read=(id=m.id)=>db.bankTransaction.findUniqueOrThrow({where:{id}});
 const snapshot=async()=> (await db.$queryRaw<{row:string}[]>`SELECT to_jsonb(t)::text AS row FROM "BankTransaction" t WHERE t.id=${m.id}`)[0].row;
 const apply=()=>db.$transaction(tx=>executeSingleRuleClassificationApply(tx,{companyId:company.id,userId:user.id,rule,debitIds:[m.id],creditIds:[]}),{isolationLevel:'Serializable',timeout:60000});
 const counts=async()=>({journals:await db.journalEntry.count({where:{companyId:company.id}}),applications:await db.ruleApplyRecord.count({where:{companyId:company.id}})});
 return {company,user,cash,expense,rule,makeRule,m,movement,read,snapshot,apply,counts};
}
// Real PostgreSQL replacements for the obsolete simulated Prisma ledger in
// reviewed-rule-matching and the write portion of rule-matching-engine.
it('reviewed writer generates precisely balanced actual journal lines and the application anchor',async()=>{
 const f=await fixture();const result=await f.apply();expect(result.actualMatched).toBe(1);const row=await f.read();expect(row.glAccountId).toBe(f.expense.id);expect(row.matchedRuleId).toBe(f.rule.id);
 const entry=await db.journalEntry.findUniqueOrThrow({where:{id:row.journalEntryId!},include:{lines:true}});expect(entry.status).toBe('posted');expect(entry.ruleApplyRecordId).toBe(row.ruleApplyRecordId);expect(entry.lines.map(l=>({account:l.glAccountId,debit:Number(l.debit),credit:Number(l.credit)}))).toEqual(expect.arrayContaining([{account:f.expense.id,debit:150,credit:0},{account:f.cash.id,debit:0,credit:150}]));expect(entry.lines).toHaveLength(2);expect(await f.counts()).toEqual({journals:1,applications:1});
});
it('second application of the same movement cannot create a second journal or application',async()=>{
 const f=await fixture();expect((await f.apply()).actualMatched).toBe(1);expect((await f.apply()).actualMatched).toBe(0);expect(await f.counts()).toEqual({journals:1,applications:1});
});
it('locked fiscal period leaves every field and ledger unchanged',async()=>{
 const f=await fixture();await db.fiscalPeriod.create({data:{companyId:f.company.id,name:'Locked March',startDate:new Date('2025-03-01'),endDate:new Date('2025-03-31'),isLocked:true}});const before=await f.snapshot();await expect(f.apply()).rejects.toBeTruthy();expect(await f.snapshot()).toBe(before);expect(await f.counts()).toEqual({journals:0,applications:0});
});
it('a reconciled movement remains untouched by the reviewed writer',async()=>{
 const f=await fixture();await db.bankTransaction.update({where:{id:f.m.id},data:{isReconciled:true}});const before=await f.snapshot();expect((await f.apply()).actualMatched).toBe(0);expect(await f.snapshot()).toBe(before);expect(await f.counts()).toEqual({journals:0,applications:0});
});
it('a second active matching rule causes the reviewed write to fail without a partial financial effect',async()=>{
 const f=await fixture();await f.makeRule('SUPPLIES');const before=await f.snapshot();await expect(f.apply()).rejects.toMatchObject({code:'STALE_RULE_MATCH'});expect(await f.snapshot()).toBe(before);expect(await f.counts()).toEqual({journals:0,applications:0});
});
it('batch write acquires only the unambiguous movement and retains the conflict unassigned',async()=>{
 const f=await fixture();await f.makeRule('SUPPLIES');const validRule=await f.makeRule('STORAGE'),good=await f.movement('STORAGE RENT');const match=await matchTransactions(f.company.id);expect(match.conflicts?.map(c=>c.transaction.id)).toContain(f.m.id);expect(match.matchedRules.map(r=>r.rule.id)).toEqual([validRule.id]);
 const result=await db.$transaction(tx=>executeApplyAll(f.company.id,tx,match,{userId:f.user.id,origin:'batch'}),{isolationLevel:'Serializable',timeout:60000});expect(result.appliedCount).toBe(1);const bad=await f.read(),ok=await f.read(good.id);expect(bad.glAccountId).toBeNull();expect(bad.matchedRuleId).toBeNull();expect(bad.journalEntryId).toBeNull();expect(ok.matchedRuleId).toBe(validRule.id);expect(ok.journalEntryId).toBeTruthy();expect(ok.ruleApplyRecordId).toBeTruthy();expect(await f.counts()).toEqual({journals:1,applications:1});
});
