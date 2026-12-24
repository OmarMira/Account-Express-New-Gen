import { NextResponse } from 'next/server';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireCompanyRole } from '@/lib/rbac';
import { createAuditLogWithRetry } from '@/lib/audit';
import { activateReviewedRule } from '@/lib/services/reviewed-activation-service';
import { ScopedRuleWriteError } from '@/lib/services/scoped-bank-rule-write';
import { serverT } from '@/lib/server-i18n';

// POST /api/bank-rules/[id]/activate — explicit activation of a scoped draft.
export const POST = apiHandler(async (request, context: RouteContext) => {
  const { userId, companyId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  await requireModuleEntitlement('banking');
  const { id } = await context.params;

  try {
    const result = await activateReviewedRule(companyId, id, userId);
    await createAuditLogWithRetry({
      companyId,
      userId,
      action: 'RULE_ACTIVATED',
      entity: 'BankRule',
      entityId: id,
      details: JSON.stringify({ previewCount: result.matchedPreviewCount }),
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ScopedRuleWriteError) {
      const locale = request.headers.get('x-locale') || 'es';
      const key = error.statusCode === 404 ? 'bankRules.errors.activationMissing'
        : error.statusCode === 409 ? 'bankRules.errors.activationConflict'
        : 'bankRules.errors.activationValidation';
      return NextResponse.json({ error: serverT(locale, key) }, { status: error.statusCode });
    }
    throw error;
  }
});
