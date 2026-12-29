import { afterAll, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { createSession } from '@/lib/sessions';
import { GET as analyze } from '@/app/api/bank-rules/analyze-statement/route';
import { POST as interpret } from '@/app/api/learning/suggest-role/route';
import { createTestUser, createTestCompany, createTestCompanyMember, createTestGlAccount, createTestBankAccount,
  createTestBankStatement, createTestBankTransaction } from '../helpers/factories';

const provider = vi.hoisted(() => vi.fn());
vi.mock('@/lib/ai-config', () => ({ getAiConfig: async () => ({ apiKey: 'fixture-only', model: 'test-model', baseUrl: 'https://example.invalid/v1' }) }));
vi.mock('@/lib/security/safe-fetch', () => ({ safeFetch: provider }));

// This suite must run on the disposable database supplied by the isolated CI runner.
const url = new URL(process.env.DATABASE_URL ?? '');
if (!['127.0.0.1', 'localhost'].includes(url.hostname) || url.pathname !== '/accountexpress_test' || process.env.NODE_ENV !== 'test') {
  throw new Error('Statement relationship integration requires the dedicated test database');
}

it('reads actual statement rows, isolates companies and leaves accounting data unchanged', async () => {
  const make = async (tag: string) => {
    const user = await createTestUser(tag + '@example.invalid');
    const company = await createTestCompany(tag);
    await createTestCompanyMember(user.id, company.id);
    const token = await createSession(user.id);
    const gl = await createTestGlAccount({ companyId: company.id, code: '1010', name: 'Fixture bank' });
    const bank = await createTestBankAccount(company.id, gl.id);
    const statement = await createTestBankStatement(company.id, bank.id);
    return { company, token, bank, statement };
  };
  const a = await make('relationship-evidence-a');
  const b = await make('relationship-evidence-b');
  const first = await createTestBankTransaction(a.company.id, a.statement.id, {
    date: '2025-03-01', amount: -123.45, description: 'EXAMPLE FINANCE DES:ACH PMT ID:Secret123 INDN:PRIVATE PERSON' });
  const second = await createTestBankTransaction(a.company.id, a.statement.id, {
    date: '2025-03-02', amount: -45.67, description: 'EXAMPLE FINANCE DES:ACH PMT ID:Secret456' });
  const ignored = await createTestBankTransaction(a.company.id, a.statement.id, {
    date: '2025-03-03', amount: -30, description: 'EXAMPLE FINANCE ACH PMT' });
  await db.bankTransaction.update({ where: { id: ignored.id }, data: { isIgnored: true } });
  const foreign = await createTestBankTransaction(b.company.id, b.statement.id, {
    date: '2025-03-01', amount: 999, description: 'FOREIGN PRIVATE TRANSACTION' });
  const context = { params: Promise.resolve({}) };
  const req = (route: string, body?: unknown) =>
    new NextRequest('http://localhost' + route + (route.includes('?') ? '&' : '?') + 'companyId=' + a.company.id, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + a.token, 'Content-Type': 'application/json', 'x-locale': 'es' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  const read = await analyze(req('/api/bank-rules/analyze-statement?all=1'), context);
  expect(read.status).toBe(200);
  const { results } = await read.json();
  expect(results.map((row: { id: string }) => row.id)).toEqual(expect.arrayContaining([first.id, second.id, ignored.id]));
  expect(results.map((row: { id: string }) => row.id)).not.toContain(foreign.id);
  // Compare the complete serialized rows; Prisma Decimal objects have instance-local state.
  const snapshot = async () => JSON.stringify(await db.bankTransaction.findMany({ where: { statementId: a.statement.id }, orderBy: { id: 'asc' } }));
  const before = await snapshot();
  const counts = async () => Promise.all([
    db.bankRule.count({ where: { companyId: a.company.id } }),
    db.journalEntry.count({ where: { companyId: a.company.id } }),
    db.systemMemory.count({ where: { companyId: a.company.id } }),
    db.glAccount.count({ where: { companyId: a.company.id } }),
  ]);
  const beforeCounts = await counts();
  provider.mockResolvedValue(new Response(JSON.stringify({
    choices: [{ message: { content: JSON.stringify({ relationship: null, question: '¿Qué obligación se paga mediante estos débitos ACH?', interpretation: 'Los débitos ACH indican pagos salientes; el propósito exacto requiere confirmación.' }) } }],
  })));
  const body = { relationshipOnly: true, description: '', relationshipSelection: { observedName: 'EXAMPLE FINANCE', ids: [first.id, second.id] } };
  const good = await interpret(req('/api/learning/suggest-role', body), context);
  expect(good.status).toBe(200);
  expect(await good.json()).toMatchObject({ relationship: null, question: expect.any(String) });
  const payload = JSON.parse(String(provider.mock.calls[0]?.[1]?.body));
  expect(JSON.parse(payload.messages[1].content).bankEvidence).toMatchObject({
    total: 2, directionCounts: { debit: 2, credit: 0, zero: 0 }, channels: [{ kind: 'ach', count: 2 }], paymentCount: 2,
  });
  expect(JSON.stringify(payload)).not.toMatch(/EXAMPLE FINANCE|PRIVATE PERSON|Secret123|Secret456|123\.45|45\.67/);
  const question = '¿Qué obligación se paga mediante estos débitos ACH?';
  const clarification = 'Son pagos de saldos de tarjetas de crédito.';
  const history = [{ question, answer: clarification }];
  provider.mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: {
    content: JSON.stringify({ relationship: null, question, interpretation: 'Posible pago de tarjeta.' }),
  } }] })));
  const repeated = await interpret(req('/api/learning/suggest-role', { ...body,
    movementClarification: clarification, relationshipPreviousQuestion: question, relationshipHistory: history }), context);
  expect(repeated.status).toBe(409);
  expect(await repeated.json()).toEqual({ code: 'AI_RELATIONSHIP_REPEATED_QUESTION' });
  provider.mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: {
    content: JSON.stringify({ relationship: 'Tu empresa realiza pagos de saldo a la entidad emisora de tarjetas.', question: null }),
  } }] })));
  const proposal = await interpret(req('/api/learning/suggest-role', { ...body, relationshipHistory: history }), context);
  expect(proposal.status).toBe(200);
  expect(await proposal.json()).toMatchObject({ relationship: 'Tu empresa realiza pagos de saldo a la entidad emisora de tarjetas.', question: null });
  const retryPayload = JSON.parse(String(provider.mock.calls[2]?.[1]?.body));
  expect(JSON.parse(retryPayload.messages[1].content).answeredQuestions).toEqual(history);
  for (const id of [foreign.id, ignored.id]) {
    const refused = await interpret(req('/api/learning/suggest-role', { ...body, relationshipSelection: { ...body.relationshipSelection, ids: [first.id, id] } }), context);
    expect(refused.status).toBe(404);
  }
  expect(provider).toHaveBeenCalledTimes(3);
  expect(await snapshot()).toBe(before);
  expect(await counts()).toEqual(beforeCounts);
}, 30000);
afterAll(async () => { await db.$disconnect(); });
