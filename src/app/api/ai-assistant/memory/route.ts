import { bankRelationshipId, confirmedBankRelationshipType } from '@/lib/services/assistant-conversation-memory';
import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { apiHandler } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireCompanyRole } from '@/lib/rbac';
import { MemoryProposalSchema } from '@/lib/assistant-memory-proposal';
import { createAuditLogWithRetry } from '@/lib/audit';
import { db } from '@/lib/db';

const ConfirmationSchema = z.object({
  companyId: z.string().optional(),
  decision: z.literal('approve'),
  scope: z.literal('bank_relationship').optional(),
  createOnly: z.literal(true).optional(),
  proposal: MemoryProposalSchema,
}).strict();

/** Separate authenticated human action; the AI tool cannot invoke this route. */
export const POST = apiHandler(async (request: NextRequest) => {
  const { companyId, userId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: 'Invalid confirmation' }, { status: 400 }); }
  const parsed = ConfirmationSchema.safeParse(raw);
  if (!parsed.success || (parsed.data.companyId !== undefined && parsed.data.companyId !== companyId)) {
    return NextResponse.json({ error: 'Invalid confirmation' }, { status: 400 });
  }
  const proposal = parsed.data.proposal;
  const bankRelationship = parsed.data.scope === 'bank_relationship';
  if (parsed.data.createOnly && !bankRelationship) return NextResponse.json({ error: 'Invalid relationship confirmation' }, { status: 400 });
  if (bankRelationship && (proposal.type !== 'fact' || !proposal.content.startsWith(proposal.title + ': ') ||
      proposal.content.length <= proposal.title.length + 2 || proposal.content.length > proposal.title.length + 402 || proposal.content.includes('\n'))) {
    return NextResponse.json({ error: 'Invalid relationship confirmation' }, { status: 400 });
  }
  const saved = await db.$transaction(async (tx) => {
    // Never overwrite an existing memory based on an approximate title/keyword match.
    const data = { companyId, title: proposal.title, content: proposal.content,
      type: bankRelationship ? confirmedBankRelationshipType : proposal.type,
      keywords: proposal.keywords.join(','), importance: 5 };
    const id = bankRelationshipId(companyId, proposal.title);
    if (parsed.data.createOnly) {
      const inserted = await tx.systemMemory.createMany({ data: [{ id, ...data }], skipDuplicates: true });
      if (inserted.count !== 1) return false;
      await createAuditLogWithRetry({ companyId, userId, action: 'SYSTEM_MEMORY_CREATED',
        entity: 'SystemMemory', entityId: id, details: JSON.stringify({ type: data.type }),
      }, tx as unknown as Prisma.TransactionClient, 1);
      return true;
    }
    const memory = bankRelationship ? await tx.systemMemory.upsert({
      where: { id, companyId, type: confirmedBankRelationshipType },
      create: { id, ...data }, update: { title: data.title, content: data.content, keywords: data.keywords },
    }) : await tx.systemMemory.create({ data });
    await createAuditLogWithRetry({ companyId, userId, action: 'SYSTEM_MEMORY_CREATED',
      entity: 'SystemMemory', entityId: memory.id, details: JSON.stringify({ type: data.type }),
    }, tx as unknown as Prisma.TransactionClient, 1);
    return true;
  });
  return saved ? NextResponse.json({ status: 'SAVED' }) : NextResponse.json({ error: 'Relationship already exists' }, { status: 409 });
});


const EditRelationshipSchema = z.object({ id: z.string().trim().min(1).max(200), relationship: z.string().trim().min(1).max(400).refine(value => !/[\r\n]/.test(value)) }).strict();
const DeleteRelationshipSchema = z.object({ id: z.string().trim().min(1).max(200) }).strict();

/** An administrator may correct a remembered bank relationship without changing rules or entries. */
export const PATCH = apiHandler(async (request: NextRequest) => {
  const { companyId, userId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  const parsed = EditRelationshipSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid relationship edit' }, { status: 400 });
  const where = { id: parsed.data.id, companyId, type: confirmedBankRelationshipType };
  const updated = await db.$transaction(async tx => {
    const memory = await tx.systemMemory.findFirst({ where, select: { title: true, content: true } });
    if (!memory || !memory.content.startsWith(memory.title + ': ')) return false;
    const result = await tx.systemMemory.updateMany({ where: { ...where, content: memory.content }, data: { content: memory.title + ': ' + parsed.data.relationship } });
    if (result.count !== 1) return false;
    await createAuditLogWithRetry({ companyId, userId, action: 'SYSTEM_MEMORY_UPDATED', entity: 'SystemMemory', entityId: parsed.data.id, details: JSON.stringify({ type: confirmedBankRelationshipType }) }, tx as unknown as Prisma.TransactionClient, 1);
    return true;
  });
  return updated ? NextResponse.json({ status: 'SAVED' }) : NextResponse.json({ error: 'Relationship not found or changed' }, { status: 404 });
});

/** Remove only the explicitly selected remembered relationship, never a bank rule or entry. */
export const DELETE = apiHandler(async (request: NextRequest) => {
  const { companyId, userId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  const parsed = DeleteRelationshipSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid relationship deletion' }, { status: 400 });
  const removed = await db.$transaction(async tx => {
    const result = await tx.systemMemory.deleteMany({ where: { id: parsed.data.id, companyId, type: confirmedBankRelationshipType } });
    if (result.count !== 1) return false;
    await createAuditLogWithRetry({ companyId, userId, action: 'SYSTEM_MEMORY_DELETED', entity: 'SystemMemory', entityId: parsed.data.id, details: JSON.stringify({ type: confirmedBankRelationshipType }) }, tx as unknown as Prisma.TransactionClient, 1);
    return true;
  });
  return removed ? NextResponse.json({ status: 'REMOVED' }) : NextResponse.json({ error: 'Relationship not found' }, { status: 404 });
});
