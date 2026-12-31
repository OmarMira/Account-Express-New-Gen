import type { Prisma } from '@prisma/client';
import { importAdapter, type ImportRuleResolution } from './rule-precedence-adapters';
import { getEngineMode, isRuleEngineV2Enabled, type EngineMode } from '@/lib/rule-engine/flag';
import { runRuleEngineV2 } from '@/lib/services/rule-engine-adapter';
import { loadEntityFirstContext } from './rule-matching-engine';
import { deriveMovementDirection } from './active-rule-integrity';
import {logger} from '@/lib/logger';
import { evaluateBankRuleDecision } from './bank-rule-decision';

export type { ImportRuleResolution } from './rule-precedence-adapters';

export interface ResolveImportRuleParams {
  id: string;
  date: Date;
  description: string;
  amount: number;
  bankAccountId: string;
  reference?: string;
}

export interface RuleRecord {
  id: string;
  name: string;
  companyId: string;
  priority: number;
  conditions: Prisma.JsonValue;
  conditionType: string | null;
  conditionValue: string | null;
  transactionDirection: string | null;
  glAccountId: string | null;
  debitGlAccountId: string | null;
  creditGlAccountId: string | null;
  isActive: boolean;
}

export async function resolveImportRule(
  txData: ResolveImportRuleParams,
  bankRules: RuleRecord[],
  companyId: string,
): Promise<ImportRuleResolution> {
  const policy = await loadEntityFirstContext(companyId);
  const match = evaluateBankRuleDecision({ ...txData, companyId }, bankRules, policy);
  const direction = deriveMovementDirection(txData.amount);
  if(match.reason==='RULE_DEFINITION_REVIEW')return {matchedRuleId:null,glAccountId:null,deterministicResult:'definition_review',definitionReviewRuleIds:match.definitionReviewRuleIds};
  if (match.winner) return importAdapter(match, bankRules, direction);
  if (match.ambiguous) return { matchedRuleId: null, glAccountId: null, deterministicResult: 'ambiguous' };
  // The model may propose only for a genuine no-match, and never select an
  // active rule through a second engine. Keep the existing optional V2 AI gate.
  if (direction && getEngineMode() === 'v2' && isRuleEngineV2Enabled()) {
    const proposal = await runRuleEngineV2(txData, [], { status: 'not_run' }, companyId);
    if(proposal.outcome==='pending'&&proposal.errorCode)logger.warn('Rule Engine v2 import evaluation failed',{errorCode:proposal.errorCode,companyId,bankAccountId:txData.bankAccountId,transactionId:txData.id});
    if (proposal.outcome === 'pending' && proposal.aiProposal) {
      return { matchedRuleId: null, glAccountId: null, deterministicResult: 'no_match', aiProposal: proposal.aiProposal };
    }
  }
  return { matchedRuleId: null, glAccountId: null };
}

export type ActiveRuleConsultationStatus = 'matched' | 'no_match' | 'ambiguous' | 'invalid' | 'unavailable';
export type ActiveRuleConsultationReason = 'matched' | 'no_match' | 'ambiguous' | 'missing_effective_gl' | 'invalid_direction' | 'rule_definition_review' | 'engine_disabled' | 'engine_error';
export interface ActiveRuleConsultation {
  engineMode: EngineMode;
  status: ActiveRuleConsultationStatus;
  matchedRuleId: string | null;
  glAccountId: string | null;
  evidence: { candidateRuleIds: string[]; reason: ActiveRuleConsultationReason; errorCode?: string };
}

/** Informational consultation uses the identical deterministic candidate contract. */
export async function consultActiveImportRule(
  txData: ResolveImportRuleParams,
  bankRules: RuleRecord[],
  companyId: string,
): Promise<ActiveRuleConsultation> {
  const engineMode = getEngineMode();
  const direction = deriveMovementDirection(txData.amount);
  if (!direction) return { engineMode, status: 'invalid', matchedRuleId: null, glAccountId: null, evidence: { candidateRuleIds: [], reason: 'invalid_direction' } };
  const match = evaluateBankRuleDecision({ ...txData, companyId }, bankRules, await loadEntityFirstContext(companyId));
  if(match.reason==='RULE_DEFINITION_REVIEW')return {engineMode,status:'invalid',matchedRuleId:null,glAccountId:null,evidence:{candidateRuleIds:match.definitionReviewRuleIds,reason:'rule_definition_review'}};
  const candidateRuleIds = match.candidates.map(c => c.ruleId);
  const resolved = importAdapter(match, bankRules, direction);
  if (resolved.matchedRuleId && resolved.glAccountId) return { engineMode, status: 'matched', ...resolved, evidence: { candidateRuleIds, reason: 'matched' } };
  const reason = match.ambiguous ? 'ambiguous' : match.winner ? 'missing_effective_gl' : 'no_match';
  const status = reason === 'missing_effective_gl' ? 'invalid' : reason;
  return { engineMode, status, matchedRuleId: null, glAccountId: null, evidence: { candidateRuleIds, reason } };
}
