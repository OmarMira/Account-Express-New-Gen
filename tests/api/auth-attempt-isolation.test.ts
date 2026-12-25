import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mocks = vi.hoisted(() => ({
  login: vi.fn(), session: vi.fn(), resend: vi.fn(), registration: vi.fn(),
}));
vi.mock('@/lib/db', () => ({ db: { rateLimit: {
  findMany: vi.fn().mockResolvedValue([]), upsert: vi.fn().mockResolvedValue({}),
} } }));
vi.mock('@/lib/api-handler', () => ({
  apiHandler: (handler: (request: NextRequest) => Promise<NextResponse>) =>
    async (request: NextRequest) => {
      try { return await handler(request); }
      catch { return NextResponse.json({ error: 'Denied' }, { status: 401 }); }
    },
}));
vi.mock('@/lib/services/auth.service', () => ({
  AuthService: { login: mocks.login },
  grantFirstAdminBootstrap: vi.fn(), setupTokenMatches: vi.fn(() => true),
}));
vi.mock('@/lib/identity/runtime', () => ({ createIdentityService: () => ({
  resendVerification: mocks.resend, requestRegistrationCode: mocks.registration,
}) }));
vi.mock('@/lib/sessions', () => ({ createSession: mocks.session }));
vi.mock('@/lib/identity/relay-transport', () => ({ reportInstalledActivation: vi.fn() }));
import { authRateLimiter } from '@/lib/rate-limiter';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as resend } from '@/app/api/auth/resend-verification/route';
import { POST as register } from '@/app/api/auth/register/route';

const EMAIL = 'fictional-account@example.test';
const ctx = { params: Promise.resolve({}) };
function request(path: string, body: object, ip?: string) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (ip) headers.set('x-forwarded-for', ip);
  return new NextRequest('http://localhost/api/auth/' + path, {
    method: 'POST', headers, body: JSON.stringify(body),
  });
}
const loginRequest = (ip?: string) => login(request('login', { email: EMAIL, password: 'wrong-fictional' }, ip), ctx);
beforeEach(() => {
  authRateLimiter.clear();
  vi.clearAllMocks();
  vi.stubEnv('CLIENT_IP_SOURCE', 'none');
  vi.stubEnv('BOOTSTRAP_SETUP_TOKEN', '');
  mocks.login.mockRejectedValue(new Error('Denied'));
  mocks.session.mockResolvedValue('fictional-session');
  mocks.resend.mockResolvedValue('neutral');
  mocks.registration.mockResolvedValue({ issued: false, delivered: false });
});
afterEach(() => { authRateLimiter.clear(); vi.unstubAllEnvs(); });

describe('password attempts and verification delivery are independent', () => {
  it('a neutral resend and registration cannot unlock the password failure bucket', async () => {
    for (let i = 0; i < 10; i++) expect((await loginRequest()).status).toBe(401);
    expect((await resend(request('resend-verification', { email: EMAIL }), ctx)).status).toBe(200);
    expect((await register(request('register', {
      email: EMAIL, password: 'Fictional123!', firstName: 'Test', lastName: 'Person',
      companyName: 'Fictional Company',
    }), ctx)).status).toBe(200);
    expect((await loginRequest()).status).toBe(429);
    expect(mocks.login).toHaveBeenCalledTimes(10);
  });
  it('counts every resend even with a neutral or failed response', async () => {
    mocks.resend.mockRejectedValueOnce(new Error('Delivery failed'));
    expect((await resend(request('resend-verification', { email: EMAIL }), ctx)).status).toBe(401);
    for (let i = 0; i < 9; i++) expect((await resend(request('resend-verification', { email: EMAIL.toUpperCase() }), ctx)).status).toBe(200);
    expect((await resend(request('resend-verification', { email: EMAIL }), ctx)).status).toBe(429);
    expect(mocks.resend).toHaveBeenCalledTimes(10);
    expect(authRateLimiter.check(null, EMAIL).success).toBe(true);
  });
  it('uses a per-IP resend budget independent of individual addresses', async () => {
    vi.stubEnv('CLIENT_IP_SOURCE', 'trusted-x-forwarded-for');
    for (let i = 0; i < 5; i++) expect((await resend(request('resend-verification', { email: 'f' + i + '@example.test' }, '203.0.113.1'), ctx)).status).toBe(200);
    expect((await resend(request('resend-verification', { email: EMAIL }, '203.0.113.1'), ctx)).status).toBe(429);
    expect(mocks.resend).toHaveBeenCalledTimes(5);
  });
  it('reserves the last password slot before asynchronous verification completes', async () => {
    for (let i = 0; i < 9; i++) expect((await loginRequest()).status).toBe(401);
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    mocks.login.mockImplementationOnce(async () => { await gate; throw new Error('Denied'); });
    const last = loginRequest();
    try {
      await vi.waitFor(() => expect(mocks.login).toHaveBeenCalledTimes(10));
      expect((await loginRequest()).status).toBe(429);
    } finally { release(); await last; }
    expect((await loginRequest()).status).toBe(429);
  });
  it('a correct login forgives email failures but retains prior IP failures', async () => {
    vi.stubEnv('CLIENT_IP_SOURCE', 'trusted-x-forwarded-for');
    const ip = '203.0.113.2';
    for (let i = 0; i < 4; i++) expect((await loginRequest(ip)).status).toBe(401);
    mocks.login.mockResolvedValueOnce({ user: { id: 'fictitious-user' }, companies: [] });
    expect((await loginRequest(ip)).status).toBe(200);
    expect((await loginRequest(ip)).status).toBe(401);
    expect((await loginRequest(ip)).status).toBe(429);
    expect(authRateLimiter.check(null, EMAIL).success).toBe(true);
  });
});
