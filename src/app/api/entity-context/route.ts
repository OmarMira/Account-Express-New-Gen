import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireCompanyRole } from '@/lib/rbac';
import {
  listEntityContexts,
  bulkRemoveEntityContexts,
} from '@/lib/services/entity-context-crud-service';
import { logger } from '@/lib/logger';
import { db } from '@/lib/db';
import { confirmedBankRelationshipType } from '@/lib/services/assistant-conversation-memory';

// ─── GET /api/entity-context ──────────────────────────────────────────
// Paginated list of entity contexts scoped to the user's company
export const GET = apiHandler(async (request: NextRequest, context: RouteContext) => {
  const { companyId } = requireCompanyContext();
  await requireModuleEntitlement('banking');

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(1000, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortDir = searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc';

  // Validate sortBy to prevent injection
  const allowedSortFields = ['createdAt', 'role', 'pattern', 'updatedAt', 'source', 'userDescription'];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

  const search = searchParams.get('search') || undefined;
  const role = searchParams.get('role') || undefined;

  try {
    const result = await listEntityContexts(
      companyId,
      page,
      limit,
      safeSortBy,
      sortDir,
      search,
      role,
    );
    if (searchParams.get('includeRemembered') !== '1' || role) return NextResponse.json(result);
    // Memory facts are not EntityContext records; keep editing and deletion separate.
    const rememberedPageParam = Number(searchParams.get('rememberedPage') || '1');
    const rememberedLimitParam = Number(searchParams.get('rememberedLimit') || '100');
    const rememberedPage = Number.isSafeInteger(rememberedPageParam) && rememberedPageParam > 0 ? rememberedPageParam : 1;
    const rememberedLimit = Number.isSafeInteger(rememberedLimitParam) && rememberedLimitParam > 0 ? Math.min(1000, rememberedLimitParam) : 100;
    const memories = await db.systemMemory.findMany({
      where: { companyId, type: confirmedBankRelationshipType,
        ...(search ? { title: { contains: search, mode: 'insensitive' as const } } : {}) },
      select: { id: true, title: true, content: true },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }], skip: (rememberedPage - 1) * rememberedLimit, take: rememberedLimit + 1,
    });
    const remembered = memories.slice(0, rememberedLimit).flatMap(memory => {
      const prefix = memory.title + ': ';
      if (!memory.content.startsWith(prefix)) return [];
      const relationship = memory.content.slice(prefix.length).trim();
      return relationship && relationship.length <= 400 && !relationship.includes('\n')
        ? [{ id: memory.id, name: memory.title, relationship }] : [];
    });
    return NextResponse.json({ ...result, remembered, rememberedHasMore: memories.length > rememberedLimit });
  } catch (error) {
    logger.error('[GET ENTITY CONTEXTS ERROR]', { error: String(error) });
    return NextResponse.json({ error: 'Failed to load entities' }, { status: 500 });
  }
});

// ─── POST /api/entity-context/bulk-delete ─────────────────────────────
// Batch delete entity contexts scoped to the user's company
export const POST = apiHandler(async (request: NextRequest, context: RouteContext) => {
  const { companyId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  await requireModuleEntitlement('banking');

  try {
    const body = await request.json();
    const { ids } = body as { ids?: string[] };

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'At least one entity ID is required' }, { status: 400 });
    }

    const count = await bulkRemoveEntityContexts(companyId, ids);
    return NextResponse.json({ success: true, count });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage === 'EMPTY_IDS') {
      return NextResponse.json({ error: 'At least one entity ID is required' }, { status: 400 });
    }
    logger.error('[BULK DELETE ENTITY CONTEXTS ERROR]', { error: errorMessage });
    return NextResponse.json({ error: 'Failed to delete entities' }, { status: 500 });
  }
});
