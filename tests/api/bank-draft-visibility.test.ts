import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as analyze } from '@/app/api/bank-rules/analyze-statement/route';
import { GET as listEntities } from '@/app/api/entity-context/route';
const m = vi.hoisted(() => ({
  bankStatement: vi.fn(), bankTransaction: vi.fn(), bankRule: vi.fn(), glAccount: vi.fn(), companyKnowledge: vi.fn(), entityContext: vi.fn(), memory: vi.fn(), list: vi.fn(), cluster: vi.fn(),
}));
vi.mock('@/lib/api-handler', () => ({ apiHandler: (handler: any) => handler }));
vi.mock('@/lib/context-storage', () => ({ requireCompanyContext: () => ({ companyId: 'company-a' }) }));
vi.mock('@/lib/module-entitlement-guard', () => ({ requireModuleEntitlement: vi.fn() }));
vi.mock('@/lib/rbac', () => ({ requireCompanyRole: vi.fn() }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/services/entity-context-crud-service', () => ({ listEntityContexts: m.list }));
vi.mock('@/lib/db', () => ({ db: {
  bankStatement: { findMany: m.bankStatement }, bankTransaction: { findMany: m.bankTransaction },
  bankRule: { findMany: m.bankRule }, glAccount: { findMany: m.glAccount }, companyKnowledge: { findMany: m.companyKnowledge }, entityContext: { findMany: m.entityContext }, systemMemory: { findMany: m.memory },
} }));
vi.mock('@/lib/services/assistant-conversation-memory', () => ({ readBankRelationships: async () => new Map(), confirmedBankRelationshipType: 'confirmed_bank_relationship' }));

vi.mock('@/lib/services/confirmed-identity-grouping', () => ({ clusterWithConfirmedIdentities: m.cluster }));
const statement = { id: 'statement', bankAccountId: 'bank-a', startDate: new Date('2025-01-01'), endDate: new Date('2025-01-31'), openingBalance: 0, closingBalance: 1, bankAccount: { accountName: 'Test bank', bankName: 'Test', currency: 'USD' } };
const movement = (id: string, amount: number, bank: string, extra = {}) => ({ id, date: new Date('2025-01-01'), description: 'TEST transfer ABC', amount, glAccountId: null, isIgnored: false, isReconciled: false, journalEntryId: null, status: 'posted', statement: { bankAccountId: bank, bankAccount: statement.bankAccount }, ...extra });
const rule = (id: string, isActive: boolean, account: string) => ({
  id, name: id, isActive, priority: 10, transactionDirection: 'debit', glAccountId: account, debitGlAccountId: account, creditGlAccountId: null,
  conditionType: 'starts_with', conditionValue: 'TEST transfer',
  conditions: [{ field: 'description', operator: 'starts_with', value: 'TEST transfer' }, { field: 'bankAccountId', operator: 'equals', value: 'bank-a' }],
});
beforeEach(() => {
  vi.clearAllMocks();
  m.cluster.mockReturnValue([]);
  m.bankStatement.mockResolvedValue([statement]); m.bankTransaction.mockResolvedValue([movement('match', -10,'bank-a'),movement('wrong-direction',10,'bank-a'),movement('wrong-bank',-10,'bank-b'),movement('assigned',-10,'bank-a',{glAccountId:'account-a'})]);
  m.bankRule.mockResolvedValue([rule('draft',false,'account-a')]);
  m.glAccount.mockResolvedValue([{ id:'account-a',code:'1234',name:'Example account',isActive:true }, { id:'account-b',code:'5678',name:'Active account',isActive:true }]);
  m.companyKnowledge.mockResolvedValue([]);
  m.entityContext.mockResolvedValue([]);
});
describe('read-only draft visibility', () => {
  it('displays a scoped draft match while preserving pending status and never assigning', async () => {
    const res = await analyze(new NextRequest('http://localhost/api/bank-rules/analyze-statement?all=1'));
    expect(res.status).toBe(200);
    const { results } = await res.json();
    expect(results[0]).toMatchObject({ state:'pending', draftRule:{id:'draft',accountCode:'1234'} });
    expect(results[0]).not.toHaveProperty('account');
    expect(results[1]).not.toHaveProperty('draftRule'); expect(results[2]).not.toHaveProperty('draftRule');
    expect(results[3]).toMatchObject({state:'categorized',accountCode:'1234'});
    expect(m.bankRule).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'company-a'}}));
  });
  it('does not allow draft priority over an active rule or display an ambiguous draft', async () => {
    m.bankRule.mockResolvedValueOnce([rule('draft',false,'account-a'),rule('active',true,'account-b')]);
    const active = await (await analyze(new NextRequest('http://localhost/api/bank-rules/analyze-statement?all=1'))).json();
    expect(active.results[0]).toMatchObject({state:'suggested',rule:'active',accountCode:'5678',account:'Active account'});
    expect(active.results[0]).not.toHaveProperty('draftRule');
    m.bankRule.mockResolvedValueOnce([rule('draft',false,'account-a'),rule('draft-two',false,'account-b')]);
    const ambiguous = await (await analyze(new NextRequest('http://localhost/api/bank-rules/analyze-statement?all=1'))).json();
    expect(ambiguous.results[0]).toMatchObject({state:'pending'});
    expect(ambiguous.results[0]).not.toHaveProperty('draftRule');
  });
  it('lists confirmed memories separately and only in the authenticated company', async () => {
    m.list.mockResolvedValue({data:[],pagination:{page:1,limit:20,total:0,totalPages:1}});
    m.memory.mockResolvedValue([{id:'memory',title:'Example',content:'Example: Supplier'}, {id:'bad',title:'Wrong',content:'Unverified'}]);
    const result = await (await listEntities(new NextRequest('http://localhost/api/entity-context?companyId=company-a&includeRemembered=1'))).json();
    expect(result.data).toEqual([]);
    expect(result.remembered).toEqual([{id:'memory',name:'Example',relationship:'Supplier'}]);
    expect(m.memory).toHaveBeenCalledWith(expect.objectContaining({where:{companyId:'company-a',type:'confirmed_bank_relationship'}}));
  });

  it('returns only saved rule and pending group counts using the same analysis, not pending transaction counts', async () => {
    m.cluster.mockReturnValue([
      { id: 'group-a', canonicalName: 'A', matchedTransactionIds: ['match', 'wrong-direction', 'wrong-bank'] },
      { id: 'group-b', canonicalName: 'B', matchedTransactionIds: ['assigned'] },
    ]);
    const response = await analyze(new NextRequest('http://localhost/api/bank-rules/analyze-statement?all=1&summary=1'));
    const summary = await response.json();
    expect(summary).toEqual({ rulesCreated: 1, pendingGroups: 1, totalGroups: 2 });
    const full = await (await analyze(new NextRequest('http://localhost/api/bank-rules/analyze-statement?all=1'))).json();
    expect(full.summary).toEqual(summary);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });
});

