import { deriveMovementDirection, resolveEffectiveRuleGlAccountId, validateActiveRuleAccountingIntegrity } from './active-rule-integrity';
import { lockPostingRules } from './bank-rule-posting-lock';
import { persistRuleApplicationSnapshot } from './rule-application-evidence';
if (typeof process === 'undefined' || !process.versions?.node) {
  throw new Error('Requires Node.js runtime (not Edge)');
}

import crypto from 'crypto';
import { db } from '@/lib/db';
import { recordFinalDecisionTrace } from '@/lib/final-decision-trace';
import { AppError } from '@/lib/api-error';
import type { BankTransaction, Prisma } from '@prisma/client';
import { fromCents, sumCents, toCents } from '@/lib/money';
import { assertActiveFiscalPeriod } from '@/lib/fiscal-period-guard';
import {
  loadEntityFirstContext,
  loadRolePriorities,
} from '@/lib/services/rule-matching-engine';
import { evaluateBankRuleDecision } from '@/lib/services/bank-rule-decision';
import {
  resolveApplyAllRule,
  type LegacyRuleContext,
} from '@/lib/services/rule-precedence-apply-all-resolver';
import type { RuleRecord } from '@/lib/services/rule-precedence-import-resolver';
import { JournalEntryService } from '@/lib/services/journal-entry.service';
import {
  eligibleForClassificationWhere,
  loadPendingHumanDecisionRefs,
  lockBankTransactionsForDecision,
  withoutPendingHumanDecision,
} from '@/lib/services/transaction-invariants';
import { orderStableBatch } from '@/lib/services/apply-all-batch';
import { requiresMovementBreakdown } from '@/lib/services/movement-breakdown-policy';
import {
  isRulePrecedenceShadowEnabled,
  toRulePrecedenceRule,
  runShadowComparison,
  createEmptyApplyAllShadowSummary,
  accumulateApplyAllShadowSummary,
  classifyDivergenceReason,
  toPersistencePayload,
  type ShadowExecutionSummary,
  type ShadowPersistencePayload,
  type ComparisonEvidence,
  type DivergenceClassification,
} from '@/lib/services/rule-precedence-shadow';
import { type RulePrecedenceRule, type RulePrecedenceTransaction } from '@/lib/services/rule-precedence-engine';
import { getEngineMode, isRuleEngineAdapterEnabled, isRuleEngineV2Enabled } from '@/lib/rule-engine/flag';

function toRuleRecord(rule: {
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
}): RuleRecord {
  return {
    id: rule.id,
    name: rule.name,
    companyId: rule.companyId,
    priority: rule.priority,
    conditions: rule.conditions,
    conditionType: rule.conditionType,
    conditionValue: rule.conditionValue,
    transactionDirection: rule.transactionDirection,
    glAccountId: rule.glAccountId,
    debitGlAccountId: rule.debitGlAccountId,
    creditGlAccountId: rule.creditGlAccountId,
    isActive: rule.isActive,
  };
}

// ─── Constants ──────────────────────────────────────────────
export const MAX_PER_BATCH = 200;

// ─── Pending human-decision guard (E2E Decision-Learning Loop §2) ──────
//
// A BankTransaction governed by an ACTIVE human decision must never be
// classified by Apply-All. The governing decision is a PendingApproval row
// with action='ai_classification_proposal' and status='pending'; it
// references the transaction through payload.transactionId, whose real
// value is BankTransaction.importHash (documented in
// ai-proposal-approval.service: "payload.transactionId interpreted as
// BankTransaction.importHash"). Resolved approvals (accepted/corrected/
// rejected/...) never exclude — only the still-pending decision does.

// PendingApproval protection migrated to SSOT in transaction-invariants.ts
// (covers both ai_classification_proposal and import_authority_conflict).

// ─── Types ──────────────────────────────────────────────────

export interface AmbiguousTxEntry {
  transactionId: string;
  candidates: Array<{
    ruleId: string;
    ruleName: string;
    confidenceLabel: 'high' | 'medium' | 'low';
    matchQuality: number;
    specificityScore: number;
    evaluatedConditions: { type: string; detail: string }[];
  }>;
}

export interface ApplyAllConflict {
  transaction: {
    id: string;
    date: Date;
    description: string;
    amount: number;
  };
  rules: Array<{ id: string; name: string }>;
  reason?:'rule_definition_review';
}

export interface MatchResult {
  matchedRules: Array<{
    rule: { id: string; name: string; priority: number | null };
    txIds: string[];
    confidenceDistribution: { high: number; medium: number; low: number };
  }>;
  transactions: Array<{ id: string; amount: number; description: string }>;
  totalAmount: number;
  totalCount: number;
  remaining: number;
  ambiguousTransactions?: AmbiguousTxEntry[];
  conflicts?: ApplyAllConflict[];
}

export interface ApplyResult {
  appliedCount: number;
  journalEntryCount: number;
  /** Entries created as DRAFT because the apply policy required review (S22(b)). */
  draftEntryCount?: number;
  /** Durable apply record id created inside the same transaction, when an apply context was provided. */
  applyRecordId?: string;
  acquiredIds?: string[];
  classifyOnlyCount?: number;
}

