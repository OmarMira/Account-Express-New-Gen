import { runRuleWriteTransaction } from '@/lib/services/rule-write-transaction';
import { lockPostingRules } from '@/lib/services/bank-rule-posting-lock';
import { buildPostingReview, postingReviewDecision, type PostingReview } from '@/lib/services/bank-rule-posting-review';
import type { Prisma } from '@prisma/client';
import { createAuditLogWithRetry } from '@/lib/audit';
import { db } from '@/lib/db';
import {
  matchTransactionsWithShadow,
  executeApplyAll,
} from '@/lib/services/apply-all-engine';
import { persistShadowSummaryBestEffort } from '@/lib/services/rule-precedence-shadow';
import type { MatchResult, ApplyResult } from '@/lib/services/apply-all-engine';
import { ShadowMetricsReader, type ShadowMetricsQuery } from '@/lib/services/shadow-metrics-reader';
import { PrismaAuditLogRepository } from '@/lib/db/audit-log-repository';
import { isOperationalPolicyObservationEnabled } from '@/lib/rule-engine/flag';
import {
  observePolicy,
  type PolicyObservationResponse,
} from '@/lib/operational-policy/apply-all-observer';
import { APPLY_ALL_OBSERVATION_CONFIG } from '@/lib/operational-policy/apply-all-observation-config';
import { evaluateOperationalPolicy } from '@/lib/operational-policy/policy-service';
import type { OperationalPolicyDecision, OperationalPolicyProfile } from '@/lib/operational-policy/types';
import { AppError, ValidationError } from '@/lib/api-error';
import { evaluateBankRuleDecision } from '@/lib/services/bank-rule-decision';
import { loadEntityFirstContext } from '@/lib/services/rule-matching-engine';
import { toRulePrecedenceRule } from '@/lib/services/rule-precedence-shadow';
import type { RulePrecedenceRule, RulePrecedenceTransaction } from '@/lib/services/rule-precedence-engine';

// ── S7-11: Enforcement types ─────────────────────────────────────────

export type EnforcementStatus = 'EXECUTED' | 'CONFIRMATION_REQUIRED' | 'BLOCKED';

export interface PolicyWarning {
  reasonCode: string;
  transactionCount: number;
  profileId: string;
  profileVersion: string;
}

export interface PolicyUnavailable {
  errorCode: string;
}

export interface ConfirmationDecision {
  reasonCode: string;
  summary: string;
  profileId: string;
  profileVersion: string;
  readinessStatus: 'READY' | 'NOT_READY' | 'INSUFFICIENT_DATA';
}

export interface ConfirmationContext {
  transactionCount: number;
  matchedRuleCount: number;
}

export interface BlockReason {
  reasonCode: string;
  summary: string;
  // Absent when the block is not produced by a policy decision (for example a
  // policy evaluation failure on a CONFIRM flow — S22(a)).
  profileId?: string;
  profileVersion?: string;
}

export interface EnforcementResult {
  status: EnforcementStatus;
  policyWarning?: PolicyWarning;
  policyUnavailable?: PolicyUnavailable;
  decision?: ConfirmationDecision;
  context?: ConfirmationContext;
  block?: BlockReason;
}

/**
 * Internal evaluation output. `reviewRequired` is deliberately NOT part of
 * EnforcementResult: it is an execution instruction, not a policy verdict, so
 * the public enforcement shape stays byte-identical for existing consumers.
 */
interface PolicyEvaluation {
  enforcement: EnforcementResult;
  reviewRequired: boolean;
}

export interface ApplyAllUseCaseResult {
  matchResult: MatchResult;
  applyResult: ApplyResult;
  policyObservation?: PolicyObservationResponse;
  enforcement?: EnforcementResult;
  postingReview?: PostingReview;
}

function buildObservationWindow(
  now: Date,
  windowDays: number,
): { from: Date; to: Date } {
  const from = new Date(now);
  from.setDate(from.getDate() - windowDays);
  from.setUTCHours(0, 0, 0, 0);
  const to = new Date(now);
  to.setUTCHours(23, 59, 59, 999);
  return { from, to };
}