it('shows the separate known INDN participant without applying its unrelated transfer rule', async () => {
  m.bankTransaction.mockResolvedValue([movement('card',-100,'bank-a',{description:'DEMO CARD DES:ACH PMT ID:REF INDN:Fixture Partner CO ID:123'})]);
  m.cluster.mockReturnValue([{id:'demo',canonicalName:'DEMO CARD',matchedTransactionIds:['card']}]);
  m.entityContext.mockResolvedValue([{pattern:'fixture partner',role:'SOCIO',glAccountId:'account-a'}]);
  m.bankRule.mockResolvedValue([{...rule('partner',true,'account-a'),conditionType:'starts_with',conditionValue:'Zelle payment to Fixture Partner Conf#',conditions:[{field:'description',operator:'starts_with',value:'Zelle payment to Fixture Partner Conf#'}]}]);
  const json = await (await analyze(new NextRequest('http://localhost/api/bank-rules/analyze-statement?all=1'))).json();
  expect(json.results[0]).toMatchObject({state:'pending',participants:[{kind:'merchant',name:'DEMO CARD'},{kind:'indn',name:'Fixture Partner',roles:['SOCIO'],ruleCount:1,accounts:[{code:'1234'}]}]});
  expect(json.results[0]).not.toHaveProperty('account');
  expect(m.entityContext).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({companyId:'company-a'})}));
});

it('finds a chart reference and existing rule by the shortened search label, without assigning or grouping movements', async () => {
  m.bankTransaction.mockResolvedValue([movement('fixture', 80, 'bank-a', { description: 'FIXTURE 6795 DES:EDI PMT' })]);
  m.cluster.mockReturnValue([{ id: 'fixture-group', canonicalName: 'FIXTURE 6795', matchedTransactionIds: ['fixture'] }]);
  m.bankRule.mockResolvedValue([{ ...rule('existing', true, 'account-a'), conditionValue: 'FIXTURE',
    conditions: [{ field:'description', operator:'equals', value:'FIXTURE' }] }]);
  m.glAccount.mockResolvedValue([{ id:'account-a',code:'1234',name:'Service revenue \u00b7 FIXTURE',isActive:true },
    { id:'other',code:'9999',name:'Another FIXTURE',isActive:true }]);
  const json = await (await analyze(new NextRequest('http://localhost/api/bank-rules/analyze-statement?all=1'))).json();
  expect(json.results[0]).toMatchObject({ state: 'pending', entity: { name: 'FIXTURE 6795', evidence: { ruleCount: 1, accounts: [{code:'1234'}] } } });
  expect(json.results[0]).not.toHaveProperty('account');
});