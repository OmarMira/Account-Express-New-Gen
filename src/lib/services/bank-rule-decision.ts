import {evaluateCondition} from '@/lib/rule-engine/conditions';
import {normalizeInputsForCompatibility} from './rule-precedence-compat';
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
  // Each persisted representation is potentially authoritative until the user
  // repairs it. A well-formed false conjunct proves that representation cannot
  // match, even if another conjunct is unreadable. An invalid conjunct is
  // UNKNOWN, never silently normalized (e.g. negative amount) or false.
  // Restrict disjointness proof to validated elementary predicates. Complex
  // condition evaluators can fail closed internally; that is not proof of absence.
  const falsePredicate=(projection:StoredRule):boolean=>{
    try{
      const [condition]=validateBankRuleDefinition({...projection,transactionDirection:'any'});
      if(!condition||!['description_eq','description_contains','description_starts_with','description_ends_with','amount_eq','amount_gt','amount_lt','amount_range'].includes(condition.type))return false;
      const actual={...tx,id:tx.id??'',bankAccountId:tx.bankAccountId??'',companyId:tx.companyId??''};
      const {cond,tx:compatible}=normalizeInputsForCompatibility(condition,actual);
      return evaluateCondition(cond,compatible).match===false;
    }catch{return false;}
  };
  const fullPresent=rule.conditions!=null;
  const legacyPresent=rule.conditionType!=null||rule.conditionValue!=null;
  const fullDisjoint=Array.isArray(rule.conditions)&&rule.conditions.some(condition=>condition&&typeof condition==='object'&&!(Object.hasOwn(condition,'type')&&Object.hasOwn(condition,'field'))&&falsePredicate({...rule,conditions:[condition],conditionType:null,conditionValue:null}));
  const legacyDisjoint=Boolean(rule.conditionType&&rule.conditionValue!=null&&falsePredicate({...rule,conditions:undefined}));
  return !((fullPresent||legacyPresent)&&(!fullPresent||fullDisjoint)&&(!legacyPresent||legacyDisjoint));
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