export interface ApplyExecutionContext {
  userId: string;
  origin: 'batch' | 'single' | 'single-rule' | 'auto-reconciliation' | 'import';
  ruleId?: string | null;
  idempotencyKey?: string;
  /**
   * S22(b) — the operational policy required confirmation for this apply. The
   * classification still runs (the user consented), but the generated journal
   * entries are written as DRAFT instead of being silently posted.
   */
  requiresReview?: boolean;
  /** Import defers its final trace until the statement transaction's audit tail. */
  deferFinalTrace?: boolean;
  expectedAccounts?: ReadonlyMap<string,string>;
}

/**
 * What the shared matching pass does when more than one active rule matches a
 * movement.
 *
 * - `'report'` (default): the write path never picks a winner. The movement is
 *   excluded from `matchedRules` and named in `MatchResult.conflicts`.
 * - `'legacy-winner'`: the legacy engine decides and its single winner is
 *   reported. This is the read-only simulator's documented contract (BR-01).
 */
export type ConflictPolicy = 'report' | 'legacy-winner';

export interface MatchOptions {
  limit?: number;
  selectedRuleIds?: readonly string[];
  bankAccountId?: string;
  selectedMovementIds?: readonly string[];
  /**
   * Stated explicitly by the diagnostic that needs the legacy answer
   * (`simulateApply` asks for `'legacy-winner'`); omitting it keeps the safe
   * write-path behaviour of never guessing between two active rules.
   */
  conflictPolicy?: ConflictPolicy;
}

// Internal — not exported
type MatchingMode =
  | { shadow: 'disabled' }
  | { shadow: 'collect' };

export interface ShadowCollectionResult {
  summary: ShadowPersistencePayload;
  batchId: string;
}

export type MatchTransactionsWithShadowResult =
  | {
      kind: 'without-shadow';
      matchResult: MatchResult;
    }
  | {
      kind: 'with-shadow';
      matchResult: MatchResult;
      shadow: ShadowCollectionResult;
    };

export type RuleMatchReader = Pick<typeof db,
  'company' | 'bankRule' | 'bankStatement' | 'bankTransaction' | 'pendingApproval' | 'entityContext'>;

export interface ReviewedRuleSnapshot {
  rules: RuleRecord[];
  rows: Array<Omit<BankTransaction, 'amount'> & { amount: number }>;
  statements: Array<{ id: string; bankAccountId: string }>;
  maxApplyTransactions: number;
  knownSocioPatterns: string[];
  entityFirstMode: boolean;
  rolePriorities: Record<string, number>;
  entityContexts: Array<{ pattern: string; role: string }>;
  /**
   * Reviewed mode only: the rows this SAME resolution attributed to another
   * active rule, in MatchResult.matchedRules shape. `matchResult.matchedRules`
   * keeps listing the candidate alone (activation/apply rely on that), so these
   * winners are exposed here instead of being recomputed by a second pass.
   */
  otherWinners: MatchResult['matchedRules'];
  flags: { adapter: boolean; v2: boolean; mode: string };
}

/** Per-rule accumulation shape shared by the candidate winners and the other winners. */
interface WinnerBucket {
  ruleId: string;
  ruleName: string;
  txIds: string[];
  confidenceDistribution: { high: number; medium: number; low: number };
}

function recordWinner(
  target: Map<string, WinnerBucket>,
  rule: { id: string; name: string },
  txId: string,
  confidenceLabel: 'high' | 'medium' | 'low' | undefined,
): void {
  const existing = target.get(rule.id);
  if (existing) {
    existing.txIds.push(txId);
    if (confidenceLabel) {
      existing.confidenceDistribution[confidenceLabel]++;
    }
    return;
  }
  target.set(rule.id, {
    ruleId: rule.id,
    ruleName: rule.name,
    txIds: [txId],
    confidenceDistribution: {
      high: confidenceLabel === 'high' ? 1 : 0,
      medium: confidenceLabel === 'medium' ? 1 : 0,
      low: confidenceLabel === 'low' ? 1 : 0,
    },
  });
}

interface ExecuteMatchingResult {
  matchResult: MatchResult;
  shadowSummary?: ShadowExecutionSummary;
  reviewedSnapshot?: ReviewedRuleSnapshot;
}

export interface ActiveRuleMovement {
  id: string;
  date: Date;
  description: string;
  amount: number;
  bankAccountId?: string;
}

/**
 * All active candidates use the same condition contract, regardless of the
 * previous engine switches. The fourth argument is kept for caller compatibility.
 */
export async function matchingActiveRules(
  movement: ActiveRuleMovement,
  rules: RuleRecord[],
  entityFirst: { knownSocioPatterns: string[]; entityFirstMode: boolean },
  _adapterEnabled: boolean,
): Promise<RuleRecord[]> {
  const result = evaluateBankRuleDecision(movement, rules, entityFirst);
  const ids = new Set(result.candidates.map(candidate => candidate.ruleId));
  return rules.filter(rule => ids.has(rule.id));
}

