import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyRole } from '@/lib/rbac';
import { executeYearClose } from '@/lib/services/closing-engine';
import { fiscalConfigSchema } from '@/lib/fiscal-period/types';
import { logger } from '@/lib/logger';
import { AppError } from '@/lib/api-error';

export const POST = apiHandler(async (req: NextRequest) => {
  const { companyId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin', 'employee']);
  await requireModuleEntitlement('accounting');
  const { year, config } = await req.json();

  if (!year || !config) {
    return NextResponse.json({ error: 'Faltan parámetros requeridos' }, { status: 400 });
  }

  const validatedConfig = fiscalConfigSchema.parse(config);

  try {
    const result = await executeYearClose(companyId, year, validatedConfig);
    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof AppError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.statusCode });
    logger.error('[YEAR CLOSE API ERROR]', { errorName: error instanceof Error ? error.name : 'UnknownError' });
    return NextResponse.json(
      { error: 'Error al cerrar el período fiscal' },
      { status: 500 },
    );
  }
});
