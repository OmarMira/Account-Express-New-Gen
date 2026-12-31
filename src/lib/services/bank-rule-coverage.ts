import {evaluateBankRuleDecision,type BankRuleEntityPolicy} from './bank-rule-decision';
import type {RulePrecedenceRule,RulePrecedenceTransaction} from './rule-precedence-engine';
type StoredRule=RulePrecedenceRule&{companyId?:string};
export type RuleCoverage='active'|'draft'|'review'|'uncovered';
export function movementRuleCoverage(tx:RulePrecedenceTransaction,rules:StoredRule[],policy?:BankRuleEntityPolicy):RuleCoverage{
 const active=evaluateBankRuleDecision(tx,rules.filter(r=>r.isActive),policy);
 if(active.reason==='RULE_DEFINITION_REVIEW'||active.ambiguous)return 'review';
 if(active.winner)return 'active';
 const draft=evaluateBankRuleDecision(tx,rules.filter(r=>!r.isActive).map(r=>({...r,isActive:true})),policy);
 if(draft.reason==='RULE_DEFINITION_REVIEW'||draft.ambiguous)return 'review';
 return draft.winner?'draft':'uncovered';
}
