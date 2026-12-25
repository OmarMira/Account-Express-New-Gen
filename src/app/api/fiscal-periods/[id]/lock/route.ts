import { createAuditLogWithRetry } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyRole } from '@/lib/rbac';
import { db } from '@/lib/db';
import { companySettingsCache } from '@/lib/cache';
import { lockFiscalCalendar } from '@/lib/accounting-operation-locks';

export const POST = apiHandler(async (req: NextRequest, context: RouteContext) => {
  const { companyId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  await requireModuleEntitlement('accounting');
  const { id } = (await context.params) as { id: string };

  const response = await db.$transaction(async (tx) => {
    await lockFiscalCalendar(tx, companyId, 'write');
    const period = await tx.fiscalPeriod.findFirst({ where: { id, companyId } });
    if (!period) {
      return NextResponse.json({ error: 'Period not found' }, { status: 404 });
    }

    if (period.isLocked) {
      return NextResponse.json({ error: 'Period is already locked' }, { status: 400 });
    }

    const updated = await tx.fiscalPeriod.update({
      where: { id },
      data: { isLocked: true },
    });


    // Create audit log entry
    await createAuditLogWithRetry({
        companyId,
        action: 'PERIOD_LOCKED',
        entity: 'FiscalPeriod',
        entityId: id,
      }, tx as unknown as NonNullable<Parameters<typeof createAuditLogWithRetry>[1]>, 1);

    return NextResponse.json({ period: updated });
  });
  if (response.ok) companySettingsCache.invalidate(companyId);
  return response;
});