async function executeMatching(
  companyId: string,
  mode: MatchingMode,
  conflictPolicy: ConflictPolicy,
  options?: MatchOptions,
  reviewed?: {
    reader: RuleMatchReader;
    candidate: RuleRecord;
    /** Fase 3c — optional [gte, lt) range the reviewed resolution is scoped to. */
    periodRange?: { gte: Date; lt: Date };
    forecastOnly?: boolean;
  },
): Promise<ExecuteMatchingResult> {
  const reader = reviewed?.reader ?? db;
  const efCtx = reviewed ? await loadEntityFirstContext(companyId, reader) : await loadEntityFirstContext(companyId);

  const activeRules = await reader.bankRule.findMany({
    where: { companyId, isActive: true },
    orderBy: { priority: 'asc' },
  });
  const rules = reviewed ? [
    ...activeRules.filter(rule => rule.id !== reviewed.candidate.id).map(toRuleRecord),
    { ...reviewed.candidate, isActive: true },
  ].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id)) : activeRules;

  if (rules.length === 0) {
    return {
      matchResult: {
        matchedRules: [],
        transactions: [],
        totalAmount: 0,
        totalCount: 0,
        remaining: 0,
      },
    };
  }

  const company = await reader.company.findUnique({
    where: { id: companyId },
    select: { maxApplyTransactions: true },
  });

  const effectiveCap = company?.maxApplyTransactions !== null && company?.maxApplyTransactions !== undefined
    ? Math.min(company.maxApplyTransactions, MAX_PER_BATCH)
    : MAX_PER_BATCH;

  const companyStatements = await reader.bankStatement.findMany({
    where: { companyId, ...(options?.bankAccountId?{bankAccountId:options.bankAccountId}:{}) },
    select: { id: true, bankAccountId: true },
  });
  const statementIds = companyStatements.map((s) => s.id);
  const bankAccountByStatement = new Map(
    companyStatements.map((s) => [s.id, s.bankAccountId]),
  );

  // MATCH-TIME GUARD: rows governed by a still-pending human decision are
  // never proposed as candidates.
  const pendingHumanDecisionRefs =
    await loadPendingHumanDecisionRefs(reader, companyId);

  const reviewStatus: Prisma.BankTransactionWhereInput = { status: { in: ['unreviewed', 'posted'] } };
  const loadedRows = await reader.bankTransaction.findMany({
    where: {
      AND: [
        eligibleForClassificationWhere({
          statementId: { in: statementIds },
          ...(options?.selectedMovementIds?{id:{in:[...options.selectedMovementIds]}}:{}),
        }),
        withoutPendingHumanDecision(pendingHumanDecisionRefs),
        ...(reviewed ? [reviewStatus] : []),
        // Fase 3c — optional reviewed-period scope: ONE conditional spread so
        // rows outside the confirmed period never match. Inert when absent:
        // no date clause reaches the query and the pass is byte-identical.
        ...(reviewed?.periodRange
          ? [{ date: { gte: reviewed.periodRange.gte, lt: reviewed.periodRange.lt } }]
          : []),
      ],
    },
  });
  const unmatchedRows = reviewed
    ? loadedRows.filter(row => row.status === 'unreviewed' || row.status === 'posted') : loadedRows;

  if (!Number.isInteger(effectiveCap) || effectiveCap < 1) {
    throw new Error('orderStableBatch: cap must be a positive integer');
  }

  // Scan in stable order, but cap applications rather than the unmatched
  // prefix: rows with no winner must not permanently hide later matches.
  const { batch: unmatchedTransactions } = orderStableBatch(
    unmatchedRows, Math.max(1, unmatchedRows.length),
  );
  let remaining = 0;
  let matchedCount = 0;
  let evaluatedCount = 0;

  const winnerMap = new Map<string, WinnerBucket>();
  // Reviewed mode only: rows this resolution gives to ANOTHER active rule. They
  // never enter `matchedRules` (review mode reports the candidate alone) and
  // never consume the candidate cap, but they are kept from this single pass so
  // callers can attribute them without a second engine run.
  const otherWinnerMap: Map<string, WinnerBucket> | null = reviewed ? new Map() : null;
  const ambiguousTxs: AmbiguousTxEntry[] = [];
  const conflictTxs: ApplyAllConflict[] = [];
  const rolePriorities = await loadRolePriorities();
  const entityContexts = await reader.entityContext.findMany({
    where: { companyId },
    select: { pattern: true, role: true },
  });
  const legacyCtx: LegacyRuleContext = {
    knownSocioPatterns: efCtx.knownSocioPatterns,
    entityFirstMode: efCtx.entityFirstMode,
    rolePriorities,
    entityContexts,
  };
  const ruleRecords = rules.map(toRuleRecord);

  const shadowEnabled = mode.shadow === 'collect'
    && isRulePrecedenceShadowEnabled()
    && !isRuleEngineAdapterEnabled();
  let shadowRules: RulePrecedenceRule[] | undefined;
  let shadowSummary: ShadowExecutionSummary | undefined;

  if (shadowEnabled) {
    shadowRules = rules.map(toRulePrecedenceRule);
    shadowSummary = createEmptyApplyAllShadowSummary();
  }

  for (const tx of unmatchedTransactions) {
    if (matchedCount >= effectiveCap) {
      remaining = unmatchedTransactions.length - evaluatedCount;
      break;
    }
    evaluatedCount += 1;
    if(!bankAccountByStatement.has(tx.statementId))continue;
    // Matching is descriptive; the posting review separately blocks unresolved breakdowns.
    const movement = {
      id: tx.id,
      date: tx.date,
      description: tx.description,
      amount: Number(tx.amount),
      bankAccountId: bankAccountByStatement.get(tx.statementId),
    };

    // Product decision: when more than one active rule matches a movement,
    // the write path never picks a winner. The movement is excluded from
    // application and reported as a conflict for the operator to resolve.
    // Callers that need the legacy answer instead (the read-only simulator,
    // BR-01) pass conflictPolicy 'legacy-winner'. Reviewed-candidate matching
    // keeps its own attribution semantics.
    const decision=evaluateBankRuleDecision({...movement,companyId},ruleRecords,efCtx);
    if(decision.reason==='RULE_DEFINITION_REVIEW'){
      conflictTxs.push({transaction:{id:tx.id,date:tx.date,description:tx.description,amount:movement.amount},
        rules:ruleRecords.filter(r=>decision.definitionReviewRuleIds.includes(r.id)).map(r=>({id:r.id,name:r.name})),reason:'rule_definition_review'});
      continue;
    }
    if (!reviewed && conflictPolicy === 'report') {
      const matchingRules=ruleRecords.filter(r=>decision.candidates.some(c=>c.ruleId===r.id));
      if (matchingRules.length > 1) {
        conflictTxs.push({
          transaction: {
            id: tx.id,
            date: tx.date,
            description: tx.description,
            amount: movement.amount,
          },
          rules: matchingRules.map((rule) => ({ id: rule.id, name: rule.name })),
        });
        continue;
      }
    }

    const resolution = await resolveApplyAllRule(
      movement,
      ruleRecords,
      companyId,
      legacyCtx,
      reviewed?.forecastOnly ? reviewed.candidate.id : undefined,
    );

    if (shadowEnabled && shadowRules && shadowSummary) {
      const txData: RulePrecedenceTransaction = {
        id: tx.id,
        date: tx.date,
        description: tx.description,
        amount: Number(tx.amount),
        bankAccountId: bankAccountByStatement.get(tx.statementId),
      };

      const shadowResult = runShadowComparison(txData, shadowRules, resolution.matchedRuleId, {
        companyId,
        transactionId: tx.id,
      });

      let classification: DivergenceClassification | undefined;

      if (shadowResult.ok) {
        const evidence: ComparisonEvidence = {
          productiveWinnerId: shadowResult.comparison.productiveWinnerId,
          canonicalWinnerId: shadowResult.comparison.canonicalWinnerId,
          canonicalReason: shadowResult.comparison.canonicalReason,
        };

        classification = classifyDivergenceReason(evidence);
      }

      shadowSummary = accumulateApplyAllShadowSummary(shadowSummary, shadowResult, classification);
    }

    if (!resolution.resolvedRule) {
      if (resolution.ambiguousCandidates && resolution.ambiguousCandidates.length > 0) {
        ambiguousTxs.push({
          transactionId: tx.id,
          candidates: resolution.ambiguousCandidates,
        });
      }
      continue;
    }

    if (reviewed && resolution.resolvedRule.id !== reviewed.candidate.id) {
      if (otherWinnerMap) {
        recordWinner(otherWinnerMap, resolution.resolvedRule, tx.id, resolution.confidenceLabel);
      }
      continue;
    }
    if (options?.selectedRuleIds && !options.selectedRuleIds.includes(resolution.resolvedRule.id)) continue;
    matchedCount += 1;
    recordWinner(winnerMap, resolution.resolvedRule, tx.id, resolution.confidenceLabel);
  }

  const toMatchedRuleEntries = (buckets: Map<string, WinnerBucket>): MatchResult['matchedRules'] =>
    Array.from(buckets.entries()).map(([ruleId, entry]) => {
      const rule = rules.find((r) => r.id === ruleId);
      return {
        rule: { id: ruleId, name: entry.ruleName, priority: rule?.priority ?? null },
        txIds: entry.txIds,
        confidenceDistribution: entry.confidenceDistribution,
      };
    });

  const matchResult: MatchResult = (() => {
    const matchedRules = toMatchedRuleEntries(winnerMap);

    const matchedTxIds = new Set(matchedRules.flatMap((r) => r.txIds));
    const matchedTransactions = unmatchedTransactions.filter((tx) => matchedTxIds.has(tx.id));

    // S3: batch totals accumulate in integer cents; the response keeps the same
    // number shape, now exact for every valid amount.
    const totalAmountCents = matchedTransactions.reduce(
      (total, tx) => sumCents(total, toCents(tx.amount)),
      0,
    );
    const totalCount = matchedTransactions.length;

    return {
      matchedRules,
      transactions: matchedTransactions.map((tx) => ({
        id: tx.id,
        amount: Number(tx.amount),
        description: tx.description,
      })),
      totalAmount: fromCents(totalAmountCents),
      totalCount,
      remaining,
      ambiguousTransactions: ambiguousTxs.length > 0 ? ambiguousTxs : undefined,
      conflicts: conflictTxs.length > 0 ? conflictTxs : undefined,
    };
  })();

  return {
    matchResult,
    shadowSummary: shadowEnabled ? shadowSummary : undefined,
    ...(reviewed ? { reviewedSnapshot: {
      rules: ruleRecords, rows: unmatchedRows, statements: companyStatements,
      maxApplyTransactions: effectiveCap, ...efCtx, rolePriorities, entityContexts,
      otherWinners: otherWinnerMap ? toMatchedRuleEntries(otherWinnerMap) : [],
      flags: { adapter: isRuleEngineAdapterEnabled(), v2: isRuleEngineV2Enabled(), mode: getEngineMode() },
    } } : {}),
  };
}

