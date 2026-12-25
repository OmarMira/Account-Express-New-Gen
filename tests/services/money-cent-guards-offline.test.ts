import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  entry: vi.fn(), update: vi.fn(), gl: vi.fn(), bank: vi.fn(), movement: vi.fn(), reports: vi.fn(),
}));
vi.mock('@/lib/db', () => {
  const client = {
    $executeRaw: vi.fn(async () => 1),
    bankAccount: { findFirst: mocks.bank },
    glAccount: { findMany: mocks.gl },
    bankTransaction: { findFirst: mocks.movement, update: mocks.update },
    journalEntry: { create: mocks.entry },
    journalLine: { findMany: mocks.reports },
    auditLog: { findMany: async () => [] },
  };
  return { db: { ...client, $transaction: async (fn: (tx: typeof client) => unknown) => fn(client) } };
});
vi.mock('@/lib/fiscal-period-guard', () => ({ assertActiveFiscalPeriod: vi.fn() }));
vi.mock('@/lib/services/transaction-invariants', () => ({
  loadPendingHumanDecisionRefs: async () => ({ transactionIds: [], importHashes: [] }),
  lockBankTransactionsForDecision: vi.fn(),
}));
vi.mock('@/lib/semantic-validator', () => ({ validateSemanticDirection: () => null }));
vi.mock('@/lib/services/journal-entry.service', () => ({ JournalEntryService: { recalculateBalance: vi.fn() } }));
vi.mock('@/lib/audit', () => ({ createAuditLogWithRetry: vi.fn() }));
vi.mock('@/lib/journal-chain', () => ({ appendEntryToJournalChain: vi.fn() }));
import { ReconciliationService } from '@/lib/services/reconciliation.service';
import { aggregateFinancialData } from '@/lib/reports/aggregation';

const date = new Date('2026-01-01');
const account = (code: string, accountType: string, normalBalance: string) =>
  ({ code, name: code, accountType, normalBalance, isActive: true });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.bank.mockResolvedValue({ id: 'bank-a', glAccountId: 'gl-cash', glAccount: { id: 'gl-cash', normalBalance: 'debit' } });
  mocks.gl.mockResolvedValue([{ id: 'gl-revenue', ...account('4010', 'revenue', 'credit') }]);
  mocks.movement.mockResolvedValue({ id: 'tx-a', amount: 100, date, description: 'Synthetic deposit', journalEntryId: null, glAccountId: null });
  mocks.entry.mockResolvedValue({ id: 'entry-a' });
});
function reconcile(amount: number) {
  return ReconciliationService.reconcile({
    companyId: 'tenant-a', bankAccountId: 'bank-a', createJournalEntries: true,
    transactions: [{ id: 'tx-a', glAccountId: 'gl-revenue', splits: [{ glAccountId: 'gl-revenue', amount }] }],
  });
}
describe('cent-exact new entries and reports', () => {
  it.each([99.99, 100.01])('rejects a one-cent split discrepancy (%s) without creating or reconciling', async amount => {
    await expect(reconcile(amount)).rejects.toThrow('Split amounts sum to');
    expect(mocks.entry).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('posts the exact balanced split and preserves the ordinary flow', async () => {
    const result = await reconcile(100);
    expect(result).toMatchObject({ reconciledCount: 1, journalEntriesCreated: 1 });
    expect(mocks.entry).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ lines: { create: [
        expect.objectContaining({ debit: 100, credit: 0 }),
        expect.objectContaining({ debit: 0, credit: 100 }),
      ] } }),
    }));
    expect(mocks.update).toHaveBeenCalled();
  });
  it('reports a one-cent trial balance discrepancy exactly, not a false balance', async () => {
    mocks.reports.mockResolvedValue([
      { debit: 10.01, credit: 0, glAccount: account('1010', 'asset', 'debit') },
      { debit: 0, credit: 10, glAccount: account('3010', 'equity', 'credit') },
    ]);
    expect(await aggregateFinancialData('tenant-a', date, date, 'trial_balance')).toMatchObject({ totalDebits: 10.01, totalCredits: 10, balanced: false });
    expect(await aggregateFinancialData('tenant-a', date, date, 'balance_sheet')).toMatchObject({ totalAssets: 10.01, totalEquity: 10, balanced: false });
  });
  it('uses one historical read for the balance sheet and keeps inactive revenue in net income', async () => {
    mocks.reports.mockResolvedValue([
      { debit: 10.01, credit: 0, glAccount: account('1010', 'asset', 'debit') },
      { debit: 0, credit: 10.01, glAccount: { ...account('4010', 'revenue', 'credit'), isActive: false } },
    ]);
    expect(await aggregateFinancialData('tenant-a', date, date, 'balance_sheet')).toMatchObject({
      totalAssets: 10.01, totalEquity: 10.01, balanced: true,
    });
    expect(mocks.reports).toHaveBeenCalledTimes(1);
  });
  it('aggregates recurring decimal cents without binary float drift', async () => {
    mocks.reports.mockResolvedValue([
      { debit: 0.1, credit: 0, glAccount: account('1010', 'asset', 'debit') },
      { debit: 0.2, credit: 0, glAccount: account('1010', 'asset', 'debit') },
      { debit: 0, credit: 0.3, glAccount: account('4010', 'revenue', 'credit') },
    ]);
    expect(await aggregateFinancialData('tenant-a', date, date, 'trial_balance')).toMatchObject({ totalDebits: 0.3, totalCredits: 0.3, balanced: true });
    expect(await aggregateFinancialData('tenant-a', date, date, 'income_statement')).toMatchObject({ totalRevenue: 0.3, totalExpense: 0, netIncome: 0.3 });
  });
});
