import { runRuleWriteTransaction } from '@/lib/services/rule-write-transaction';
import { db } from '@/lib/db';
import { assertActiveFiscalPeriod } from '@/lib/fiscal-period-guard';
import { JournalEntryService } from '@/lib/services/journal-entry.service';
import { createAuditLogWithRetry } from '@/lib/audit';
import { ConflictError, NotFoundError } from '@/lib/api-error';
import { Prisma } from '@prisma/client';
import { toCents } from '@/lib/money';
import { lockBankTransactionsForDecision } from './transaction-invariants';
import { readCommittedRuleApplicationSnapshot, readRuleApplicationSnapshot } from './rule-application-evidence';

export interface RevertApplyResult {
  status: 'reverted' | 'already-reverted';
}

/**
 * Reverts a covered rule application anchored by a durable RuleApplyRecord.
 *
 * Runs in a single atomic transaction: void generated journals, recalculate
 * the affected GL balances, unlink the affected BankTransactions, then flip
 * the record to `reverted` via a guarded compare-and-swap.
 *
 * - If the record state is not `applied`, the call is an idempotent no-op.
 * - If ANY affected transaction is already reconciled, the WHOLE revert aborts
 *   and nothing persists: unlinking a reconciled movement would leave it
 *   counted as reconciled while unclassified, and the reconciliation report and
 *   the general ledger would silently disagree.
 * - If ANY affected transaction falls in a closed/locked fiscal period, the
 *   WHOLE revert aborts and nothing persists.
 * - The CAS `updateMany({ where: { id, state: 'applied' } })` is the concurrency
 *   arbiter: 0 rows means another transaction won, so this transaction rolls back.
 * - ruleApplyRecordId on transactions stays pointing to the reverted record
 *   until a new apply overwrites it.
 */
