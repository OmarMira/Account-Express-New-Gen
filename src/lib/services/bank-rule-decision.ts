import { normalizeText } from '@/lib/rule-engine/conditions/normalize';
import { bankAccountScopeAllows, isBankAccountCondition } from '@/lib/rule-engine/bank-account-scope';
import { evaluateTransactionAgainstRules, type RuleMatchOutput, type RulePrecedenceRule, type RulePrecedenceTransaction } from './rule-precedence-engine';
import { entityFirstCheck } from './rule-matching-engine';

type StoredRule = RulePrecedenceRule & { companyId?: string };
export type BankRuleEntityPolicy = { knownSocioPatterns: string[]; entityFirstMode: boolean };

import { BankRuleDefinitionError, validateBankRuleDefinition } from './bank-rule-definition';
export { BankRuleDefinitionError, validateBankRuleDefinition } from './bank-rule-definition';

export type BankRuleDecisionOutput = RuleMatchOutput | (Omit<RuleMatchOutput,'reason'> & {
  reason:'RULE_DEFINITION_REVIEW'; definitionReviewRuleIds:string[];
});

/** A contradictory representation is not a second rule engine. Test both
 * independently only to prove an invalid rule cannot claim this movement.
 * Unknown/malformed definitions remain quarantined in their provable scope. */
function invalidRuleCouldAffect(tx:RulePrecedenceTransaction,rule:StoredRule):boolean{
  if(rule.transactionDirection==='debit'&&tx.amount>0||rule.transactionDirection==='credit'&&tx.amount<0)return false;
  const scope=Array.isArray(rule.conditions)?rule.conditions.filter(isBankAccountCondition):[];
  if(scope.length===1&&tx.bankAccountId){
    const value=(scope[0] as {value?:unknown}).value;
    if(bankAccountScopeAllows(scope,value)&&!bankAccountScopeAllows(scope,tx.bankAccountId))return false;
  }
  if(!Array.isArray(rule.conditions)||!rule.conditions.length||!rule.conditionType||rule.conditionValue==null)return true;
  try{
    const complete={...rule,conditionType:null,conditionValue:null};
    const legacy={...rule,conditions:undefined};
    const representations=[complete,legacy].map(r=>({...r,conditions:validateBankRuleDefinition(r)}));
    return representations.some(r=>evaluateTransactionAgainstRules(tx,[r]).candidates.length>0);
  }catch{return true;}
}

/** One authoritative candidate contract. Ranking is advisory: overlapping rules
 * never silently select an automatic winner. The same decision is consumed by
 * preview, simulation, import, apply and reconciliation. */
export function evaluateBankRuleDecision(
  tx: RulePrecedenceTransaction,
  rules: StoredRule[],
  entityPolicy?: BankRuleEntityPolicy,
): BankRuleDecisionOutput {
  if (!Number.isFinite(tx.amount) || tx.amount === 0) return { candidates: [], ambiguous: false, reason: 'NO_MATCH' };
  const active = rules.filter(rule => rule.isActive && (!tx.companyId || !rule.companyId || rule.companyId === tx.companyId));
  const validated: {rule:StoredRule;normalized:ReturnType<typeof validateBankRuleDefinition>}[]=[];
  const definitionReviewRuleIds:string[]=[];
  for(const rule of active){
    try{validated.push({rule,normalized:validateBankRuleDefinition(rule)});}
    catch(error){
      if(!(error instanceof BankRuleDefinitionError))throw error;
      if(invalidRuleCouldAffect(tx,rule))definitionReviewRuleIds.push(rule.id);
    }
  }
  if(definitionReviewRuleIds.length)return {candidates:[],ambiguous:false,reason:'RULE_DEFINITION_REVIEW',definitionReviewRuleIds:definitionReviewRuleIds.sort()};
  const skipSocio = entityPolicy?.entityFirstMode && entityPolicy.knownSocioPatterns.length > 0 &&
    entityFirstCheck(tx, entityPolicy.knownSocioPatterns, true).skipSocioRules;
  const permitted = validated.filter(({ rule, normalized }) => {
    if (!bankAccountScopeAllows(rule.conditions, tx.bankAccountId)) return false;
    return !skipSocio || !normalized.some(c => c.type.startsWith('description_') &&
      entityPolicy!.knownSocioPatterns.some(pattern => normalizeText(c.value).includes(normalizeText(pattern))));
  }).map(({ rule, normalized }) => ({ ...rule, conditions: normalized }));
  const result = evaluateTransactionAgainstRules(tx, permitted);
  if (result.candidates.length > 1) return { candidates: result.candidates, ambiguous: true, reason: 'AMBIGUOUS' };
  return result;
}
