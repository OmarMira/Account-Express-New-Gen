import type { Prisma } from '@prisma/client';
import { createAuditLogWithRetry } from '@/lib/audit';
import { toCents } from '@/lib/money';
import { computeAuditHash, computeEntryHashV2 } from '@/lib/journal-hash';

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
 const events=await tx.auditLog.findMany({where:{companyId,entity:'RuleApplyRecord',entityId:recordId,action:SNAPSHOT_ACTION},take:2});
 if(!events.length)return null;
 if(events.length!==1||!events[0].hash||!events[0].details)throw new Error('Invalid rule application audit evidence');
 return events[0];
}

/** A draft may be posted by the authorized journal action. Preserve every
 * original movement and financial line; accept ONLY a sealed and authenticated
 * draft-to-posted transition recorded after the original application. */
export async function matchesCommittedRuleApplication(
 tx:Prisma.TransactionClient,companyId:string,recordId:string,
 committed:NonNullable<Awaited<ReturnType<typeof readCommittedRuleApplicationSnapshot>>>,
):Promise<boolean>{
 const live=await readRuleApplicationSnapshot(tx,companyId,recordId);
 if(JSON.stringify(live)===committed.details)return true;
 if(!committed.hash||computeAuditHash(committed)!==committed.hash||!committed.details)return false;
 let expected:ReturnType<typeof readRuleApplicationSnapshot> extends Promise<infer T>?T:never;
 try{expected=JSON.parse(committed.details)}catch{return false}
 if(expected.version!==1||!Array.isArray(expected.journals)||!Array.isArray(expected.movements))return false;
 const original=new Map(expected.journals.map(j=>[j.id,j]));
 const transitioned:string[]=[];
 const normalized={...live,journals:live.journals.map(j=>{
   if(original.get(j.id)?.status==='draft'&&j.status==='posted'){
     transitioned.push(j.id);return {...j,status:'draft'};
   }
   return j;
 })};
 if(!transitioned.length||JSON.stringify(normalized)!==committed.details)return false;
 for(const id of transitioned){
   const journal=await tx.journalEntry.findFirst({where:{id,companyId,ruleApplyRecordId:recordId,status:'posted'},include:{lines:true}});
   if(!journal||journal.hashVersion!=='v2'||!journal.hash||computeEntryHashV2(journal)!==journal.hash)return false;
   const events=await tx.auditLog.findMany({where:{companyId,entity:'journalEntry',entityId:id,action:'post',createdAt:{gte:committed.createdAt}},take:2});
   if(events.length!==1||!events[0].hash||computeAuditHash(events[0])!==events[0].hash)return false;
 }
 return true;
}