export async function revertApplyRecord(
  companyId: string,
  applicationId: string,
  userId: string,
): Promise<RevertApplyResult> {
  return runRuleWriteTransaction(async (tx: any) => {
    // Record lock makes reversion idempotent; movement and journal locks make
    // any later classification/reconciliation visible before touching the ledger.
    const headers=await tx.$queryRaw(Prisma.sql`SELECT id FROM "RuleApplyRecord" WHERE id=${applicationId} AND "companyId"=${companyId} FOR UPDATE`);
    if(!headers.length)throw new NotFoundError('RuleApplyRecord not found for this company');
    const loadRecord=()=>tx.ruleApplyRecord.findUnique({where:{id:applicationId},include:{
      transactions:{include:{statement:{include:{bankAccount:true}}}},
      journalEntries:{include:{lines:true,transactions:{select:{id:true}}}},
    }});
    const initial=await loadRecord();
    if(!initial||initial.companyId!==companyId)throw new NotFoundError('RuleApplyRecord not found for this company');
    if(initial.state!=='applied')return {status:'already-reverted' as const};
    const initialIds=initial.transactions.map((m:any)=>m.id as string).sort();
    const locked=await lockBankTransactionsForDecision(tx,companyId,initialIds);
    if(locked.length!==initialIds.length)throw new ConflictError('Rule application movement scope changed; manual review required.');
    const initialJournalIds=initial.journalEntries.map((j:any)=>j.id as string).sort();
    if(initialJournalIds.length){
      const journalLocks=await tx.$queryRaw(Prisma.sql`SELECT id FROM "JournalEntry" WHERE "companyId"=${companyId} AND id IN (${Prisma.join(initialJournalIds)}) ORDER BY id FOR UPDATE`);
      if(journalLocks.length!==initialJournalIds.length)throw new ConflictError('Rule application journal scope changed; manual review required.');
    }
    const record=await loadRecord();
    if(!record||record.state!=='applied')throw new ConflictError('Rule application changed; manual review required.');
    const relatedTransactions=record.transactions;
    const relatedJournals=record.journalEntries;
    const bankTransactionIds=relatedTransactions.map((m:any)=>m.id as string).sort();
    const journalEntryIds=relatedJournals.map((j:any)=>j.id as string).sort();
    if(!bankTransactionIds.length||JSON.stringify(bankTransactionIds)!==JSON.stringify(initialIds)||JSON.stringify(journalEntryIds)!==JSON.stringify(initialJournalIds))throw new ConflictError('Rule application scope changed; manual review required.');
    const evidence=await readCommittedRuleApplicationSnapshot(tx,companyId,record.id);
    if(evidence){
      const live=await readRuleApplicationSnapshot(tx,companyId,record.id);
      if(JSON.stringify(live)!==evidence)throw new ConflictError('The original application has changed; manual review required.');
    }else{
      // Old records lack a full immutable snapshot. Only an internally
      // consistent, uniquely linked original journal can prove ownership.
      // Never undo an unaudited classification-only assignment by guessing.
      if(relatedTransactions.length!==relatedJournals.length)throw new ConflictError('Original application evidence is missing; manual review required.');
      for(const movement of relatedTransactions){
        const journal=relatedJournals.find((j:any)=>j.id===movement.journalEntryId);
        const amount=toCents(movement.amount), bank=movement.statement.bankAccount;
        if(!journal||journal.companyId!==companyId||bank.companyId!==companyId||!movement.glAccountId||!movement.matchedRuleId||journal.transactions.length!==1||journal.transactions[0].id!==movement.id||journal.status==='void'||journal.date.getTime()!==movement.date.getTime()||journal.lines.length!==2||amount===0||movement.glAccountId===bank.glAccountId)throw new ConflictError('Original application no longer matches its journal; manual review required.');
        const bankLine=journal.lines.find((l:any)=>l.glAccountId===bank.glAccountId),other=journal.lines.find((l:any)=>l.glAccountId===movement.glAccountId);
        if(!bankLine||!other||toCents(bankLine.debit)!==Math.max(amount,0)||toCents(bankLine.credit)!==Math.max(-amount,0)||toCents(other.credit)!==Math.max(amount,0)||toCents(other.debit)!==Math.max(-amount,0))throw new ConflictError('Original application amounts or accounts changed; manual review required.');
      }
    }
    for(const journal of relatedJournals){
      if(journal.transactions.length!==1||!bankTransactionIds.includes(journal.transactions[0].id)||!relatedTransactions.some((m:any)=>m.id===journal.transactions[0].id&&m.journalEntryId===journal.id))throw new ConflictError('A journal is linked outside this application; manual review required.');
      await assertActiveFiscalPeriod(companyId,journal.date,tx);
    }
    // Reconciled-movement guard. A reconciled transaction must never be
    // unclassified: nulling its links would keep `isReconciled: true` on a
    // movement the general ledger no longer knows about, so the reconciliation
    // report and the ledger would disagree with nothing to undo it. ANY
    // reconciled transaction aborts the WHOLE revert, keeping the batch atomic.
    const reconciledTransactionIds = relatedTransactions
      .filter((t: any) => t.isReconciled === true)
      .map((t: any) => t.id as string);
    if (reconciledTransactionIds.length > 0) {
      throw new ConflictError(
        `Cannot revert: ${reconciledTransactionIds.length} transaction(s) are already reconciled (${reconciledTransactionIds.join(', ')}). Unreconcile them before reverting.`,
      );
    }

    // Per-transaction-date fiscal guard. ANY locked period aborts the WHOLE revert.
    for (const bt of relatedTransactions) {
      const txDate = (bt as { date: Date }).date;
      await assertActiveFiscalPeriod(companyId, txDate, tx);
    }

    // Void generated journals and recalculate the affected GL balances.
    // Only journals that this operation actually flips from `posted` to `void`
    // drive a recalculation. A journal already `void` produces no new accounting
    // mutation and is neither re-updated nor recalculated — the rollback must
    // compensate the effects of this record, not act as general ledger repair.
    if (journalEntryIds.length > 0) {
      const affectedGlAccountIds = new Set<string>();
      for (const journal of relatedJournals) {
        const j = journal as { id: string; status: string };
        if (j.status === 'void') continue;
        await tx.journalEntry.update({
          where: { id: j.id },
          data: { status: 'void' },
        });
        const lines = (j as unknown as { lines: Array<{ glAccountId: string }> }).lines;
        for (const line of lines) {
          affectedGlAccountIds.add(line.glAccountId);
        }
      }
      for (const glAccountId of affectedGlAccountIds) {
        await JournalEntryService.recalculateBalance(tx, glAccountId);
      }
    }

    // Unlink classification and journal links. ruleApplyRecordId stays pointing
    // to this reverted record until a new apply overwrites it.
    if (bankTransactionIds.length > 0) {
      await tx.bankTransaction.updateMany({
        where: { id: { in: bankTransactionIds }, ruleApplyRecordId:record.id, statement:{bankAccount:{companyId}} },
        data: {
          glAccountId: null,
          matchedRuleId: null,
          journalEntryId: null,
          journalLineId: null,
        },
      });
    }

    // Guarded CAS finalize — the concurrency arbiter.
    const casResult = await tx.ruleApplyRecord.updateMany({
      where: { id: record.id, state: 'applied' },
      data: { state: 'reverted' },
    });
    if (casResult.count === 0) {
      throw new Error('Concurrent revert won: the record is no longer applied');
    }

    await createAuditLogWithRetry({
      companyId,
      userId,
      action: 'RULE_REVERTED',
      entity: 'RuleApplyRecord',
      entityId: record.id,
      details: JSON.stringify({
        ruleId: record.ruleId,
        origin: record.origin,
        appliedAt: record.appliedAt.toISOString(),
        transactionCount: bankTransactionIds.length,
        journalCount: journalEntryIds.length,
      }),
    }, tx);

    return { status: 'reverted' as const };
  });
}
