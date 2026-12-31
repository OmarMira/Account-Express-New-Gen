import { normalizeText } from '@/lib/rule-engine/conditions/normalize';
import { bankAccountScopeAllows } from '@/lib/rule-engine/bank-account-scope';
import { evaluateTransactionAgainstRules, type RuleMatchOutput, type RulePrecedenceRule, type RulePrecedenceTransaction } from './rule-precedence-engine';
import { entityFirstCheck } from './rule-matching-engine';

type StoredRule = RulePrecedenceRule & { companyId?: string };
export type BankRuleEntityPolicy = { knownSocioPatterns: string[]; entityFirstMode: boolean };

import { validateBankRuleDefinition } from './bank-rule-definition';
export { BankRuleDefinitionError, validateBankRuleDefinition } from './bank-rule-definition';

/** One authoritative candidate contract. Ranking is advisory: overlapping rules
 * never silently select an automatic winner. The same decision is consumed by
 * preview, simulation, import, apply and reconciliation. */
export function evaluateBankRuleDecision(
  tx: RulePrecedenceTransaction,
  rules: StoredRule[],
  entityPolicy?: BankRuleEntityPolicy,
): RuleMatchOutput {
  if (!Number.isFinite(tx.amount) || tx.amount === 0) return { candidates: [], ambiguous: false, reason: 'NO_MATCH' };
  const active = rules.filter(rule => rule.isActive && (!tx.companyId || !rule.companyId || rule.companyId === tx.companyId));
  const validated = active.map(rule => ({ rule, normalized: validateBankRuleDefinition(rule) }));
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