/** Optional reviewed-period scope for matchReviewedRuleCandidate (Fase 3c).
 * Absent → the reviewed pass is byte-identical to the unscoped one. */
export interface ReviewedPeriodOptions {
  /** [gte, lt) UTC range covering the confirmed calendar period. */
  periodRange?: { gte: Date; lt: Date };
  /** Non-persisted pattern forecast only: never authorizes an accounting action. */
  forecastOnly?: boolean;
}

/** Server-only seam: overlay one validated candidate; public options cannot enable it. */
export async function matchReviewedRuleCandidate(
  reader: RuleMatchReader,
  companyId: string,
  candidate: RuleRecord,
  options?: ReviewedPeriodOptions,
) {
  if (candidate.companyId !== companyId) throw new Error('Candidate company mismatch');
  const result = await executeMatching(
    companyId,
    { shadow: 'disabled' },
    'report',
    undefined,
    { reader, candidate, periodRange: options?.periodRange, forecastOnly: options?.forecastOnly },
  );
  if (!result.reviewedSnapshot) throw new Error('Reviewed matching snapshot unavailable');
  return { match: result.matchResult, snapshot: result.reviewedSnapshot };
}

// ─── matchTransactions — Read-only matching ────────────────

export async function matchTransactions(
  companyId: string,
  options?: MatchOptions,
): Promise<MatchResult> {
  const { matchResult } = await executeMatching(
    companyId,
    { shadow: 'disabled' },
    options?.conflictPolicy ?? 'report',
    options,
  );
  return matchResult;
}

