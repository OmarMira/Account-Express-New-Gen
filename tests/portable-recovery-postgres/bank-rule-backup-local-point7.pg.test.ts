import {beforeAll,afterAll,expect,it} from 'vitest';
import {randomUUID} from 'node:crypto';
import {db} from '@/lib/db';
import {createBackup} from '@/lib/backup';
import {restoreCompanyBackupCoordinated} from '@/lib/backup-restore';
import {appendEntryToJournalChain} from '@/lib/journal-chain';
import {createAuditLogWithRetry} from '@/lib/audit';
import {evaluateBankRuleDecision,validateBankRuleDefinition} from '@/lib/services/bank-rule-decision';
import {resolveImportRule} from '@/lib/services/rule-precedence-import-resolver';
import {resolveApplyAllRule} from '@/lib/services/rule-precedence-apply-all-resolver';
import {matchingActiveRules,matchTransactions} from '@/lib/services/apply-all-engine';
import {simulateApply} from '@/lib/services/rule-simulation.service';
import {readConfirmedBankSelection} from '@/lib/services/assistant-conversation-memory';
import {createTestCompany,createTestCompanyMember,createTestUser,createTestGlAccount,createTestBankAccount,createTestBankStatement,createTestBankTransaction,createTestJournalEntry} from '../helpers/factories';
const url=new URL(process.env.DATABASE_URL??'');
if(url.hostname!=='127.0.0.1'||url.pathname!=='/accountexpress_bootstraptest'||!url.port||['5432','55481'].includes(url.port)||process.env.NODE_ENV!=='test')throw Error('Refusing non-disposable PostgreSQL');
beforeAll(async()=>{const [row]=await db.$queryRaw<{name:string}[]>`SELECT current_database() AS name`;expect(row.name).toBe('accountexpress_bootstraptest');expect(await db.company.count()).toBe(0)});
afterAll(async()=>{await db.$disconnect()});
it('restores legacy-shaped rules without inventing context, preserves posted journals and applies all conditions consistently',async()=>{
 const tag=randomUUID();
 const c=await createTestCompany('Fictional restore '+tag), u=await createTestUser(tag+'@example.com');
 await createTestCompanyMember(u.id,c.id);
 const bankGL=await createTestGlAccount({companyId:c.id,code:'BANK-'+tag,name:'Bank cash',accountType:'asset',normalBalance:'debit'});
 const revenue=await createTestGlAccount({companyId:c.id,code:'REV-'+tag,name:'Consulting income',accountType:'revenue',normalBalance:'credit'});
 const bank=await createTestBankAccount(c.id,bankGL.id,'Fictitious restore bank');
 const st=await createTestBankStatement(c.id,bank.id);
 const make=(name:string,conditionValue:string,conditions:any,isActive=true)=>db.bankRule.create({data:{companyId:c.id,name,conditionType:'contains',conditionValue,transactionDirection:'credit',glAccountId:revenue.id,creditGlAccountId:revenue.id,isActive,conditions}});
 const scoped=await make('Old scoped','LEGACY SCOPED',[{field:'description',operator:'contains',value:'LEGACY SCOPED'},{field:'bankAccountId',operator:'equals',value:bank.id}]);
 const compound=await make('Old compound','LEGACY COMPOUND',[{field:'description',operator:'contains',value:'LEGACY COMPOUND'},{field:'amount',operator:'amount_greater',value:1000}]);
 const ambiguous=await make('Old contradictory','LEGACY WRONG',[{field:'description',operator:'contains',value:'LEGACY CONTRADICTORY'}],false);
 const mov=async(description:string,amount:number)=>createTestBankTransaction(c.id,st.id,{description,amount,date:'2025-04-10'});
 const posted=await mov('LEGACY SCOPED already posted',150);
 const entry=await createTestJournalEntry(c.id,{date:'2025-04-10',description:'Existing accounting entry',lines:[{glAccountId:bankGL.id,debit:150,credit:0},{glAccountId:revenue.id,debit:0,credit:150}]});
 await db.$transaction(tx=>appendEntryToJournalChain(tx,{companyId:c.id,entryId:entry.id}));
 await db.bankTransaction.update({where:{id:posted.id},data:{journalEntryId:entry.id,matchedRuleId:scoped.id,glAccountId:revenue.id,status:'posted'}});
 await createAuditLogWithRetry({companyId:c.id,userId:u.id,action:'JOURNAL_POSTED',entity:'JournalEntry',entityId:entry.id});
 const small=await mov('LEGACY COMPOUND low',5), big=await mov('LEGACY COMPOUND high',1001), scopedNew=await mov('LEGACY SCOPED later',200);
 const snapshot=async()=>db.$queryRaw<Array<{t:string;rows:string}>>`
 SELECT 'BankRule' as t,COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.id)::text,'[]') as rows FROM "BankRule" x WHERE x."companyId"=${c.id}
 UNION ALL SELECT 'BankTransaction',COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.id)::text,'[]') FROM "BankTransaction" x WHERE x."companyId"=${c.id}
 UNION ALL SELECT 'JournalEntry',COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.id)::text,'[]') FROM "JournalEntry" x WHERE x."companyId"=${c.id}
 UNION ALL SELECT 'JournalLine',COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.id)::text,'[]') FROM "JournalLine" x JOIN "JournalEntry" j ON j.id=x."entryId" WHERE j."companyId"=${c.id}
 ORDER BY t`;
 const before=await snapshot();
 const exported=await createBackup(c.id,u.id);
 const restored=await restoreCompanyBackupCoordinated(c.id,Buffer.from(exported.data,'base64').toString('utf8'));
 expect(restored.status,JSON.stringify(restored)).toBe('committed');
 expect(await snapshot()).toEqual(before);
 const rules=await db.bankRule.findMany({where:{companyId:c.id}});
 expect(rules).toHaveLength(3);
 expect(rules.every(rule=>rule.intent===null&&rule.entityContextId===null)).toBe(true);
 const active=rules.filter(rule=>rule.isActive);
 const ctx={knownSocioPatterns:[],entityFirstMode:false,rolePriorities:{},entityContexts:[]};
 for(const [m,winner] of [[small,null],[big,compound.id],[scopedNew,scoped.id]] as const){
  const data={...m,amount:Number(m.amount),bankAccountId:bank.id};
  expect(evaluateBankRuleDecision(data,active,ctx).winner?.ruleId??null).toBe(winner);
  expect((await resolveImportRule(data,active,c.id)).matchedRuleId).toBe(winner);
  expect((await resolveApplyAllRule(data,active,c.id,ctx)).matchedRuleId).toBe(winner);
  expect((await matchingActiveRules(data,active,ctx,false)).map(rule=>rule.id)).toEqual(winner?[winner]:[]);
 }
 const simulated=await simulateApply(c.id);
 const matched=await matchTransactions(c.id,{conflictPolicy:'report'});
 for(const rows of [simulated.matchResult.matchedRules,matched.matchedRules]){
  const ids=rows.flatMap(row=>row.txIds);expect(ids).toContain(big.id);expect(ids).toContain(scopedNew.id);expect(ids).not.toContain(small.id);expect(ids).not.toContain(posted.id);
 }
 const bad=rules.find(rule=>rule.id===ambiguous.id)!;
 expect(bad.isActive).toBe(false);
 expect(()=>validateBankRuleDefinition(bad)).toThrow();
 const accidentalActive=[...active,{...bad,isActive:true}];
 const unaffected=evaluateBankRuleDecision({...big,amount:Number(big.amount),bankAccountId:bank.id},accidentalActive,ctx);
 expect(unaffected.winner?.ruleId).toBe(compound.id);
 for(const description of ['LEGACY WRONG','LEGACY CONTRADICTORY']){
  const affected=evaluateBankRuleDecision({...big,description,amount:Number(big.amount),bankAccountId:bank.id},accidentalActive,ctx);
  expect(affected).toMatchObject({reason:'RULE_DEFINITION_REVIEW',definitionReviewRuleIds:[bad.id]});
  expect(affected.winner).toBeUndefined();

 }
 expect((await readConfirmedBankSelection(c.id,u.id,bank.id,[scopedNew.id]))?.turns).toEqual([]);
 expect(await snapshot()).toEqual(before);
},120000);
