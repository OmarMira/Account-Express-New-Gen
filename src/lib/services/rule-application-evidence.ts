import type { Prisma } from '@prisma/client';
import { createAuditLogWithRetry } from '@/lib/audit';
import { toCents } from '@/lib/money';

const SNAPSHOT_ACTION='RULE_APPLICATION_COMMITTED';
/** Exact evidence of what an authorized application wrote; not another rule matcher. */
export async function readRuleApplicationSnapshot(tx:Prisma.TransactionClient,companyId:string,recordId:string){
 const movements=await
tx.bankTransaction.findMany({where:{ruleApplyRecordId:recordId,statement:{bankAccount:{companyId}}},orderBy:{id:'asc'},select:{id:true,date:true,amount:true,description:true,glAccountId:true,matchedRuleId:true,journalEntryId:true,journalLineId:true,statementId:true}});
 const journals=await tx.journalEntry.findMany({where:{companyId,ruleApplyRecordId:recordId},orderBy:{id:'asc'},select:{id:true,date:true,status:true,lines:{orderBy:{id:'asc'},select:{id:true,glAccountId:true,debit:true,credit:true}}}});

 return {version:1,movements:movements.map(m=>({...m,date:m.date.toISOString(),amount:toCents(m.amount)})),journals:journals.map(j=>({...j,date:j.date.toISOString(),lines:j.lines.map(l=>({...l,debit:toCents(l.debit),credit:toCents(l.credit)}))}))};
}
export async function persistRuleApplicationSnapshot(tx:Prisma.TransactionClient,companyId:string,recordId:string,userId:string){
 const snapshot=await readRuleApplicationSnapshot(tx,companyId,recordId);
 await createAuditLogWithRetry({companyId,userId,action:SNAPSHOT_ACTION,entity:'RuleApplyRecord',entityId:recordId,details:JSON.stringify(snapshot)},tx);
}
export async function readCommittedRuleApplicationSnapshot(tx:Prisma.TransactionClient,companyId:string,recordId:string){
 const events=await tx.auditLog.findMany({where:{companyId,entity:'RuleApplyRecord',entityId:recordId,action:SNAPSHOT_ACTION},select:{details:true,hash:true},take:2});
 if(!events.length)return null;
 if(events.length!==1||!events[0].hash||!events[0].details)throw new Error('Invalid rule application audit evidence');
 return events[0].details;
}
