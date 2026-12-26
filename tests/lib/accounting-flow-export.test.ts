import { describe, expect, it, vi } from 'vitest';
import { NextRequest, type NextResponse } from 'next/server';
import type { FlowTransaction } from '@/types/accounting-flow';
import { formatFlowToCSV } from '@/lib/accounting/export-formatter';

const { aggregate, findCompany } = vi.hoisted(() => ({
  aggregate: vi.fn(),
  findCompany: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ db: { company: { findUnique: findCompany } } }));
vi.mock('@/lib/api-handler', () => ({ apiHandler: (handler: (request: NextRequest) => Promise<NextResponse>) => handler }));
vi.mock('@/lib/context-storage', () => ({ requireCompanyContext: () => ({ userId: 'test-user', companyId: 'test-company' }) }));
vi.mock('@/lib/module-entitlement-guard', () => ({ requireModuleEntitlement: vi.fn() }));
vi.mock('@/lib/security/client-ip', () => ({ getClientIp: () => null }));
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn() } }));
vi.mock('@/lib/accounting/flow-aggregator', () => ({ aggregateAccountingFlow: aggregate }));

const transaction: FlowTransaction = {
  id: 'bt-test-1', date: '2026-01-15', description: 'Payment', account: 'Bank',
  accountCode: '1000', amount: -123.45, type: 'outflow', source: 'bank_transaction',
};

describe('Accounting flow CSV text protection', () => {
  it.each(['=1+1', '+1+1', '-1+1', '@SUM(1,2)', '\t=1+1', '\r=1+1'])(
    'neutralizes spreadsheet formula prefixes in every text cell: %j', (text) => {
      const csv = formatFlowToCSV([{ ...transaction, id: text, description: text, account: text, accountCode: text }], text);
      const cell = `"'${text}"`;
      expect(csv).toContain(`\n${cell},2026-01-15,${cell},${cell},${cell},-123.45,Salida,`);
      expect(csv.endsWith(`,${cell}`)).toBe(true);
    },
  );

  it('quotes commas and embedded quotes; retains signed numeric amounts and dates', () => {
    const csv = formatFlowToCSV([
      { ...transaction, description: 'Payment, "January"', accountCode: '001,02' },
      { ...transaction, id: 'jl-test-2', amount: 1.2, type: 'inflow', source: 'journal' },
    ], 'Test, Inc.');
    const rows = csv.split('\n');
    expect(rows[0]?.split(',')).toHaveLength(9);
    expect(rows[1]).toContain('"bt-test-1",2026-01-15,"Payment, ""January""","Bank","001,02",-123.45,Salida,');
    expect(rows[1]?.endsWith(',"Test, Inc."')).toBe(true);
    expect(rows[2]).toContain('"1000",1.20,Entrada,');
  });

  it('returns only the existing header if there are no transactions', () => {
    const csv = formatFlowToCSV([], 'Test');
    expect(csv.split('\n')).toHaveLength(1);
    expect(csv.split(',')).toHaveLength(9);
  });

  it('returns protected CSV from the actual export route with simulated data', async () => {
    findCompany.mockResolvedValue({ legalName: '=1+1' });
    aggregate.mockResolvedValue({ transactions: [{ ...transaction, description: '@SUM(1,2)', accountCode: '+1+1' }] });
    const { GET } = await import('@/app/api/accounting-flow/export/route');
    const response = await GET(new NextRequest('http://localhost/api/accounting-flow/export?startDate=2026-01-01&endDate=2026-01-31'));
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/csv');
    const body = await response.text();
    expect(body).toContain(`"'@SUM(1,2)","Bank","'+1+1",-123.45,Salida,`);
    expect(body.endsWith(`,"'=1+1"`)).toBe(true);
    expect(findCompany).toHaveBeenCalledWith({ where: { id: 'test-company' }, select: { legalName: true } });
  });
});
