import { applyAllAdapter, type ApplyAllRuleResolution } from './rule-precedence-adapters';
import { evaluateBankRuleDecision } from './bank-rule-decision';
import { deriveMovementDirection, resolveEffectiveRuleGlAccountId } from './active-rule-integrity';
import type { EntityContext } from './rule-matching-engine';
import type { RuleRecord } from './rule-precedence-import-resolver';

export interface ResolveApplyAllParams {
  id: string;
  date: Date;
  description: string;
  amount: number;
  bankAccountId?: string;
  reference?: string;
}

export interface LegacyRuleContext {
  knownSocioPatterns: string[];
  entityFirstMode: boolean;
  rolePriorities: Record<string, number>;
  entityContexts: EntityContext[];
}

export async function resolveApplyAllRule(
  txData: ResolveApplyAllParams,
  bankRules: RuleRecord[],
  companyId: string,
  legacyCtx: LegacyRuleContext,
  forecastCandidateId?: string,
): Promise<ApplyAllRuleResolution> {
  const match = evaluateBankRuleDecision({ ...txData, companyId }, bankRules, legacyCtx);
  const resolution = applyAllAdapter(match, bankRules);
  if (resolution.resolvedRule && resolution.resolvedRule.id !== forecastCandidateId && !resolveEffectiveRuleGlAccountId(resolution.resolvedRule, deriveMovementDirection(txData.amount))) {
    return { matchedRuleId: null, resolvedRule: null };
  }
  return resolution;
}
