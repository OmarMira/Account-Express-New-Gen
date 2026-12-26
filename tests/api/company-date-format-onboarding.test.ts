import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { createSession } from '@/lib/sessions';
import { POST } from '@/app/api/onboarding/complete/route';
import { GET as me } from '@/app/api/auth/me/route';
import { createTestCompany, createTestUser, clearDatabase } from '../helpers/factories';

const ctx = { params: Promise.resolve({}) };
async function fixture(role: 'company_admin' | 'viewer' = 'company_admin') {
  const user = await createTestUser('onboarding-date-format@example.com');
  const a = await createTestCompany('Onboarding Date A');
  const b = await createTestCompany('Onboarding Date B');
  for (const company of [a, b]) await db.companyMember.create({ data: { userId: user.id, companyId: company.id, role } });
  return { a, b, token: await createSession(user.id) };
}
function payload(legalName: string, format?: unknown) {
  return { legalName, currency: 'USD', fiscalYearStartMonth: 1, fiscalYearStartYear: 2026, periodType: 'CALENDAR', ...(format !== undefined && { dateFormat: format }) };
}
function req(id: string, token: string, body: unknown) {
  return new NextRequest('http://localhost/api/onboarding/complete?companyId=' + id, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'x-company-id': id },
    body: JSON.stringify(body),
  });
}

describe('date preference onboarding — actual API and PostgreSQL', () => {
  beforeEach(async () => { await clearDatabase(); });
  afterEach(async () => { await clearDatabase(); });

  it('persists different formats for companies and returns them on subsequent session hydration', async () => {
    const { a, b, token } = await fixture();
    const x = await POST(req(a.id, token, payload(a.legalName, 'DMY')), ctx);
    expect(x.status).toBe(200);
    expect((await x.json()).company.dateFormat).toBe('DMY');
    const y = await POST(req(b.id, token, payload(b.legalName, 'ISO')), ctx);
    expect(y.status).toBe(200);
    expect((await y.json()).company.dateFormat).toBe('ISO');
    const hydrated = await me(new NextRequest('http://localhost/api/auth/me', { headers: { Authorization: 'Bearer ' + token } }), ctx);
    expect(hydrated.status).toBe(200);
    const companies = (await hydrated.json()).companies;
    expect(companies.find((c: { id: string }) => c.id === a.id)).toMatchObject({ dateFormat: 'DMY', isOnboardingComplete: true });
    expect(companies.find((c: { id: string }) => c.id === b.id)).toMatchObject({ dateFormat: 'ISO', isOnboardingComplete: true });
    const period = async (id: string) => db.fiscalPeriod.findMany({where:{companyId:id}, orderBy:{startDate:'asc'}, select:{startDate:true,endDate:true}});
    expect(await period(a.id)).toHaveLength(12);
    expect(await period(a.id)).toEqual(await period(b.id));
  });

  it('older onboarding client does not overwrite a previously chosen date format', async () => {
    const { a, token } = await fixture();
    await db.company.update({ where: { id: a.id }, data: { dateFormat: 'ISO' } });
    const result = await POST(req(a.id, token, payload(a.legalName)), ctx);
    expect(result.status).toBe(200);
    expect((await db.company.findUniqueOrThrow({ where: { id: a.id } })).dateFormat).toBe('ISO');
  });

  it.each(['INVALID', null, 1])('rejects invalid format %j before creating periods', async (format) => {
    const { a, token } = await fixture();
    expect((await POST(req(a.id, token, payload(a.legalName, format)), ctx)).status).toBe(400);
    expect(await db.fiscalPeriod.count({where:{companyId:a.id}})).toBe(0);
    expect((await db.company.findUniqueOrThrow({where:{id:a.id}})).dateFormat).toBe('MDY');
  });

  it('does not let a viewer complete setup or write the preference', async () => {
    const { a, token } = await fixture('viewer');
    expect((await POST(req(a.id, token, payload(a.legalName, 'ISO')), ctx)).status).toBe(403);
    expect((await db.company.findUniqueOrThrow({where:{id:a.id}})).dateFormat).toBe('MDY');
  });
});