// ─── matchTransactionsWithShadow — Matching + shadow collection ──

export async function matchTransactionsWithShadow(
  companyId: string,
  options?: MatchOptions,
): Promise<MatchTransactionsWithShadowResult> {
  const { matchResult, shadowSummary } = await executeMatching(
    companyId, { shadow: 'collect' }, options?.conflictPolicy ?? 'report', options,
  );

  if (!shadowSummary) {
    return { kind: 'without-shadow', matchResult };
  }

  return {
    kind: 'with-shadow',
    matchResult,
    shadow: {
      batchId: `apply-all-${crypto.randomUUID()}`,
      summary: toPersistencePayload(shadowSummary),
    },
  };
}

// ─── executeApplyAll — All mutations inside a transaction ──

/**
 * S22(b) — review-mode journal writer.
 *
 * `JournalEntryService.createFromBankTransaction` hardcodes a POSTED entry and
 * immediately seals it into the JH2 chain, so it cannot express a review
 * requirement. When the apply policy demands confirmation the generated entry
 * is written here as a DRAFT with the exact same lines, direction and
 * description as the canonical writer:
 *  - no chain append (the JH2 primitive rejects non-posted entries by design);
 *  - no balance recalculation (draft lines never count in any balance);
 *  - the BankTransaction IS linked, so the row leaves the classification
 *    candidate set and the draft cannot be classified twice.
 * Posting later goes through the existing audited
 * `POST /api/journal/[id] { action: 'post' }` transition, which appends to the
 * chain and recalculates the affected GL balances.
 */
