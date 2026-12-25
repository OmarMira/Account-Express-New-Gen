import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const state = vi.hoisted(() => ({ audits: [] as Array<Record<string, unknown>>, userId: 'owner-1' as string | null, usable: true, hash: vi.fn(async () => 'synthetic-password-hash'), consume: vi.fn() }));
vi.mock('@/lib/api-handler', () => ({ apiHandler: (handler: unknown) => handler }));
vi.mock('@/lib/auth', () => ({ hashPassword: state.hash }));
vi.mock('@/lib/db', () => ({ db: {} }));
vi.mock('@/lib/sessions', () => ({ deleteAllUserSessions: async () => {} }));
vi.mock('@/lib/audit', () => ({ createAuditLogWithRetry: async (data: Record<string, unknown>) => { state.audits.push(data); } }));
vi.mock('@/lib/password-reset', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  findUsableResetToken: async () => state.usable ? { userId: 'owner-1' } : null,
  consumeResetToken: state.consume,
}));

const { POST } = await import('@/app/api/auth/reset-password/route');
function post() {
  return (POST as unknown as (req: NextRequest) => Promise<Response>)(new NextRequest('http://localhost/api/auth/reset-password', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: 'a'.repeat(64), password: 'StrongPass123!' }),
  }));
}
beforeEach(() => {
  state.audits = []; state.userId = 'owner-1'; state.usable = true;
  state.hash.mockClear(); state.consume.mockReset();
  state.consume.mockImplementation(async () => state.userId);
});
describe('password reset audit identity', () => {
  it('records the successfully reset account as an ID rather than an email', async () => {
    const response = await post();
    expect(response.status).toBe(200);
    expect(state.audits).toHaveLength(1);
    expect(state.audits[0]).toMatchObject({ action: 'PASSWORD_RESET_COMPLETED', userId: null, entityId: 'owner-1' });
    expect(JSON.parse(String(state.audits[0].details))).not.toHaveProperty('email');
    expect(JSON.stringify(state.audits)).not.toContain('a'.repeat(64));
  });
  it('rejects an unusable token before hashing or attempting consumption', async () => {
    state.usable = false;
    const response = await post();
    expect(response.status).toBe(400);
    expect(state.hash).not.toHaveBeenCalled();
    expect(state.consume).not.toHaveBeenCalled();
    expect(state.audits[0]).toMatchObject({ action: 'PASSWORD_RESET_REJECTED' });
  });
  it('continues to audit a token that becomes unusable after the precheck', async () => {
    state.userId = null;
    const response = await post();
    expect(response.status).toBe(400);
    expect(state.audits).toHaveLength(1);
    expect(state.hash).toHaveBeenCalledTimes(1);
    expect(state.consume).toHaveBeenCalledTimes(1);
    expect(state.audits[0].action).toBe('PASSWORD_RESET_REJECTED');
    expect(JSON.stringify(state.audits)).not.toContain('a'.repeat(64));
  });
});
