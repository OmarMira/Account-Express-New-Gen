import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
const mocks = vi.hoisted(() => ({
  role: vi.fn(), find: vi.fn(), create: vi.fn(), memberCreate: vi.fn(),
  audit: vi.fn(), hash: vi.fn(), list: vi.fn(),
}));
vi.mock('@/lib/api-handler', () => ({ apiHandler: (handler: unknown) => handler }));
vi.mock('@/lib/context-storage', () => ({
  requireCompanyContext: () => ({ userId: 'admin-a', companyId: 'tenant-a' }),
}));
vi.mock('@/lib/rbac', () => ({ requireCompanyRole: mocks.role }));
vi.mock('@/lib/audit', () => ({ createAuditLogWithRetry: (data: unknown) => mocks.audit({ data }) }));
vi.mock('@/lib/db', () => ({ db: {
  $transaction: async (fn: (tx: unknown) => unknown) => fn({ user: { create: mocks.create } }),
  user: { findUnique: mocks.find, create: mocks.create },
  companyMember: { create: mocks.memberCreate, findMany: mocks.list },
  auditLog: { create: mocks.audit },
} }));
vi.mock('@/lib/auth', () => ({ hashPassword: mocks.hash }));
import { GET, POST } from '@/app/api/users/route';

const ctx = { params: Promise.resolve({}) };
const body = {
  companyId: 'tenant-b', email: 'fixture@example.test', firstName: 'New', lastName: 'Person',
  password: 'fictional-password', role: 'employee',
};
function post(payload = body) {
  return POST(new NextRequest('http://localhost/api/users?companyId=tenant-b', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  }), ctx);
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.role.mockResolvedValue(undefined);
  mocks.find.mockResolvedValue(null);
  mocks.hash.mockResolvedValue('fictional-hash');
  mocks.create.mockResolvedValue({ id: 'new-id', email: body.email, firstName: 'New', lastName: 'Person', platformRole: 'user' });
  mocks.list.mockResolvedValue([]);
});
describe('separation of account creation and assignment', () => {
  it('does not attach or reveal an existing identity', async () => {
    mocks.find.mockResolvedValue({ id: 'foreign-id', firstName: 'Private Name', passwordHash: 'private-hash' });
    const res = await post();
    expect(res.status).toBe(409);
    const result = await res.json();
    expect(result.code).toBe('USER_ASSIGNMENT_REQUIRED');
    expect(JSON.stringify(result)).not.toMatch(/foreign-id|Private Name|private-hash/);
    expect(mocks.find).toHaveBeenCalledExactlyOnceWith({ where: { email: body.email }, select: { id: true } });
    expect(mocks.memberCreate).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
  it('handles a concurrent duplicate with the same generic response, without attaching membership', async () => {
    mocks.create.mockRejectedValue({ code: 'P2002' });
    const res = await post();
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe('USER_ASSIGNMENT_REQUIRED');
    expect(mocks.memberCreate).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
  it('creates only an unverified ordinary account in the authorized tenant', async () => {
    const res = await post();
    expect(res.status).toBe(201);
    expect(mocks.role).toHaveBeenCalledExactlyOnceWith('tenant-a', ['company_admin']);
    expect(mocks.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      data: expect.objectContaining({
        platformRole: 'user', emailVerifiedAt: null, legacyUser: false,
        companyMemberships: { create: { companyId: 'tenant-a', role: 'employee' } },
      }),
    }));
  });
  it('denies missing company authority before reading or creating any identity', async () => {
    mocks.role.mockRejectedValue(new Error('Denied'));
    await expect(post()).rejects.toThrow('Denied');
    expect(mocks.find).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it('rejects platform escalation and lists only the authorized tenant', async () => {
    const denied = await post({ ...body, role: 'super_admin' });
    expect(denied.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
    const list = await GET(new NextRequest('http://localhost/api/users?companyId=tenant-b'), ctx);
    expect(list.status).toBe(200);
    expect(mocks.list).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ where: { companyId: 'tenant-a' } }));
  });
});
