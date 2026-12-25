import { createAuditLogWithRetry } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyRole } from '@/lib/rbac';
import { db } from '@/lib/db';
import { companySettingsCache } from '@/lib/cache';
import { lockFiscalCalendar } from '@/lib/accounting-operation-locks';

export const PATCH = apiHandler(async (req: NextRequest, context: RouteContext) => {
  const { companyId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  await requireModuleEntitlement('accounting');
  const { id } = (await context.params) as { id: string };
  const { isLocked } = await req.json();

  if (isLocked === undefined) {
    return NextResponse.json({ error: 'Campos requeridos faltantes' }, { status: 400 });
  }

  const response = await db.$transaction(async (tx) => {
    await lockFiscalCalendar(tx, companyId, 'write');
    const period = await tx.fiscalPeriod.findFirst({ where: { id, companyId } });
    if (!period) {
      return NextResponse.json({ error: 'Period not found' }, { status: 404 });
    }

    // Si se está desbloqueando, validar que el período esté cubierto por un cierre
    // de ejercicio. La cobertura se decide por la fecha fiscal del asiento de cierre
    // (JournalEntry.date del YEAR_CLOSED), nunca por la hora de ejecución (createdAt).
    if (isLocked === false) {
      const yearClosedLogs = await tx.auditLog.findMany({
        where: { companyId, action: 'YEAR_CLOSED' },
        select: { entityId: true },
      });
      if (yearClosedLogs.length > 0) {
        const closingEntries = await tx.journalEntry.findMany({
          where: { id: { in: yearClosedLogs.map((l) => l.entityId).filter((id): id is string => !!id) } },
          select: { date: true },
        });
        const coversPeriod = closingEntries.some((ce) => ce.date >= period.endDate);
        if (coversPeriod) {
          return NextResponse.json(
            { error: 'No se puede desbloquear. Existe un cierre de ejercicio posterior.' },
            { status: 400 },
          );
        }
      }
    }

    const result = await tx.fiscalPeriod.update({
      where: { id },
      data: { isLocked },
    });

    await createAuditLogWithRetry({
        companyId,
        action: isLocked ? 'PERIOD_LOCKED' : 'PERIOD_UNLOCKED',
        entity: 'FiscalPeriod',
        entityId: id,
      }, tx as unknown as NonNullable<Parameters<typeof createAuditLogWithRetry>[1]>, 1);

    return NextResponse.json({ period: result });
  });

  if (response.ok) companySettingsCache.invalidate(companyId);

  return response;
});