async function createDraftEntryForReview(
  tx: any,
  params: {
    bankTxId: string;
    bankTxDate: Date;
    bankTxAmount: number;
    bankTxDescription: string;
    bankGlAccountId: string;
    counterpartyGlAccountId: string;
    companyId: string;
  },
): Promise<string | null> {
  const {
    bankTxId,
    bankTxDate,
    bankTxAmount,
    bankTxDescription,
    bankGlAccountId,
    counterpartyGlAccountId,
    companyId,
  } = params;

  await assertActiveFiscalPeriod(companyId, bankTxDate, tx);

  const amount = Math.abs(bankTxAmount);
  if (amount < 0.01) return null;

  const isDeposit = bankTxAmount > 0;
  const debitAccountId = isDeposit ? bankGlAccountId : counterpartyGlAccountId;
  const creditAccountId = isDeposit ? counterpartyGlAccountId : bankGlAccountId;
  const description = `Bank: ${bankTxDescription}`;

  const entry = await tx.journalEntry.create({
    data: {
      companyId,
      date: bankTxDate,
      description,
      status: 'draft',
      lines: {
        create: [
          { glAccountId: debitAccountId, description, debit: amount, credit: 0 },
          { glAccountId: creditAccountId, description, debit: 0, credit: amount },
        ],
      },
    },
  });

  await tx.bankTransaction.update({
    where: { id: bankTxId },
    data: { journalEntryId: entry.id },
  });

  return entry.id;
}

/**
 * Primary rule of an apply batch: the rule that classified the most
 * transactions, ties broken deterministically by ruleId so the persisted
 * provenance never depends on iteration order.
 */
function selectPrimaryRuleId(appliedByRule: Map<string, number>): string | null {
  let primary: string | null = null;
  let primaryCount = -1;
  for (const [ruleId, count] of appliedByRule) {
    if (count > primaryCount || (count === primaryCount && primary !== null && ruleId < primary)) {
      primary = ruleId;
      primaryCount = count;
    }
  }
  return primary;
}

/**
 * Write-path conflict guard shared by the single/reviewed apply door: the SAME
 * conflict notion Apply All reports (PR #173) — every ACTIVE rule that matches
 * the movement through the engine that owns the resolution. More than one is a
 * conflict: the movement is never applied. Read-only, runs on the caller's tx.
 */
export async function findConflictingMovement(
  reader: Pick<typeof db, 'company' | 'bankRule' | 'entityContext'>,
  companyId: string,
  movements: ActiveRuleMovement[],
): Promise<{ transactionId: string; rules: Array<{ id: string; name: string }> } | null> {
  if (movements.length === 0) return null;

  const efCtx = await loadEntityFirstContext(companyId, reader);
  const activeRules = await reader.bankRule.findMany({
    where: { companyId, isActive: true },
    orderBy: { priority: 'asc' },
  });
  // One matching rule can never be a conflict.
  if (activeRules.length === 0) return null;

  const ruleRecords = activeRules.map(toRuleRecord);
  for (const movement of movements) {
    const decision=evaluateBankRuleDecision({...movement,companyId},ruleRecords,efCtx);
    const ids=decision.reason==='RULE_DEFINITION_REVIEW'?decision.definitionReviewRuleIds:decision.candidates.map(c=>c.ruleId);
    const matching=ruleRecords.filter(r=>ids.includes(r.id));
    if (decision.reason==='RULE_DEFINITION_REVIEW'||matching.length > 1) {
      return {
        transactionId: movement.id,
        rules: matching.map((rule) => ({ id: rule.id, name: rule.name })),
      };
    }
  }
  return null;
}

/**
 * Posts the canonical accounting entry for every classified movement of a batch
 * — the ONE posting routine both apply doors use (Apply All and single/reviewed
 * apply). Runs on the caller's transaction, so the classification and its entry
 * commit or roll back together, and a movement that already carries a journal
 * entry is skipped, so re-applying can never post a second one.
 */
