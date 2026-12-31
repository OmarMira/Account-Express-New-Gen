import { beforeAll, afterAll, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { db } from '@/lib/db';
import { createSession } from '@/lib/sessions';
import { activateLocalE5, isLocalE5Selected } from '@/lib/ai-config';
import { POST as suggest } from '@/app/api/learning/suggest-role/route';
import {economicClarificationQuestions} from '@/lib/services/economic-clarification-contract';
import { readConfirmedBankSelection } from '@/lib/services/assistant-conversation-memory';
import { createTestCompany, createTestCompanyMember, createTestUser, createTestGlAccount, createTestBankAccount, createTestBankStatement, createTestBankTransaction } from '../helpers/factories';
import { initializeDefaultCompanyModuleEntitlements } from '@/lib/services/module-entitlement-initialization';
const url=new URL(process.env.DATABASE_URL??'');
if(url.hostname!=='127.0.0.1'||url.pathname!=='/accountexpress_bootstraptest'||!url.port||['5432','55481'].includes(url.port)||process.env.NODE_ENV!=='test')throw Error('Refusing any non-disposable database');
const external=vi.hoisted(()=>vi.fn(async()=>{throw Error('External requests prohibited in local acceptance')}));
vi.mock('@/lib/security/safe-fetch',()=>({safeFetch:external}));
beforeAll(async()=>{
 const [row]=await db.$queryRaw<{name:string}[]>`SELECT current_database() AS name`;
 expect(row.name).toBe('accountexpress_bootstraptest');
 expect(await db.company.count()).toBe(0);
 expect(await activateLocalE5()).toBe(true);
 expect(await isLocalE5Selected()).toBe(true);
});
afterAll(async()=>{await db.$disconnect()});
it('local E5 harness detects an explicit loan split deterministically; persisted clarification reopens for another operator without financial writes',async()=>{
 const tag=randomUUID();
 const c=await createTestCompany('Fictitious '+tag);
 const u=await createTestUser(tag+'@example.com'), other=await createTestUser('other-'+tag+'@example.com');
 await createTestCompanyMember(u.id,c.id);await createTestCompanyMember(other.id,c.id);
 await initializeDefaultCompanyModuleEntitlements(db,c.id);
 const bankGL=await createTestGlAccount({companyId:c.id,code:'CUSTOM-B',name:'Bank cash',accountType:'asset',normalBalance:'debit'});
 const bank=await createTestBankAccount(c.id,bankGL.id,'Fictitious Bank');
 const statement=await createTestBankStatement(c.id,bank.id);
 const description='Financed equipment installment, principal and interest';
 const m=await createTestBankTransaction(c.id,statement.id,{description,amount:-450,date:'2025-03-10'});
 const token=await createSession(u.id),otherToken=await createSession(other.id);
 const body={previewAccountOnly:true,previewSelection:{bankAccountId:bank.id,ids:[m.id]},description,previewCounterparty:'Fictitious Equipment Finance',previewRole:'Equipment finance company',directionProfile:{debitPct:1,creditPct:0}};
 const req=async(extra:object={},t=token)=>{
  const result=await suggest(new NextRequest('http://localhost/api/learning/suggest-role',{method:'POST',headers:{authorization:'Bearer '+t,'x-company-id':c.id,'content-type':'application/json','x-locale':'en'},body:JSON.stringify({...body,...extra})}),{params:Promise.resolve({})});
  const payload=await result.json();console.log('LOCAL_ACCEPTANCE_RESULT',result.status,JSON.stringify(payload));
  expect(result.status,JSON.stringify(payload)).toBe(200);return payload;
 };
 const financialSnapshot=async()=>db.$queryRaw<Array<{table_name:string;rows:string}>>`
 SELECT 'BankTransaction' AS table_name,COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id)::text,'[]') AS rows FROM "BankTransaction" t WHERE t."companyId"=${c.id}
 UNION ALL SELECT 'GlAccount',COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id)::text,'[]') FROM "GlAccount" t WHERE t."companyId"=${c.id}
 UNION ALL SELECT 'JournalEntry',COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id)::text,'[]') FROM "JournalEntry" t WHERE t."companyId"=${c.id}
 UNION ALL SELECT 'BankRule',COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.id)::text,'[]') FROM "BankRule" t WHERE t."companyId"=${c.id}
 ORDER BY table_name`;
 const before=await financialSnapshot();
 const first=await req();
 expect(first.accountId).toBeNull();expect(first.localOnly).toBe(true);
 expect(first.question).toBe(economicClarificationQuestions.financing_breakdown.en);
 const reply='Principal and interest on funded equipment';
 const second=await req({previewQuestion:first.question,previewAnswer:reply});
 expect(second.accountId).toBeNull();expect(second.question).toBeNull();
 const memory=await readConfirmedBankSelection(c.id,other.id,bank.id,[m.id]);
 expect(memory?.turns).toEqual([{question:first.question,answer:reply}]);
 const reopened=await req({},otherToken);
 expect(reopened.accountId).toBeNull();expect(reopened.question).toBeNull();
 expect(await financialSnapshot()).toEqual(before);
 expect(await db.journalEntry.count({where:{companyId:c.id}})).toBe(0);
 expect(await db.bankRule.count({where:{companyId:c.id}})).toBe(0);
 expect(external).not.toHaveBeenCalled();
},120000);
