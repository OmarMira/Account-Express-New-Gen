import { describe, it, expect, beforeEach, vi } from 'vitest';
const { count, batch, entitlement } = vi.hoisted(() => ({
  count: vi.fn(), batch: vi.fn(), entitlement: vi.fn(),
}));
vi.mock('@/lib/api-handler', () => ({ apiHandler: (fn: () => unknown) => fn }));
vi.mock('@/lib/context-storage', () => ({ requireCompanyContext: () => ({ companyId: 'synthetic-tenant' }) }));
vi.mock('@/lib/module-entitlement-guard', () => ({ requireModuleEntitlement: entitlement }));
vi.mock('@/lib/db', () => ({ db: {
  glAccount: { count }, bankAccount: { count }, bankTransaction: { count }, journalEntry: { count },
  $transaction: batch,
} }));
import { GET } from '@/app/api/dashboard/workflow-status/route';

beforeEach(() => {
  vi.resetAllMocks();
  count.mockResolvedValue(0);
  entitlement.mockResolvedValue(undefined);
  batch.mockImplementation((queries: Promise<unknown>[]) => Promise.all(queries));
});

async function status(counts: number[]) {
  counts.forEach(value => count.mockResolvedValueOnce(value));
  const request = new Request('http://localhost/api/dashboard/workflow-status?companyId=other-tenant');
  const response = await GET(request as never, { params: Promise.resolve({}) });
  expect(response.status).toBe(200);
  return response.json();
}

describe('workflow status coverage', () => {
  it('does not mark partial work complete and scopes all movement counters to the active company', async () => {
    const result = await status([5, 1, 4, 3, 2, 1, 1, 2, 1]);
    expect(result.rules).toEqual({ completed: false, count: 2, total: 3 });
    expect(result.reconciliation).toEqual({ completed: false, count: 1, total: 3 });
    expect(result.journal).toEqual({ completed: false, count: 1, total: 3, pendingEntries: 1, postedEntries: 2 });
    expect(result.reports.completed).toBe(false);
    const scope = { statement: { companyId: 'synthetic-tenant', bankAccount: { companyId: 'synthetic-tenant' } }, isIgnored: false };
    expect(count).toHaveBeenNthCalledWith(4, { where: scope });
    expect(count).toHaveBeenNthCalledWith(5, { where: { ...scope, glAccountId: { not: null } } });
    expect(count).toHaveBeenNthCalledWith(6, { where: { ...scope, isReconciled: true, status: 'posted' } });
    expect(count).toHaveBeenNthCalledWith(7, { where: { ...scope, OR: [
      { journalEntry: { companyId: 'synthetic-tenant', status: 'posted' } },
      { journalLine: { entry: { companyId: 'synthetic-tenant', status: 'posted' } } },
    ] } });
    expect(batch).toHaveBeenCalledWith(expect.any(Array), { isolationLevel: 'RepeatableRead' });
    expect(entitlement).toHaveBeenCalledWith('accounting');
  });

  it('turns every eligible step green only after full coverage, without requiring rules', async () => {
    const result = await status([5, 1, 4, 3, 3, 3, 3, 4, 0]);
    expect(result.rules.completed).toBe(true);
    expect(result.reconciliation.completed).toBe(true);
    expect(result.journal.completed).toBe(true);
    expect(result.reports.completed).toBe(true);
  });

  it('keeps reports and journal incomplete if an independent draft or review is pending', async () => {
    const result = await status([5, 1, 3, 3, 3, 3, 3, 4, 1]);
    expect(result.journal.completed).toBe(false);
    expect(result.reports.completed).toBe(false);
  });

  it('supports manual posted journals without requiring a bank import', async () => {
    const result = await status([5, 0, 0, 0, 0, 0, 0, 1, 0]);
    expect(result.rules.completed).toBe(false);
    expect(result.journal.completed).toBe(true);
    expect(result.reports.completed).toBe(true);
  });

  it('never marks empty work complete', async () => {
    const result = await status([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    for (const step of Object.values(result) as Array<{ completed: boolean }>) expect(step.completed).toBe(false);
  });
});
