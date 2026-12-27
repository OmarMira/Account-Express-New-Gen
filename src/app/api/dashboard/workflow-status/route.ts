import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiHandler } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';

export const GET = apiHandler(async () => {
  const { companyId } = requireCompanyContext();
  await requireModuleEntitlement('accounting');

  // One consistent, tenant-scoped snapshot; this endpoint never writes.
  const scope = { statement: { companyId, bankAccount: { companyId } } };
  const eligible = { ...scope, isIgnored: false };
  const [
    accountsCount, banksCount, importCount, eligibleCount, assignedCount,
    reconciliationCount, postedMovementCount, postedEntries, pendingEntries,
  ] = await db.$transaction([
    db.glAccount.count({ where: { companyId } }),
    db.bankAccount.count({ where: { companyId } }),
    db.bankTransaction.count({ where: scope }),
    db.bankTransaction.count({ where: eligible }),
    db.bankTransaction.count({ where: { ...eligible, glAccountId: { not: null } } }),
    db.bankTransaction.count({ where: { ...eligible, isReconciled: true, status: 'posted' } }),
    db.bankTransaction.count({ where: { ...eligible, OR: [
      { journalEntry: { companyId, status: 'posted' } },
      { journalLine: { entry: { companyId, status: 'posted' } } },
    ] } }),
    db.journalEntry.count({ where: { companyId, status: 'posted' } }),
    db.journalEntry.count({ where: { companyId, status: { in: ['draft', 'pending_review'] } } }),
  ], { isolationLevel: 'RepeatableRead' });

  const classificationComplete = importCount > 0 && assignedCount === eligibleCount;
  const reconciliationComplete = importCount > 0 && reconciliationCount === eligibleCount;
  const journalComplete = (eligibleCount > 0 || postedEntries > 0)
    && postedMovementCount === eligibleCount && pendingEntries === 0;
  const reportsComplete = postedEntries > 0 && journalComplete
    && (importCount === 0 || (classificationComplete && reconciliationComplete));

  return NextResponse.json({
    accounts: { completed: accountsCount > 0, count: accountsCount },
    banks: { completed: banksCount > 0, count: banksCount },
    import: { completed: importCount > 0, count: importCount },
    rules: { completed: classificationComplete, count: assignedCount, total: eligibleCount },
    reconciliation: { completed: reconciliationComplete, count: reconciliationCount, total: eligibleCount },
    journal: { completed: journalComplete, count: postedMovementCount, total: eligibleCount, pendingEntries, postedEntries },
    reports: { completed: reportsComplete, count: postedEntries },
  }, { headers: { 'Cache-Control': 'no-store' } });
});