export async function postJournalEntriesForClassifiedMovements(
  tx: any,
  companyId: string,
  candidateTxIds: string[],
  options?: { requiresReview?: boolean; finalTraceUserId?: string },
): Promise<{
  journalEntryByTx: Map<string, string>;
  journalEntryCount: number;
  draftEntryCount: number;
}> {
  const journalEntryByTx = new Map<string, string>();
  if (candidateTxIds.length === 0) {
    return { journalEntryByTx, journalEntryCount: 0, draftEntryCount: 0 };
  }

  const matchedTxs = await tx.bankTransaction.findMany({
    where: { id: { in: candidateTxIds }, statement: { bankAccount: {companyId} }, glAccountId: { not: null }, journalEntryId: null },
    select: { id: true, date: true, amount: true, description: true, glAccountId: true, statementId: true, matchedRuleId: true },
  });

  const statementIds = [...new Set<string>(matchedTxs.map((t: any) => t.statementId))];
  const statements = await tx.bankStatement.findMany({
    where: { id: { in: statementIds } },
    select: { id: true, bankAccountId: true },
  });
  const bankAccountIds = [...new Set<string>(statements.map((s: any) => s.bankAccountId))];
  const bankAccounts = await tx.bankAccount.findMany({
    where: { id: { in: bankAccountIds }, companyId },
    select: { id: true, glAccountId: true },
  });

  const bankGlByStatement = new Map<string, string>();
  for (const st of statements) {
    const ba = bankAccounts.find((b: any) => b.id === st.bankAccountId);
    if (ba) bankGlByStatement.set(st.id, ba.glAccountId);
  }

  let journalEntryCount = 0;
  let draftEntryCount = 0;
  const affectedGlAccountIds = new Set<string>();
  const reviewRequired = options?.requiresReview === true;
  for (const bt of matchedTxs) {
    const bankGl = bankGlByStatement.get(bt.statementId);
    if (!bankGl || !bt.glAccountId) continue;

    const entryId = reviewRequired
      ? await createDraftEntryForReview(tx, {
          bankTxId: bt.id,
          bankTxDate: bt.date,
          bankTxAmount: Number(bt.amount),
          bankTxDescription: bt.description,
          bankGlAccountId: bankGl,
          counterpartyGlAccountId: bt.glAccountId,
          companyId,
        })
      : await JournalEntryService.createFromBankTransaction(tx, {
          bankTxId: bt.id,
          bankTxDate: bt.date,
          bankTxAmount: Number(bt.amount),
          bankTxDescription: bt.description,
          bankGlAccountId: bankGl,
          counterpartyGlAccountId: bt.glAccountId,
          companyId,
          skipRecalculate: true,
        });

    if (entryId) {
      journalEntryCount++;
      if (reviewRequired) draftEntryCount++;
      journalEntryByTx.set(bt.id, entryId);
      affectedGlAccountIds.add(bankGl);
      affectedGlAccountIds.add(bt.glAccountId);
    }
  }
  // Draft entries contribute nothing to any balance, so a review-mode batch
  // skips the recalculation entirely.
  if (!reviewRequired) {
    for (const glAccountId of affectedGlAccountIds) {
      await JournalEntryService.recalculateBalance(tx, glAccountId);
    }
  }

  // The import no longer asserts productive rule attribution before approval.
  // Preserve exactly one final GL decision trace here, after the verified write.
  // Journal/ledger operations must finish before entering the audit-chain lock.
  if(options?.finalTraceUserId){
    for(const bt of matchedTxs){
      if(bt.matchedRuleId&&journalEntryByTx.has(bt.id)){
        await recordFinalDecisionTrace({companyId,transactionId:bt.id,source:'RULE',userId:options.finalTraceUserId,matchedRuleId:bt.matchedRuleId},tx);
      }
    }
  }
  return { journalEntryByTx, journalEntryCount, draftEntryCount };
}

