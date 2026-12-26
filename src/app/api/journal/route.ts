import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { apiHandler } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyRole } from '@/lib/rbac';
import { validateRequest } from '@/lib/validate-request';
import { createJournalEntrySchema } from '@/lib/validations/journal';
import { JournalService } from '@/lib/services/journal.service';
import { parsePaginationParams, cursorPaginatedResponse, offsetPaginatedResponse } from '@/lib/pagination';

function mapEntryWithTotals(entry: {
  id: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  lines: { debit: number; credit: number }[];
}) {
  return {
    ...entry,
    date: entry.date.toISOString(),
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    _totalDebit: Number(entry.lines.reduce((sum, l) => sum + Number(l.debit), 0)),
    _totalCredit: Number(entry.lines.reduce((sum, l) => sum + Number(l.credit), 0)),
  };
}

const journalInclude = {
  lines: {
    include: {
      glAccount: {
        select: { id: true, code: true, name: true },
      },
    },
  },
} as const;

// ─── GET /api/journal ───────────────────────────────────────────────
// List journal entries for a company.
export const GET = apiHandler(async (request: NextRequest) => {
  const { companyId } = requireCompanyContext();
  await requireModuleEntitlement('accounting');

  const { searchParams } = new URL(request.url);
  const { page, limit } = parsePaginationParams(searchParams);
  const status = searchParams.get('status');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const search = searchParams.get('search');
  const sortBy = searchParams.get('sortBy') ?? 'date';
  const sortOrder = searchParams.get('sortOrder') ?? 'desc';
  if (!['date', 'reference', 'description', 'totalDebit', 'totalCredit', 'status'].includes(sortBy)
    || (sortOrder !== 'asc' && sortOrder !== 'desc')) {
    return NextResponse.json({ error: 'Invalid journal sort' }, { status: 400 });
  }
  const orderBy: Prisma.JournalEntryOrderByWithRelationInput[] = [
    sortBy === 'reference' ? { reference: { sort: sortOrder, nulls: 'last' } }
      : sortBy === 'description' ? { description: sortOrder }
      : sortBy === 'status' ? { status: sortOrder }
      : { date: sortOrder },
    { id: 'desc' },
  ];

  const where: Record<string, unknown> = { companyId };

  if (status && status !== 'all') {
    where.status = status;
  }
  if (startDate || endDate) {
    where.date = {};
    if (startDate) (where.date as Record<string, unknown>).gte = new Date(startDate);
    if (endDate) (where.date as Record<string, unknown>).lte = new Date(endDate + 'T23:59:59.999Z');
  }
  if (search) {
    where.description = { contains: search };
  }

  const cursor = searchParams.get('cursor');
  const cursorMode = searchParams.has('cursor');

  // Sort the full filtered company by exact PostgreSQL totals, not only the loaded page.
  if (sortBy === 'totalDebit' || sortBy === 'totalCredit') {
    const amount = sortBy === 'totalDebit' ? Prisma.sql`l.debit` : Prisma.sql`l.credit`;
    const direction = sortOrder === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
    const comparison = sortOrder === 'asc' ? Prisma.sql`>` : Prisma.sql`<`;
    const rows = await db.$queryRaw<{ id: string }[]>(Prisma.sql`
      WITH totals AS (
        SELECT e.id, COALESCE(SUM(${amount}), 0) AS total
        FROM "JournalEntry" e LEFT JOIN "JournalLine" l ON l."entryId" = e.id
        WHERE e."companyId" = ${companyId}
        ${status && status !== 'all' ? Prisma.sql`AND e.status::text = ${status}` : Prisma.empty}
        ${startDate ? Prisma.sql`AND e.date >= ${new Date(startDate)}` : Prisma.empty}
        ${endDate ? Prisma.sql`AND e.date <= ${new Date(endDate + 'T23:59:59.999Z')}` : Prisma.empty}
        ${search ? Prisma.sql`AND e.description LIKE ${'%' + search + '%'}` : Prisma.empty}
        GROUP BY e.id
      )
      SELECT t.id FROM totals t
      ${cursor ? Prisma.sql`JOIN totals anchor ON anchor.id = ${cursor}
        WHERE t.total ${comparison} anchor.total OR (t.total = anchor.total AND t.id < anchor.id)` : Prisma.empty}
      ORDER BY t.total ${direction}, t.id DESC
      LIMIT ${cursorMode ? limit + 1 : limit}
      OFFSET ${cursorMode ? 0 : (page - 1) * limit}
    `);
    const ids = rows.map(row => row.id);
    const fetched = await db.journalEntry.findMany({ where: { ...where, id: { in: ids } }, include: journalInclude });
    const byId = new Map(fetched.map(entry => [entry.id, entry]));
    const entries = ids.flatMap(id => { const entry = byId.get(id); return entry ? [entry] : []; });
    if (cursorMode) {
      const paginated = cursorPaginatedResponse(entries, limit);
      return NextResponse.json({ data: paginated.data.map(mapEntryWithTotals), nextCursor: paginated.nextCursor, hasMore: paginated.hasMore });
    }
    return offsetPaginatedResponse(entries.map(mapEntryWithTotals), await db.journalEntry.count({ where }), page, limit);
  }

  if (cursor) {
    // Cursor-based pagination (Infinite Scroll)
    const entries = await db.journalEntry.findMany({
      where,
      orderBy,
      take: limit + 1,
      cursor: { id: cursor },
      skip: 1,
      include: journalInclude,
    });

    const paginated = cursorPaginatedResponse(entries, limit);
    return NextResponse.json({
      data: paginated.data.map(mapEntryWithTotals),
      nextCursor: paginated.nextCursor,
      hasMore: paginated.hasMore,
    });
  }

  if (searchParams.has('cursor')) {
    // Initial fetch for cursor-based pagination (no cursor value but parameter exists)
    const entries = await db.journalEntry.findMany({
      where,
      orderBy,
      take: limit + 1,
      include: journalInclude,
    });

    const paginated = cursorPaginatedResponse(entries, limit);
    return NextResponse.json({
      data: paginated.data.map(mapEntryWithTotals),
      nextCursor: paginated.nextCursor,
      hasMore: paginated.hasMore,
    });
  }

  // Fallback: Offset-based pagination
  const [entries, total] = await Promise.all([
    db.journalEntry.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: journalInclude,
    }),
    db.journalEntry.count({ where }),
  ]);

  return offsetPaginatedResponse(entries.map(mapEntryWithTotals), total, page, limit);
});

// ─── POST /api/journal ──────────────────────────────────────────────
// Create a new journal entry with lines.
export const POST = apiHandler(async (request: NextRequest) => {
  const { userId, companyId } = requireCompanyContext();

  await requireCompanyRole(companyId, ['company_admin']);
  await requireModuleEntitlement('accounting');

  const body = await validateRequest(request, createJournalEntrySchema);
  if (body instanceof NextResponse) return body;

  const { entry, replayed } = await JournalService.create({ ...body, companyId }, userId);

  return NextResponse.json(
    {
      ...entry,
      date: entry.date.toISOString(),
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
    },
    { status: replayed ? 200 : 201 },
  );
});

