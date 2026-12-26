import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { createSession } from '@/lib/sessions';
import { GET, PUT } from '@/app/api/settings/route';
import { companySettingsCache } from '@/lib/cache';
import { createTestCompany, createTestUser, clearDatabase } from '../helpers/factories';

const ctx = { params: Promise.resolve({}) };

async function fixture(role: 'company_admin' | 'employee' | 'viewer' = 'company_admin') {
  const user = await createTestUser('date-format-user@example.com');
  const a = await createTestCompany('Date Lab A');
  const b = await createTestCompany('Date Lab B');
  await db.companyMember.create({ data: { userId: user.id, companyId: a.id, role } });
  const token = await createSession(user.id);
  return { a, b, user, token };
}
function request(id: string, token: string, body?: unknown) {
  return new NextRequest('http://localhost/api/settings?companyId=' + id, {
    method: body === undefined ? 'GET' : 'PUT',
    headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json', 'x-company-id': id },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe('Company date format — real settings route', () => {
  beforeEach(async () => { await clearDatabase(); companySettingsCache.clear(); });
  afterEach(async () => { await clearDatabase(); companySettingsCache.clear(); });

  it('defaults to MDY, persists each allowed value, invalidates cache and isolates companies', async () => {
    const { a, b, user, token } = await fixture();
    await db.companyMember.create({ data: { userId: user.id, companyId: b.id, role: 'company_admin' } });
    expect(a.dateFormat).toBe('MDY');
    expect((await (await GET(request(a.id, token), ctx)).json()).company.dateFormat).toBe('MDY');
    for (const format of ['DMY', 'ISO', 'MDY'] as const) {
      const res = await PUT(request(a.id, token, { dateFormat: format }), ctx);
      expect(res.status).toBe(200);
      expect((await res.json()).company.dateFormat).toBe(format);
      expect((await (await GET(request(a.id, token), ctx)).json()).company.dateFormat).toBe(format);
    }
    expect((await PUT(request(b.id, token, { dateFormat: 'DMY' }), ctx)).status).toBe(200);
    expect((await db.company.findUniqueOrThrow({ where: { id: a.id } })).dateFormat).toBe('MDY');
    expect((await db.company.findUniqueOrThrow({ where: { id: b.id } })).dateFormat).toBe('DMY');
    expect((await db.company.findUniqueOrThrow({ where: { id: a.id } })).legalName).toBe(a.legalName);
    const audit = await db.auditLog.findMany({ where: { companyId: a.id, action: 'update_company_settings' } });
    expect(audit).toHaveLength(3);
    expect(audit.some((entry) => entry.details?.includes('DMY'))).toBe(true);
  });
  it.each(['INVALID', '', null, 5, { value: 'ISO' }])('rejects invalid format %j without write', async (value) => {
    const { a, token } = await fixture();
    expect((await PUT(request(a.id, token, { dateFormat: value }), ctx)).status).toBe(400);
    expect((await db.company.findUniqueOrThrow({ where: { id: a.id } })).dateFormat).toBe('MDY');
    expect(await db.auditLog.count({ where: { companyId: a.id, action: 'update_company_settings' } })).toBe(0);
  });
  it.each(['employee', 'viewer'] as const)('permits %s to read, not change', async (role) => {
    const { a, token } = await fixture(role);
    expect((await GET(request(a.id, token), ctx)).status).toBe(200);
    expect((await PUT(request(a.id, token, { dateFormat: 'DMY' }), ctx)).status).toBe(403);
    expect((await db.company.findUniqueOrThrow({ where: { id: a.id } })).dateFormat).toBe('MDY');
  });
  it('rejects an administrator of another company', async () => {
    const { b, token } = await fixture();
    expect((await PUT(request(b.id, token, { dateFormat: 'ISO' }), ctx)).status).toBe(403);
    expect((await db.company.findUniqueOrThrow({ where: { id: b.id } })).dateFormat).toBe('MDY');
  });
  it('preserves preference when old clients save unrelated settings', async () => {
    const { a, token } = await fixture();
    await PUT(request(a.id, token, { dateFormat: 'ISO' }), ctx);
    expect((await PUT(request(a.id, token, { legalName: 'Date Lab renamed' }), ctx)).status).toBe(200);
    expect((await db.company.findUniqueOrThrow({ where: { id: a.id } })).dateFormat).toBe('ISO');
  });
});