function classifyObservationError(error: unknown): string {
  if (error instanceof ValidationError) {
    return 'POLICY_VALIDATION_ERROR';
  }
  if (error instanceof AppError) {
    return 'POLICY_PROVIDER_ERROR';
  }
  return 'POLICY_INTERNAL_ERROR';
}

// ── S7-11: Enforcement profile (inline — extract only when a second consumer needs it) ──

const ENFORCEMENT_PROFILE: OperationalPolicyProfile = {
  id: 'standard-enforcement-v1',
  name: 'Standard Enforcement Policy',
  version: '1.0.0',
  defaultAction: 'ALLOW',
  rules: [
    {
      id: 'enforce-apply-all-not-ready',
      context: 'APPLY_ALL',
      readinessStatus: 'NOT_READY',
      action: 'CONFIRM',
      reasonCode: 'READINESS_NOT_MET',
      description: 'Apply All readiness not met. User confirmation required.',
    },
    {
      id: 'enforce-apply-all-insufficient',
      context: 'APPLY_ALL',
      readinessStatus: 'INSUFFICIENT_DATA',
      action: 'CONFIRM',
      reasonCode: 'INSUFFICIENT_SAMPLE',
      description: 'Insufficient Apply All history. User confirmation required.',
    },
  ],
};

function classifyEnforcementError(error: unknown): string {
  if (error instanceof ValidationError) return 'POLICY_VALIDATION_ERROR';
  if (error instanceof AppError) return 'POLICY_PROVIDER_ERROR';
  return 'POLICY_INTERNAL_ERROR';
}

async function evaluatePolicy(
  companyId: string,
  matchResult: MatchResult,
  confirmed?: boolean,
): Promise<PolicyEvaluation> {
  const policyWindow = buildObservationWindow(new Date(), APPLY_ALL_OBSERVATION_CONFIG.windowDays);
  const policyProvider = new ShadowMetricsReader(new PrismaAuditLogRepository(db));

  try {
    const metricsQuery: ShadowMetricsQuery = {
      ...APPLY_ALL_OBSERVATION_CONFIG.metricsQueryTemplate,
      companyId,
      from: policyWindow.from,
      to: policyWindow.to,
    };

    const decision = await evaluateOperationalPolicy(
      { context: 'APPLY_ALL', metricsQuery },
      APPLY_ALL_OBSERVATION_CONFIG.criteria,
      policyProvider,
      ENFORCEMENT_PROFILE,
    );

    return buildEnforcementResult(decision, matchResult, confirmed);
  } catch (error) {
    const errorCode = classifyEnforcementError(error);

    // S22(a) — a CONFIRM flow cannot be honoured when the policy that demanded
    // the confirmation can no longer be evaluated: fail CLOSED instead of
    // silently executing on an unverifiable policy. The unconfirmed path keeps
    // its documented fail-open behaviour (S7-11): a policy outage must not stop
    // a first-time apply whose decision no user has consented to yet.
    if (confirmed) {
      return {
        enforcement: {
          status: 'BLOCKED',
          policyUnavailable: { errorCode },
          block: {
            reasonCode: 'POLICY_UNAVAILABLE',
            summary:
              'Operational policy could not be evaluated; the confirmed apply is refused until the policy is available again.',
          },
        },
        reviewRequired: false,
      };
    }

    return {
      enforcement: {
        status: 'EXECUTED',
        policyUnavailable: { errorCode },
      },
      reviewRequired: false,
    };
  }
}

