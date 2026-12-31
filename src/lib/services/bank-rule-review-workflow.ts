import type { BankRuleAuditRow } from './bank-rule-audit';

export type RuleReviewStage = 'ready' | 'action' | 'manual' | 'protected';
export type RuleReviewAction = 'none' | 'answer' | 'edit_answer' | 'edit_rule' | 'manual';
export type RuleReviewWorkflow = { stage: RuleReviewStage; action: RuleReviewAction };

const ruleDefects = new Set(['invalid_conditions','invalid_account_or_direction','invalid_bank_scope','intent_direction','assigned_mismatch','overlap']);
const accountDefects = new Set(['account_mismatch','compatible_branch','scope_mismatch','intent_mismatch','account_not_resolved']);
/** One exclusive presentation state, not permission to create a journal entry.
 * Classification and posting remain independently guarded by the existing service.
 * A review with no available question must never masquerade as a task to answer. */
export function reviewWorkflow(row: BankRuleAuditRow): RuleReviewWorkflow {
  if(row.historicalLocked) return {stage:'protected',action:'none'};
  const evidence=row.economic??[];
  if(row.findings.some(f=>ruleDefects.has(f))||evidence.some(e=>e.status==='conflict'))
    return {stage:'action',action:'edit_rule'};
  if(row.findings.includes('no_matches')) return {stage:'manual',action:'manual'};
  if(evidence.length&&evidence.every(e=>e.status==='supported'))
    return {stage:'ready',action:'none'};
  if(row.followups?.length) return {stage:'action',action:'answer'};
  if(evidence.some(e=>accountDefects.has(e.reason)&&e.reference))
    return {stage:'action',action:'edit_rule'};
  if(!evidence.some(e=>e.reason==='financing_breakdown'||e.reason==='split_required'||e.reason==='recognition_basis'||e.reason==='receipt_requires_manual_accounting')&&row.history.some(turn=>turn.editRef))
    return {stage:'action',action:'edit_answer'};
  return {stage:'manual',action:'manual'};
}
