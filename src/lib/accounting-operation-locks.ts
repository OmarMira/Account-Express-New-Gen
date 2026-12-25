import type { Prisma } from '@prisma/client';

type Executor = Pick<Prisma.TransactionClient, '$executeRaw'>;

/** Concurrent postings may share a calendar; toggling/closing must wait for them. */
export async function lockFiscalCalendar(tx: Executor, companyId: string, mode: 'read' | 'write') {
  const key = `fiscal-calendar:${companyId}`;
  if (mode === 'write') await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key},0))`;
  else await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtextextended(${key},0))`;
}

/** Reconciliation completion and movement changes on the same bank serialize. */
export async function lockReconciliationBank(tx: Executor, companyId: string, bankAccountId: string) {
  const key = `reconciliation-bank:${companyId}:${bankAccountId}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key},0))`;
}