function buildEnforcementResult(
  decision: OperationalPolicyDecision,
  matchResult: MatchResult,
  confirmed?: boolean,
): PolicyEvaluation {
  switch (decision.action) {
    case 'ALLOW':
      return { enforcement: { status: 'EXECUTED' }, reviewRequired: false };

    case 'WARN':
      return {
        enforcement: {
          status: 'EXECUTED',
          policyWarning: {
            reasonCode: decision.reasons.reasonCode,
            transactionCount: matchResult.totalCount,
            profileId: decision.profileId,
            profileVersion: decision.profileVersion,
          },
        },
        reviewRequired: false,
      };

    case 'CONFIRM':
      // S22(b) — the policy demands a human decision. Once the user consents the
      // classification runs, but the generated journal entries must stay
      // reviewable instead of being silently posted.
      if (confirmed) return { enforcement: { status: 'EXECUTED' }, reviewRequired: true };
      return {
        enforcement: {
          status: 'CONFIRMATION_REQUIRED',
          decision: {
            reasonCode: decision.reasons.reasonCode,
            summary: decision.reasons.summary,
            profileId: decision.profileId,
            profileVersion: decision.profileVersion,
            readinessStatus: decision.readiness.status,
          },
          context: {
            transactionCount: matchResult.totalCount,
            matchedRuleCount: matchResult.matchedRules.length,
          },
        },
        reviewRequired: false,
      };

    case 'BLOCK':
      return {
        enforcement: {
          status: 'BLOCKED',
          block: {
            reasonCode: decision.reasons.reasonCode,
            summary: decision.reasons.summary,
            profileId: decision.profileId,
            profileVersion: decision.profileVersion,
          },
        },
        reviewRequired: false,
      };
  }
}

// ─────────────────────────────────────────────────────────────────────

async function persistOperationalPolicyObservationBestEffort(
  params: {
    companyId: string;
    entityId: string;
    decision: OperationalPolicyDecision;
    metricsWindow: { from: Date; to: Date };
  },
): Promise<void> {
  try {
    await createAuditLogWithRetry({
        companyId: params.companyId,
        action: 'OPERATIONAL_POLICY_OBSERVATION',
        entity: 'ApplyAllBatch',
        entityId: params.entityId,
        details: JSON.stringify({
          policySchemaVersion: 1,
          context: params.decision.context,
          profileId: params.decision.profileId,
          profileVersion: params.decision.profileVersion,
          action: params.decision.action,
          reasonCode: params.decision.reasons.reasonCode,
          readinessStatus: params.decision.readiness.status,
          metricsWindow: {
            from: params.metricsWindow.from.toISOString(),
            to: params.metricsWindow.to.toISOString(),
            source: 'APPLY_ALL',
            trustPolicy: 'INCLUDE_LEGACY_IMPORT',
          },
        }),
      });
  } catch {
    // best-effort — I9: failure does not degrade AVAILABLE
  }
}

export interface ApplyAllUseCaseOptions {
  confirmed?: boolean;
  /** Public route always requires exact review; this flag preserves the existing internal policy contract. */
  requirePostingReview?: boolean;
  reviewSnapshot?: string;
  selectedRuleIds?: string[];
  bankAccountId?: string;
  selectedMovementIds?: string[];
  origin?: 'batch'|'auto-reconciliation';
  mode?: 'batch' | 'single';
  transactionId?: string;
  forcedRuleId?: string;
  userId?: string;
}

/**
 * @internal Helper for executeSingleUseCase. Do not use outside this module.
 */
function buildMiniMatchResult(
  singleTx: { id: string; amount: number; description: string },
  rule: { id: string; name: string; priority: number | null },
  confidenceLabel: 'high' | 'medium' | 'low',
): MatchResult {
  const distribution = { high: 0, medium: 0, low: 0 };
  distribution[confidenceLabel] = 1;

  return {
    matchedRules: [{
      rule: { id: rule.id, name: rule.name, priority: rule.priority },
      txIds: [singleTx.id],
      confidenceDistribution: distribution,
    }],
    transactions: [singleTx],
    totalAmount: singleTx.amount,
    totalCount: 1,
    remaining: 0,
  };
}

// ── Single-mode validators ──────────────────────────────────────────

async function getTransactionOrThrow(
  companyId: string,
  transactionId: string,
) {
  const bankTx = await db.bankTransaction.findUnique({
    where: { id: transactionId },
    include: {
      statement: { select: { companyId: true, bankAccountId: true } },
    },
  });

  if (!bankTx || bankTx.statement.companyId !== companyId) {
    throw new ValidationError('TRANSACTION_NOT_FOUND', 'Transacción no encontrada o no pertenece a la empresa');
  }

  return bankTx;
}