export async function executeApplyAll(
  companyId: string,
  tx: any,
  matchResult: MatchResult,
  ctx?: ApplyExecutionContext,
): Promise<ApplyResult> {
  const planned = matchResult.matchedRules.flatMap(({rule,txIds}) => txIds.map(id=>({id,ruleId:rule.id})));
  if(new Set(planned.map(p=>p.id)).size!==planned.length)throw new AppError(409,'Duplicate movement in reviewed application.','DUPLICATE_RULE_MOVEMENT');
  const excluded = new Set([...(matchResult.conflicts??[]).map(c=>c.transaction.id),...(matchResult.ambiguousTransactions??[]).map(c=>c.transactionId)]);
  const candidates = planned.filter(p=>!excluded.has(p.id));
  const allTxIds = candidates.map(p=>p.id);
  if(!allTxIds.length)return {appliedCount:0,journalEntryCount:0};
  // Rule definition/account restrictions and row ownership are revalidated
  // inside the same transaction as the actual financial writes.
  if(typeof tx.$queryRaw==='function')await lockPostingRules(tx,companyId,[...new Set(candidates.map(p=>p.ruleId))]);
  await lockBankTransactionsForDecision(tx,companyId,allTxIds);
  const pending = withoutPendingHumanDecision(await loadPendingHumanDecisionRefs(tx,companyId));
  const tenant = {statement:{bankAccount:{companyId}},OR:[{companyId},{companyId:null}]};
  const eligible = (ids:string[]) => ({AND:[eligibleForClassificationWhere({id:{in:ids},...tenant}),pending]});
  const liveRows = await tx.bankTransaction.findMany({
    where:eligible(allTxIds),
    select:{id:true,date:true,description:true,amount:true,statement:{select:{bankAccountId:true,bankAccount:{select:{glAccountId:true}}}}},
  });
  const byId=new Map<string,any>(liveRows.map((r:any)=>[r.id,r]));
  const activeRules = await tx.bankRule.findMany({where:{companyId,isActive:true},orderBy:{priority:'asc'}});
  const rulesMap=new Map<string,any>(activeRules.map((r:any)=>[r.id,r]));
  const entityPolicy=await loadEntityFirstContext(companyId,tx);
  const grouped=new Map<string,{ruleId:string;accountId:string;postingMode:'post'|'classify_only';ids:string[]}>();
  for(const entry of candidates){
    const movement=byId.get(entry.id);
    if(!movement)continue; // another confirmed operation acquired it first, or it now requires human review
    const rule=rulesMap.get(entry.ruleId);
    if(!rule)throw new AppError(409,'Rule changed; review again.','RULE_SCOPE_CHANGED');
    const amount=Number(movement.amount),direction=deriveMovementDirection(amount);
    const match=evaluateBankRuleDecision({id:movement.id,date:movement.date,description:movement.description,amount,bankAccountId:movement.statement.bankAccountId,companyId},activeRules,entityPolicy);
    if(match.winner?.ruleId!==rule.id || !direction)throw new AppError(409,'Movement or rule changed; review again.','STALE_RULE_MATCH');
    const accountId=resolveEffectiveRuleGlAccountId(rule,direction);
    if(!accountId||accountId===movement.statement.bankAccount.glAccountId)throw new AppError(409,'Missing or incompatible destination account.','RULE_EFFECTIVE_ACCOUNT_REQUIRED');
    const mode=rule.postingMode==='classify_only'?'classify_only':'post';
    if(mode==='post'&&(ctx?.origin==='import'||requiresMovementBreakdown(movement.description)))throw new AppError(409,'Review the allocation before posting.','MOVEMENT_BREAKDOWN_REQUIRED');
    if(ctx?.expectedAccounts&&ctx.expectedAccounts.get(movement.id)!==accountId)throw new AppError(409,'Rule account changed; review again.','STALE_RULE_MATCH');
    await assertActiveFiscalPeriod(companyId,movement.date,tx);
    const key=JSON.stringify([rule.id,accountId,mode]);
    if(!grouped.has(key))grouped.set(key,{ruleId:rule.id,accountId,postingMode:mode,ids:[]});
    grouped.get(key)!.ids.push(movement.id);
  }
  for(const ruleId of new Set([...grouped.values()].map(g=>g.ruleId)))await validateActiveRuleAccountingIntegrity(rulesMap.get(ruleId),tx);
  const allCandidateIds:string[]=[],postingIds:string[]=[],classificationIds:string[]=[];
  const appliedByRule=new Map<string,number>();
  for(const group of grouped.values()){
    const rows=await tx.bankTransaction.updateManyAndReturn({where:eligible(group.ids),data:{glAccountId:group.accountId,matchedRuleId:group.ruleId},select:{id:true}});
    const ids=rows.map((r:any)=>r.id as string);
    allCandidateIds.push(...ids);
    (group.postingMode==='post'?postingIds:classificationIds).push(...ids);
    appliedByRule.set(group.ruleId,(appliedByRule.get(group.ruleId)??0)+ids.length);
  }
  const appliedCount=allCandidateIds.length;
  const {journalEntryByTx,journalEntryCount,draftEntryCount}=await postJournalEntriesForClassifiedMovements(tx,companyId,postingIds,{requiresReview:ctx?.requiresReview===true,finalTraceUserId:ctx?.userId});
  if(journalEntryByTx.size!==postingIds.length)throw new AppError(409,'Every acquired posting must have its own journal entry.','INCOMPLETE_RULE_POSTING');
  if(ctx?.userId&&!ctx.deferFinalTrace)for(const id of classificationIds){
    const row=candidates.find(p=>p.id===id)!;
    await recordFinalDecisionTrace({companyId,transactionId:id,source:'RULE',userId:ctx.userId,matchedRuleId:row.ruleId},tx);
  }

  // Durable anchor: create the RuleApplyRecord and link via FK on affected
  // BankTransactions and generated JournalEntries inside the SAME transaction.
  // Re-apply overwrites FKs; historical audit via AuditLog events.
  //
  // S22(e) — provenance: the previous batch record stored ruleId: null. The
  // record now carries the batch's PRIMARY rule (the one that classified the
  // most transactions, ties broken by ruleId) so the anchor is self-describing
  // without splitting the batch into one record per rule — rollback granularity
  // (one record = one revertible batch) is unchanged, and the exact per-row
  // provenance lives on BankTransaction.matchedRuleId.
  let applyRecordId: string | undefined;
  if (ctx && allCandidateIds.length > 0) {
    const recordRuleId = ctx.ruleId ?? selectPrimaryRuleId(appliedByRule);
    const header = await tx.ruleApplyRecord.create({
      data: {
        companyId,
        origin: ctx.origin,
        ruleId: recordRuleId ?? null,
        userId: ctx.userId,
        state: 'applied',
        idempotencyKey: ctx.idempotencyKey ?? crypto.randomUUID(),
      },
    });
    applyRecordId = header.id;

    // Link affected BankTransactions to this record
    await tx.bankTransaction.updateMany({
      where: { id: { in: allCandidateIds } },
      data: { ruleApplyRecordId: header.id },
    });

    // Link generated JournalEntries to this record
    const journalIds = [...journalEntryByTx.values()];
    if (journalIds.length > 0) {
      await tx.journalEntry.updateMany({
        where: { id: { in: journalIds } },
        data: { ruleApplyRecordId: header.id },
      });
    }
  }

  if(applyRecordId&&ctx&&!ctx.deferFinalTrace&&typeof tx.$queryRaw==='function')await persistRuleApplicationSnapshot(tx,companyId,applyRecordId,ctx.userId);
  return {
    appliedCount,
    journalEntryCount,
    ...(draftEntryCount > 0 ? { draftEntryCount } : {}),
    applyRecordId,
    ...(ctx?{acquiredIds:allCandidateIds}:{}),
    ...(classificationIds.length?{classifyOnlyCount:classificationIds.length}:{}),
  };
}
