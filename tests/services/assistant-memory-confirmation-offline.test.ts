import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
const mocks = vi.hoisted(() => ({ role: vi.fn(), create: vi.fn(), createMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn(), audit: vi.fn() }));
vi.mock('@/lib/api-handler', () => ({ apiHandler: (fn: Function) => async (...args: unknown[]) => { try { return await fn(...args); } catch { return NextResponse.json({ error: 'forbidden' }, { status: 403 }); } } }));
vi.mock('@/lib/context-storage', () => ({ requireCompanyContext: () => ({ companyId: 'tenant-a', userId: 'admin-a' }) }));
vi.mock('@/lib/rbac', () => ({ requireCompanyRole: mocks.role }));
vi.mock('@/lib/audit', () => ({ createAuditLogWithRetry: mocks.audit }));
vi.mock('@/lib/db', () => ({ db: { $transaction: async (fn: Function) => fn({ systemMemory: { create: mocks.create, createMany: mocks.createMany, findFirst: mocks.findFirst, updateMany: mocks.updateMany, deleteMany: mocks.deleteMany } }) } }));
import { POST, PATCH, DELETE } from '@/app/api/ai-assistant/memory/route';
const proposal = { title: 'Synthetic note', content: 'Synthetic content', type: 'fact', keywords: ['synthetic'] };
const call = (body: unknown) => POST(new NextRequest('http://localhost/api/ai-assistant/memory?companyId=tenant-a', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), { params: Promise.resolve({}) });
beforeEach(() => { vi.resetAllMocks(); mocks.role.mockResolvedValue(undefined); mocks.create.mockResolvedValue({ id: 'memory-a' }); mocks.audit.mockResolvedValue(undefined); });
describe('human confirmation for assistant memory', () => {
  it('creates and audits the exact confirmed memory for the authenticated tenant and user', async () => {
    const res = await call({ companyId: 'tenant-a', decision: 'approve', proposal });
    expect(res.status).toBe(200);
    expect(mocks.role).toHaveBeenCalledWith('tenant-a', ['company_admin']);
    expect(mocks.create).toHaveBeenCalledWith({ data: { companyId: 'tenant-a', ...proposal, keywords: 'synthetic', importance: 5 } });
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ companyId: 'tenant-a', userId: 'admin-a', entityId: 'memory-a' }), expect.any(Object), 1);
  });
  it('rejects missing confirmation, forged identity, wrong tenant and unauthorized users without writes', async () => {
    for (const body of [{ proposal }, { decision: 'approve', proposal, userId: 'attacker' }, { companyId: 'foreign', decision: 'approve', proposal }]) {
      expect((await call(body)).status).toBe(400);
    }
    mocks.role.mockRejectedValue(new Error('forbidden'));
    expect((await call({ decision: 'approve', proposal })).status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
});


it('corrects only a confirmed bank relationship of the authenticated company, with audit', async () => {
  mocks.findFirst.mockResolvedValue({ title: 'Fixture partner', content: 'Fixture partner: Supplier' });
  mocks.updateMany.mockResolvedValue({ count: 1 });
  const res = await PATCH(new NextRequest('http://localhost/api/ai-assistant/memory', { method:'PATCH', body: JSON.stringify({ id: 'fixture', relationship: 'Partner' }) }), { params: Promise.resolve({}) });
  expect(res.status).toBe(200);
  expect(mocks.updateMany).toHaveBeenCalledWith({ where: { id: 'fixture', companyId: 'tenant-a', type: 'confirmed_bank_relationship', content: 'Fixture partner: Supplier' }, data: { content: 'Fixture partner: Partner' } });
  expect(mocks.audit).toHaveBeenCalled();
});

it('does not modify a foreign or unrelated remembered relationship', async () => {
  mocks.findFirst.mockResolvedValue(null);
  const res = await PATCH(new NextRequest('http://localhost/api/ai-assistant/memory', { method:'PATCH', body: JSON.stringify({ id: 'foreign', relationship: 'Other' }) }), { params: Promise.resolve({}) });
  expect(res.status).toBe(404);
  expect(mocks.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'foreign', companyId: 'tenant-a', type: 'confirmed_bank_relationship' } }));
  expect(mocks.updateMany).not.toHaveBeenCalled();
  expect(mocks.audit).not.toHaveBeenCalled();
});

it('removes only the chosen remembered relationship, retaining tenant and type boundaries', async () => {
  mocks.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  const remove = (id: string) => DELETE(new NextRequest('http://localhost/api/ai-assistant/memory', { method:'DELETE', body: JSON.stringify({ id }) }), { params: Promise.resolve({}) });
  expect((await remove('fixture')).status).toBe(200);
  expect(mocks.deleteMany).toHaveBeenCalledWith({ where: { id: 'fixture', companyId: 'tenant-a', type: 'confirmed_bank_relationship' } });
  expect((await remove('foreign')).status).toBe(404);
  expect(mocks.audit).toHaveBeenCalledTimes(1);
  mocks.role.mockRejectedValue(new Error('forbidden'));
  expect((await remove('fixture')).status).toBe(403);
  expect(mocks.deleteMany).toHaveBeenCalledTimes(2);
});

it('registers a new relationship only once without overwriting an existing one', async () => {
  mocks.createMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  const body = { companyId: 'tenant-a', decision: 'approve', scope: 'bank_relationship', createOnly: true,
    proposal: { title: 'Fixture business', content: 'Fixture business: Supplier', type: 'fact', keywords: ['fixture'] } };
  expect((await call(body)).status).toBe(200);
  expect(mocks.createMany).toHaveBeenCalledWith({ data: [expect.objectContaining({ companyId: 'tenant-a', type: 'confirmed_bank_relationship', content: 'Fixture business: Supplier' })], skipDuplicates: true });
  expect((await call(body)).status).toBe(409);
  expect(mocks.audit).toHaveBeenCalledTimes(1);
  expect(mocks.updateMany).not.toHaveBeenCalled();
  expect((await call({ ...body, companyId: 'tenant-b' })).status).toBe(400);
  expect(mocks.createMany).toHaveBeenCalledTimes(2);
});