async function getActiveRuleOrThrow(
  companyId: string,
  ruleId: string,
) {
  const rule = await db.bankRule.findUnique({ where: { id: ruleId } });

  if (!rule || rule.companyId !== companyId) {
    throw new ValidationError('RULE_NOT_FOUND', 'Regla no encontrada o no pertenece a la empresa');
  }

  if (!rule.isActive) {
    throw new ValidationError('RULE_INACTIVE', 'La regla seleccionada no está activa');
  }

  return rule;
}

function verifyNotAlreadyApplied(bankTx: { journalEntryId: string | null }): void {
  if (bankTx.journalEntryId) {
    throw new ValidationError('TRANSACTION_ALREADY_MATCHED', 'La transacción ya tiene un asiento contable');
  }
}

async function verifyPeriodNotLocked(companyId: string, txDate: Date): Promise<void> {
  const fiscalPeriod = await db.fiscalPeriod.findFirst({
    where: {
      companyId,
      startDate: { lte: txDate },
      endDate: { gte: txDate },
    },
  });

  if (fiscalPeriod?.isLocked) {
    throw new ValidationError('PERIOD_LOCKED', 'El período contable está bloqueado');
  }
}

// ── Single-mode resolution ─────────────────────────────────────────

async function resolveCandidateForSingleTx(
  companyId: string,
  bankTx: {
    id: string;
    date: Date;
    description: string;
    amount: number;
    statement: { bankAccountId: string };
  },
  forcedRule: { id: string; name: string; priority: number | null },
): Promise<{ matchResult: MatchResult }> {
  const activeRules = await db.bankRule.findMany({
    where: { companyId, isActive: true },
    orderBy: { priority: 'asc' },
  });

  if (activeRules.length === 0) {
    throw new ValidationError('NO_RULES', 'No hay reglas activas disponibles');
  }

  const engineRules: RulePrecedenceRule[] = activeRules.map(toRulePrecedenceRule);
  const txData: RulePrecedenceTransaction = {
    id: bankTx.id,
    date: bankTx.date,
    description: bankTx.description,
    amount: Number(bankTx.amount),
    bankAccountId: bankTx.statement.bankAccountId,
  };

  const match = evaluateBankRuleDecision({ ...txData, companyId }, engineRules, await loadEntityFirstContext(companyId));

  if(match.reason==='RULE_DEFINITION_REVIEW')throw new AppError(409,'La regla requiere revisión antes de continuar.','RULE_DEFINITION_REVIEW_REQUIRED',{ruleIds:match.definitionReviewRuleIds});
  const isCandidate = match.candidates.some((c) => c.ruleId === forcedRule.id);
  if (!isCandidate) {
    throw new ValidationError(
      'RULE_NOT_CANDIDATE',
      'La regla seleccionada no es un candidato válido para esta transacción',
    );
  }

  const winner = match.candidates.find((c) => c.ruleId === forcedRule.id)!;

  const matchResult = buildMiniMatchResult(
    { id: bankTx.id, amount: Number(bankTx.amount), description: bankTx.description },
    { id: forcedRule.id, name: forcedRule.name, priority: forcedRule.priority },
    winner.confidenceLabel,
  );

  return { matchResult };
}

// ── Single-mode apply + audit ──────────────────────────────────────

