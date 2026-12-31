import { runRuleWriteTransaction } from '@/lib/services/rule-write-transaction';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { AppError,NotFoundError } from '@/lib/api-error';
import { createAuditLogWithRetry } from '@/lib/audit';
import { FINAL_DECISION_SOURCE_ACTION } from '@/lib/final-decision-trace';
import { lockPostingRules } from './bank-rule-posting-lock';

/** Deletion must never erase the historical source of an accounting decision.
 * Deactivation, not deletion, is the safe explicit action for used rules. */
export async function deleteUnusedBankRules(companyId:string,userId:string,ids:readonly string[]){
 const unique=[...new Set(ids)].sort();
 return runRuleWriteTransaction(async tx=>{
   const rules=await tx.bankRule.findMany({where:{companyId,id:{in:unique}},select:{id:true,name:true}});
   if(rules.length!==unique.length)throw new NotFoundError('Some rules no longer exist for this company');
   await lockPostingRules(tx,companyId,unique);
   const used=[];
   for(const r of rules){
     const movements=await tx.bankTransaction.count({where:{matchedRuleId:r.id,statement:{bankAccount:{companyId}}}});
     const applications=await tx.ruleApplyRecord.count({where:{companyId,ruleId:r.id}});
     const priorDecisions=await tx.auditLog.count({where:{companyId,action:FINAL_DECISION_SOURCE_ACTION,details:{contains:JSON.stringify({matchedRuleId:r.id}).slice(1,-1)}}});
     if(movements||applications||priorDecisions)used.push({id:r.id,name:r.name,movements,applications,priorDecisions});
   }
   if(used.length)throw new AppError(409,'Used rules retain accounting history; deactivate instead.','RULE_HISTORY_PROTECTED',{rules:used});
   const deleted=await tx.bankRule.deleteMany({where:{companyId,id:{in:unique}}});
   if(deleted.count!==unique.length)throw new AppError(409,'Rule scope changed.','RULE_SCOPE_CHANGED');
   for(const r of rules)await createAuditLogWithRetry({companyId,userId,action:'RULE_DELETED',entity:'BankRule',entityId:r.id,details:JSON.stringify({ruleId:r.id,ruleName:r.name,matchedTransactionCount:0})},tx as unknown as Prisma.TransactionClient);
   return deleted.count;
 });
}
