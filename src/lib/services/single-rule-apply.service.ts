import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { createAuditLogWithRetry } from '@/lib/audit';
import {
  loadPendingHumanDecisionRefs,
  withoutPendingHumanDecision,
} from '@/lib/services/transaction-invariants';
import {
  executeApplyAll,
} from '@/lib/services/apply-all-engine';

// ─── Pending human-decision guard (E2E Decision-Learning Loop §6) ──────
//
// Same contract as the Apply-All guard (§2): a BankTransaction governed by an
// ACTIVE human decision must never be classified by single-rule apply. The
// governing decision is a PendingApproval row with
// action='ai_classification_proposal' and status='pending'; it references the
// transaction through payload.transactionId, whose real value is
// BankTransaction.importHash (documented in ai-proposal-approval.service).
// Resolved approvals (accepted/corrected/rejected/...) never exclude — only
// the still-pending decision does.

export async function excludePendingHumanDecisions(
  executor: Pick<typeof db, 'pendingApproval'>,
  companyId: string,
): Promise<Prisma.BankTransactionWhereInput> {
  return withoutPendingHumanDecision(
    await loadPendingHumanDecisionRefs(executor, companyId),
  );
}

export interface SingleRuleApplyInput {
  reviewedPeriod?: string;
  companyId: string;
  userId: string;
  rule: {
    id: string;
    name: string;
    glAccountId: string | null;
    debitGlAccountId: string | null;
    creditGlAccountId: string | null;
    postingMode?: string | null;
  };
  debitIds: string[];
  creditIds: string[];
}

export interface SingleRuleApplyResult {
  actualMatched: number;
  acquiredIds: string[];
  applyRecordId?: string;
  journalEntryCount:number;
  classifyOnlyCount:number;
}

/**
 * Reviewed historical application uses the identical transactional writer as
 * Apply All. The caller's reviewed movement IDs do not authorize any others.
 */
export async function executeSingleRuleClassificationApply(
  tx: any,
  input: SingleRuleApplyInput,
): Promise<SingleRuleApplyResult> {
  const {companyId,userId,rule,debitIds,creditIds}=input;
  const ids=[...debitIds,...creditIds];
  if(new Set(ids).size!==ids.length)throw Error('Duplicate reviewed movement');
  const rows=await tx.bankTransaction.findMany({
    where:{id:{in:ids},statement:{bankAccount:{companyId}}},
    select:{id:true,amount:true,description:true},
  });
  const movements=rows.map((row:any)=>({id:row.id,amount:Number(row.amount),description:row.description}));
  if(movements.some((row:any)=>row.amount<0?!debitIds.includes(row.id):!creditIds.includes(row.id)))throw Error('Reviewed movement direction changed');
  if(movements.length!==ids.length)throw Error('Reviewed movement scope changed');
  const result=await executeApplyAll(companyId,tx,{
    matchedRules:[{rule:{id:rule.id,name:rule.name,priority:null},txIds:ids,confidenceDistribution:{high:ids.length,medium:0,low:0}}],
    transactions:movements,totalAmount:movements.reduce((sum:number,row:any)=>sum+row.amount,0),totalCount:ids.length,remaining:0,
  },{userId,origin:'single-rule',ruleId:rule.id});
  await createAuditLogWithRetry({companyId,userId,action:'RULE_APPLIED',entity:'BankRule',entityId:rule.id,
    details:JSON.stringify({matchedCount:result.appliedCount,ruleName:rule.name,...(input.reviewedPeriod?{verified:true,period:input.reviewedPeriod}:{})})},tx);
  return {actualMatched:result.appliedCount,acquiredIds:result.acquiredIds??[],journalEntryCount:result.journalEntryCount,classifyOnlyCount:result.classifyOnlyCount??0,...(result.applyRecordId?{applyRecordId:result.applyRecordId}:{})};
}