async function applySingleTransaction(
  companyId: string,
  matchResult: MatchResult,
  forcedRuleId: string,
  transactionId: string,
  userId: string,
  reviewSnapshot?: string,
): Promise<ApplyResult> {
  return runRuleWriteTransaction(async (tx) => {
    if(reviewSnapshot){await lockPostingRules(tx as unknown as Prisma.TransactionClient,companyId,matchResult.matchedRules.map(r=>r.rule.id));const review=await buildPostingReview(companyId,userId,matchResult,tx as unknown as typeof db);if(postingReviewDecision(review,true,reviewSnapshot)!=='EXECUTED')throw new AppError(409,'The reviewed movements or accounts changed; review again.','STALE_POSTING_REVIEW');}
    const applyResult = await executeApplyAll(companyId, tx, matchResult, {
      userId,
      origin: 'single',
      ruleId: forcedRuleId,
    });

    if (applyResult.appliedCount > 0) {
      await createAuditLogWithRetry({
        companyId,
        userId,
        action: 'RULE_AMBIGUITY_RESOLUTION',
        entity: 'ApplyAllBatch',
        entityId: applyResult.applyRecordId,
        details: JSON.stringify({
          resolutionSource: 'USER',
          engineResult: 'AMBIGUOUS',
          selectedRuleId: forcedRuleId,
          transactionId,
          resolvedAt: new Date().toISOString(),
        }),
      }, tx as unknown as Prisma.TransactionClient, 1);
    }
    return applyResult;
  },{isolationLevel:'Serializable'});
}

// ── Single-mode orchestrator ───────────────────────────────────────

async function preventiveGate(companyId:string,match:MatchResult,options:Pick<ApplyAllUseCaseOptions,'confirmed'|'userId'|'requirePostingReview'|'reviewSnapshot'>):Promise<ApplyAllUseCaseResult|null>{
  if(!options.requirePostingReview||!match.matchedRules.length)return null;
  const review=await buildPostingReview(companyId,options.userId??'system',match);
  const decision=postingReviewDecision(review,options.confirmed,options.reviewSnapshot);
  if(decision==='EXECUTED')return null;
  const enforcement:EnforcementResult=decision==='BLOCKED'
    ?{status:'BLOCKED',block:{reasonCode:'RULE_REVIEW_BLOCKED',summary:'Review the banking rule and assigned account before posting.'}}
    :{status:'CONFIRMATION_REQUIRED',decision:{reasonCode:'RULE_POSTING_REVIEW_REQUIRED',summary:'Review the exact movements and accounts before posting.',profileId:'rule-posting-review',profileVersion:'1',readinessStatus:'READY'},context:{transactionCount:match.totalCount,matchedRuleCount:match.matchedRules.length}};
  return {matchResult:match,applyResult:{appliedCount:0,journalEntryCount:0},enforcement,postingReview:review};
}

async function executeSingleUseCase(
  companyId: string,
  options: Required<Pick<ApplyAllUseCaseOptions, 'transactionId' | 'forcedRuleId' | 'userId'>> & Pick<ApplyAllUseCaseOptions,'confirmed'|'requirePostingReview'|'reviewSnapshot'>,
): Promise<ApplyAllUseCaseResult> {
  const { transactionId, forcedRuleId, confirmed, userId } = options;

  const bankTx = await getTransactionOrThrow(companyId, transactionId);
  const forcedRule = await getActiveRuleOrThrow(companyId, forcedRuleId);

  verifyNotAlreadyApplied(bankTx);

  const { matchResult } = await resolveCandidateForSingleTx(companyId, bankTx, forcedRule);
  const gate=await preventiveGate(companyId,matchResult,options);if(gate)return gate;
  await verifyPeriodNotLocked(companyId, bankTx.date);

  const { enforcement: enforcementResult } = await evaluatePolicy(companyId, matchResult, confirmed);

  if (enforcementResult.status === 'CONFIRMATION_REQUIRED' || enforcementResult.status === 'BLOCKED') {
    return {
      matchResult,
      applyResult: { appliedCount: 0, journalEntryCount: 0 },
      enforcement: enforcementResult,
    };
  }

  // Single mode is an explicit per-transaction human choice (the operator
  // selected this one transaction AND this one rule), so it keeps posting
  // directly. S22(b) review applies to the batch flow, where no human picked
  // the individual entries.
  const applyResult = await applySingleTransaction(companyId, matchResult, forcedRuleId, transactionId, userId ?? 'system',options.requirePostingReview?options.reviewSnapshot:undefined);

  return { matchResult, applyResult, enforcement: enforcementResult };
}

