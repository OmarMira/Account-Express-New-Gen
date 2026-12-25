import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { assertActiveFiscalPeriod } from '@/lib/fiscal-period-guard';
import { lockFiscalCalendar, lockReconciliationBank } from '@/lib/accounting-operation-locks';
import { createTestCompany, clearDatabase } from '../helpers/factories';

beforeEach(async () => { await clearDatabase(); });
afterEach(async () => { await clearDatabase(); });

describe('PostgreSQL accounting operation locks', () => {
  it('a posting holds a shared fiscal lock until commit, excluding a concurrent close', async () => {
    const company = await createTestCompany('Synthetic fiscal period');
    const period = await db.fiscalPeriod.create({ data: {
      companyId: company.id, name: 'Synthetic', startDate: new Date('2026-01-01'),
      endDate: new Date('2026-01-31T23:59:59.999Z'), isLocked: false,
    } });
    const key = `fiscal-calendar:${company.id}`;
    await db.$transaction(async tx => {
      await assertActiveFiscalPeriod(company.id, '2026-01-10', tx);
      const acquired = await db.$transaction(async other => {
        const rows = await other.$queryRaw<{ acquired: boolean }[]>`SELECT pg_try_advisory_xact_lock(hashtextextended(${key},0)) AS acquired`;
        return rows[0].acquired;
      });
      expect(acquired).toBe(false);
    });
    await db.$transaction(async tx => {
      await lockFiscalCalendar(tx, company.id, 'write');
      await tx.fiscalPeriod.update({ where: { id: period.id }, data: { isLocked: true } });
    });
    await expect(db.$transaction(tx => assertActiveFiscalPeriod(company.id, '2026-01-10', tx))).rejects.toMatchObject({ statusCode: 403 });
    await expect(db.$transaction(tx => assertActiveFiscalPeriod(company.id, '2020-01-10', tx))).resolves.toBeUndefined();
  });
  it('completion and undo on the same bank cannot hold exclusive locks together', async () => {
    const company = await createTestCompany('Synthetic reconciliation');
    const bank = 'fictitious-bank';
    const key = `reconciliation-bank:${company.id}:${bank}`;
    await db.$transaction(async tx => {
      await lockReconciliationBank(tx, company.id, bank);
      const acquired = await db.$transaction(async other => {
        const rows = await other.$queryRaw<{ acquired: boolean }[]>`SELECT pg_try_advisory_xact_lock(hashtextextended(${key},0)) AS acquired`;
        return rows[0].acquired;
      });
      expect(acquired).toBe(false);
    });
    await expect(db.$transaction(tx => lockReconciliationBank(tx, company.id, bank))).resolves.toBeUndefined();
  });
});