export async function executeApplyAllUseCase(
  companyId: string,
  options?: ApplyAllUseCaseOptions,
): Promise<ApplyAllUseCaseResult> {
  if (options?.mode === 'single') {
    if (!options.transactionId || !options.forcedRuleId) {
      throw new ValidationError('INVALID_PARAMS', 'transactionId y forcedRuleId son requeridos en modo single');
    }
    return executeSingleUseCase(companyId, {
      transactionId: options.transactionId,
      forcedRuleId: options.forcedRuleId,
      confirmed: options.confirmed,
      requirePostingReview: options.requirePostingReview,
      reviewSnapshot: options.reviewSnapshot,
      userId: options.userId ?? 'system',
    });
  }
  const result = await matchTransactionsWithShadow(companyId, { limit: 200, selectedRuleIds:options?.selectedRuleIds,bankAccountId:options?.bankAccountId,selectedMovementIds:options?.selectedMovementIds });
  const { matchResult } = result;

  if (matchResult.matchedRules.length === 0 || matchResult.totalCount === 0) {
    return {
      matchResult,
      applyResult: { appliedCount: 0, journalEntryCount: 0 },
    };
  }

  // ── S7-11: Enforcement evaluation ──────────────────────
  const gate=await preventiveGate(companyId,matchResult,options??{});if(gate)return gate;
  const { enforcement: enforcementResult, reviewRequired } = await evaluatePolicy(
    companyId,
    matchResult,
    options?.confirmed,
  );

  // ── S7-11: Decision gate ───────────────────────────────
  if (enforcementResult.status === 'CONFIRMATION_REQUIRED' || enforcementResult.status === 'BLOCKED') {
    return {
      matchResult,
      applyResult: { appliedCount: 0, journalEntryCount: 0 },
      enforcement: enforcementResult,
    };
  }

  // ── Transaction ────────────────────────────────────────
  const applyResult = await runRuleWriteTransaction(async (tx) => {
    if(options?.requirePostingReview){await lockPostingRules(tx as unknown as Prisma.TransactionClient,companyId,matchResult.matchedRules.map(r=>r.rule.id));const review=await buildPostingReview(companyId,options.userId??'system',matchResult,tx as unknown as typeof db);if(postingReviewDecision(review,true,options.reviewSnapshot)!=='EXECUTED')throw new AppError(409,'The reviewed movements or accounts changed; review again.','STALE_POSTING_REVIEW');}
    return executeApplyAll(companyId, tx, matchResult, {
      userId: options?.userId ?? 'system',
      origin: options?.origin??'batch',
      requiresReview: reviewRequired,
    });
  },{isolationLevel:'Serializable'});

  // ── Shadow persist ─────────────────────────────────────
  if (result.kind === 'with-shadow') {
    await persistShadowSummaryBestEffort({
      companyId,
      entity: 'ApplyAllBatch',
      entityId: result.shadow.batchId,
      summary: result.shadow.summary,
    });
  }

  // ── S7-08: Observational policy block ─────────────
  const policyWindow = buildObservationWindow(new Date(), APPLY_ALL_OBSERVATION_CONFIG.windowDays);
  const policyProvider = new ShadowMetricsReader(new PrismaAuditLogRepository(db));
  let policyObservation: PolicyObservationResponse | undefined;

  if (isOperationalPolicyObservationEnabled() && result.kind === 'with-shadow') {
    try {
      policyObservation = await observePolicy({
        companyId,
        context: 'APPLY_ALL',
        provider: policyProvider,
        metricsWindow: policyWindow,
      });

      if (policyObservation.status === 'AVAILABLE') {
        await persistOperationalPolicyObservationBestEffort({
          companyId,
          entityId: result.shadow.batchId,
          decision: policyObservation.decision,
          metricsWindow: policyWindow,
        });
      }
    } catch (error) {
      policyObservation = {
        status: 'UNAVAILABLE',
        errorCode: classifyObservationError(error),
      };
    }
  }
  // ────────────────────────────────────────────────────────

  return { matchResult, applyResult, policyObservation, enforcement: enforcementResult };
}
