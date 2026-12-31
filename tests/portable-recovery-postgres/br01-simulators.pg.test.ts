// BR-01 disposable-cluster simulation comparison (user's controlled order).
// Synthetic data only; the dedicated runner provisions a throwaway loopback
// PostgreSQL container built from repository migrations. No production code is
// modified and the suites exercise the real handlers/services, not reimplemented
// engines. Mode identification is explicit per execution block (order §A) and
// the modern block activates the adapter mode only through the existing
// environment contract of src/lib/rule-engine/flag.ts.
import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';
import { createSession } from '@/lib/sessions';
import { db } from '@/lib/db';
import { POST as learningSimulateRoute } from '@/app/api/learning/rules/simulate/route';
import { POST as bankRulesSimulateRoute } from '@/app/api/bank-rules/simulate/route';
import { getEngineMode, isRuleEngineAdapterEnabled, isRuleEngineV2Enabled } from '@/lib/rule-engine/flag';
import { createTestBankStatement, createTestBankTransaction, createTestCompany, createTestCompanyMember, createTestGlAccount, createTestBankAccount, createTestUser } from '../helpers/factories';

type LearningSimulateResult = { success: boolean; matchCount: number; samples: Array<{ date: Date | string; amount: number; description: string; reference?: string | null }> };
type BankSimulateResult = { matchResult: { matchedRules: Array<{ rule: { id: string; name: string; priority: number }; txIds: string[] }>; transactions: Array<{ id: string; amount: number }>; totalCount: number; totalAmount: number; remaining: number;conflicts?:{transaction:{id:string};rules:{id:string}[]}[] }; readOnly: boolean; recordCreated: boolean };

const condition = (field: 'description' | 'bankAccountId', operator: string, value: string) => ({ field, operator, value });
const scaffold = async () => {
  const user = await createTestUser(`br01-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`);
  const company = await createTestCompany(`BR01 ${Date.now()}`);
  await createTestCompanyMember(user.id, company.id);
  const token = await createSession(user.id);
  const bankGl = await createTestGlAccount({ companyId: company.id, code: '9001', name: 'BR01 Cash', accountType: 'asset', normalBalance: 'debit' });
  const expenseGl = await createTestGlAccount({ companyId: company.id, code: '9002', name: 'BR01 Expense', accountType: 'expense', normalBalance: 'debit' });
  const incomeGl = await createTestGlAccount({ companyId: company.id, code: '9003', name: 'BR01 Income', accountType: 'revenue', normalBalance: 'credit' });
  const accountA = await createTestBankAccount(company.id, bankGl.id, 'BR01 Bank A');
  const accountB = await createTestBankAccount(company.id, bankGl.id, 'BR01 Bank B');
  const statementA = await createTestBankStatement(company.id, accountA.id);
  const statementB = await createTestBankStatement(company.id, accountB.id);
  return { user, company, token, bankGl, expenseGl, incomeGl, accountA, accountB, statementA, statementB };
};
const mode = () => ({ mode: getEngineMode(), adapter: isRuleEngineAdapterEnabled(), v2: isRuleEngineV2Enabled() });

afterEach(() => vi.unstubAllEnvs());

it('BR-01 legacy flag uses the canonical direction, bank scope, eligibility and conflict contract', async () => {
  // ── §A: mode identification — flags are under test control here. ──
  const resolvedMode = mode();
  expect(resolvedMode).toEqual({ mode: 'legacy', adapter: false, v2: false });
  const ctx = await scaffold();
  const seed = (statementId: string, date: string, description: string, amount: number) => createTestBankTransaction(ctx.company.id, statementId, { description, amount, date });

  // Derivable legacy-matched rows (contains 'BR01-X' AND |amount| > 10, base eligibility only).
  const base = await seed(ctx.statementA.id, '2026-07-01', 'BR01-X monthly service', -20);
  const debitB = await seed(ctx.statementB.id, '2026-07-01', 'BR01-X other account debit', -20);
  const creditA = await seed(ctx.statementA.id, '2026-07-01', 'BR01-X refund credit', 20);
  await seed(ctx.statementA.id, '2026-07-02', 'BR01-X boundary amount', -10);              // |amount| = 10 → legacy excludes
  const textControl = await seed(ctx.statementA.id, '2026-07-02', 'BR02 unrelated control text', -20);
  await seed(ctx.statementA.id, '2026-07-02', 'BR01-X dominated competitor', -20);
  const reconciled = await seed(ctx.statementA.id, '2026-07-03', 'BR01-X already reconciled', -20);
  const decided = await seed(ctx.statementA.id, '2026-07-03', 'BR01-X pending human decision', -20);
  const excludedByHash = await seed(ctx.statementA.id, '2026-07-03', 'BR01-X excluded control', -20);
  // Case 5 (legacy form): two SAME-priority claimants over disjoint 'BR01-TIE' rows
  // → the legacy contract resolves by the deterministic rule-ID ordinal.
  const tieShared1 = await seed(ctx.statementA.id, '2026-07-02', 'BR01-TIE contested claim one', -20);
  const tieShared2 = await seed(ctx.statementA.id, '2026-07-02', 'BR01-TIE contested claim two', -20);

  await db.bankTransaction.update({ where: { id: reconciled.id }, data: { isReconciled: true } });
  const governed = async (txId: string) => {
    const importHash = `br01-guard-${txId}`;
    await db.bankTransaction.update({ where: { id: txId }, data: { importHash } });
    await db.pendingApproval.create({ data: {
      companyId: ctx.company.id, action: 'ai_classification_proposal', status: 'pending', requestedBy: ctx.user.id,
      payload: { transactionId: importHash, deterministicResult: { matchedRuleId: null, glAccountId: null }, aiProposal: { glAccountId: ctx.expenseGl.id, confidence: 0.7 } },
    } });
  };
  await governed(decided.id);
  await governed(excludedByHash.id);

  // DB priority decides before any ID tie-break; scoped rules override only where
  // their lower priority beats the generic rule; the credit rule lower still.
  const genericLow = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 generic priority 1', conditionType: 'contains', conditionValue: 'BR01-X',
    transactionDirection: 'any', glAccountId: ctx.expenseGl.id, priority: 1, isActive: true,
    conditions: [condition('description', 'contains', 'BR01-X')],
  } });
  const scopedB = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 scoped B priority 0', conditionType: 'contains', conditionValue: 'BR01-X',
    transactionDirection: 'debit', glAccountId: ctx.incomeGl.id, priority: 0, isActive: true,
    conditions: [condition('description', 'contains', 'BR01-X'), condition('bankAccountId', 'equals', ctx.accountB.id)],
  } });
  const scopedA = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 scoped A priority 3', conditionType: 'contains', conditionValue: 'BR01-X',
    transactionDirection: 'debit', glAccountId: ctx.expenseGl.id, priority: 3, isActive: true,
    conditions: [condition('description', 'contains', 'BR01-X'), condition('bankAccountId', 'equals', ctx.accountA.id)],
  } });
  const creditRule = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 credit priority 0', conditionType: 'contains', conditionValue: 'refund credit',
    transactionDirection: 'credit', glAccountId: ctx.incomeGl.id, priority: 0, isActive: true,
    conditions: [condition('description', 'contains', 'refund credit')],
  } });
  // Case 5 pair: identical priority (1), only these two claim the BR01-TIE rows,
  // never colliding with BR01-X rows; distinct GL destinations.
  const goldTieOne = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 tie gold one', conditionType: 'contains', conditionValue: 'BR01-TIE',
    transactionDirection: 'any', glAccountId: ctx.expenseGl.id, priority: 1, isActive: true,
    conditions: [condition('description', 'contains', 'BR01-TIE')],
  } });
  const goldTieTwo = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 tie gold two', conditionType: 'contains', conditionValue: 'BR01-TIE',
    transactionDirection: 'any', glAccountId: ctx.incomeGl.id, priority: 1, isActive: true,
    conditions: [condition('description', 'contains', 'BR01-TIE')],
  } });
  const genericHigh = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 generic priority 9', conditionType: 'contains', conditionValue: 'BR01-X',
    transactionDirection: 'any', glAccountId: ctx.incomeGl.id, priority: 9, isActive: true,
    conditions: [condition('description', 'contains', 'BR01-X')],
  } });

  const unique=await db.bankRule.create({data:{companyId:ctx.company.id,name:'Unique permitted rule',conditionType:'contains',conditionValue:'BR02 unrelated control text',transactionDirection:'debit',glAccountId:ctx.expenseGl.id,debitGlAccountId:ctx.expenseGl.id,priority:10,isActive:true,conditions:[condition('description','contains','BR02 unrelated control text')]}});
  const persisted = (await db.bankRule.findMany({ where: { companyId: ctx.company.id } })).map(r => r.id).sort();
  expect(persisted).toEqual([genericLow.id, scopedB.id, scopedA.id, creditRule.id, goldTieOne.id, goldTieTwo.id, genericHigh.id,unique.id].sort());

  const bankRequest = new NextRequest(`http://localhost/api/bank-rules/simulate?companyId=${ctx.company.id}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${ctx.token}` }, body: JSON.stringify({}) });
  const bankResponse = await bankRulesSimulateRoute(bankRequest);
  expect(bankResponse.status).toBe(200);
  const bank = await bankResponse.json() as BankSimulateResult;
  expect(bank.readOnly).toBe(true);
  expect(bank.recordCreated).toBe(false);

  const learningRequest = new NextRequest('http://localhost/api/learning/rules/simulate', { method: 'POST', headers: { authorization: `Bearer ${ctx.token}`, 'content-type': 'application/json' }, body: JSON.stringify({ companyId: ctx.company.id,transactionDirection:'any', conditions: [
    { field: 'description', operator: 'contains', value: 'BR01-X' },
    { field: 'amount', operator: 'greater_than', value: '10' },
  ] }) });
  const learningResponse = await learningSimulateRoute(learningRequest, { params: Promise.resolve({}) });
  expect(learningResponse.status).toBe(200);
  const learning = await learningResponse.json() as LearningSimulateResult;
  expect(learning.success).toBe(true);

  // Draft preview is a single predicate, not productive application. It must
  // require direction, evaluate all criteria and exclude human-pending rows.
  expect(learning.matchCount).toBe(4);
  expect(learning.samples.map(x=>x.description).sort()).toEqual(['BR01-X monthly service','BR01-X other account debit','BR01-X refund credit','BR01-X dominated competitor'].sort());
  const scopeRequest=new NextRequest('http://localhost/api/learning/rules/simulate',{method:'POST',headers:{authorization:`Bearer ${ctx.token}`,'content-type':'application/json','x-company-id':ctx.company.id},body:JSON.stringify({transactionDirection:'debit',conditions:[{field:'description',operator:'contains',value:'BR01-X'},{field:'amount',operator:'greater_than',value:'10'},condition('bankAccountId','equals',ctx.accountA.id)]})});
  const scopeResponse=await learningSimulateRoute(scopeRequest,{params:Promise.resolve({})});expect(scopeResponse.status).toBe(200);expect((await scopeResponse.json()).matchCount).toBe(2);
  const conflicts=new Map((bank.matchResult.conflicts??[]).map(c=>[c.transaction.id,c.rules.map(r=>r.id).sort()]));
  expect(conflicts.get(base.id)).toEqual([genericLow.id,scopedA.id,genericHigh.id].sort());
  expect(conflicts.get(debitB.id)).toEqual([genericLow.id,scopedB.id,genericHigh.id].sort());
  expect(conflicts.get(creditA.id)).toEqual([genericLow.id,creditRule.id,genericHigh.id].sort());
  expect(conflicts.get(tieShared1.id)).toEqual([goldTieOne.id,goldTieTwo.id].sort());expect(conflicts.get(tieShared2.id)).toEqual([goldTieOne.id,goldTieTwo.id].sort());
  expect(conflicts.size).toBe(7);for(const excluded of [reconciled,decided,excludedByHash])expect(conflicts.has(excluded.id)).toBe(false);
  expect(bank.matchResult.transactions.map(t=>t.id)).toEqual([textControl.id]);expect(bank.matchResult.matchedRules.map(r=>r.rule.id)).toEqual([unique.id]);expect(bank.matchResult.totalCount).toBe(1);expect(bank.matchResult.totalAmount).toBe(-20);
  expect(await db.journalEntry.count({where:{companyId:ctx.company.id}})).toBe(0);expect(await db.ruleApplyRecord.count({where:{companyId:ctx.company.id}})).toBe(0);
});

it('BR-01 modern mode: genuine equal-condition ambiguity is not auto-adjudicated', async () => {
  // ── §A: activate the adapter mode only via its existing environment contract. ──
  vi.stubEnv('RULE_ENGINE_ADAPTER_ENABLED', '1');
  const resolvedMode = mode();
  expect(resolvedMode).toEqual({ mode: 'precedence', adapter: true, v2: false });

  const ctx = await scaffold();
  const seed = (statementId: string, date: string, description: string, amount: number) => createTestBankTransaction(ctx.company.id, statementId, { description, amount, date });
  const ambiguousOne = await seed(ctx.statementA.id, '2026-08-01', 'BR01-AMBIG shared token alpha', -20);
  const ambiguousTwo = await seed(ctx.statementA.id, '2026-08-01', 'BR01-AMBIG shared token beta', -20);
  const decidable = await seed(ctx.statementA.id, '2026-08-01', 'BR01-AMBIG unique decidable row', -30);

  // Two identical-condition rules: same operator/value, same priority, same
  // direction, equal specificity and match quality, different GL destinations.
  // No third rule claims the ambiguity markers; only these two apply.
  const conditionValue = 'BR01-AMBIG shared token';
  const ambigA = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 ambiguity alpha', conditionType: 'contains', conditionValue,
    transactionDirection: 'any', glAccountId: ctx.expenseGl.id, priority: 1, isActive: true,
    conditions: [condition('description', 'contains', conditionValue)],
  } });
  const ambigB = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 ambiguity beta', conditionType: 'contains', conditionValue,
    transactionDirection: 'any', glAccountId: ctx.incomeGl.id, priority: 1, isActive: true,
    conditions: [condition('description', 'contains', conditionValue)],
  } });
  const unique = await db.bankRule.create({ data: {
    companyId: ctx.company.id, name: 'BR01 decidable unique', conditionType: 'contains', conditionValue: 'unique decidable',
    transactionDirection: 'any', glAccountId: ctx.expenseGl.id, priority: 5, isActive: true,
    conditions: [condition('description', 'contains', 'unique decidable')],
  } });

  const bankRequest = new NextRequest(`http://localhost/api/bank-rules/simulate?companyId=${ctx.company.id}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${ctx.token}` }, body: JSON.stringify({}) });
  const bankResponse = await bankRulesSimulateRoute(bankRequest);
  expect(bankResponse.status).toBe(200);
  const bank = await bankResponse.json() as BankSimulateResult;
  expect(bank.readOnly).toBe(true);

  const judged = new Map<string, string[]>();
  for (const entry of bank.matchResult.matchedRules) for (const txId of entry.txIds) {
    judged.set(txId, [...judged.get(txId) ?? [], entry.rule.id]);
  }
  console.log('BR01_MODERN_UPLOADS', JSON.stringify({
    company: ctx.company.id, mode: resolvedMode,
    engine: { totalCount: bank.matchResult.totalCount, totals: bank.matchResult.totalAmount, remaining: bank.matchResult.remaining,
      winnerByTransaction: Object.fromEntries(judged),
      rules: bank.matchResult.matchedRules.map(entry => ({ id: entry.rule.id, name: entry.rule.name, priority: entry.rule.priority, txIds: entry.txIds.length })) },
  }));

  // Contract: equal tier/weight/priority with match-quality delta below the
  // 0.10 threshold is ambiguous → no automatic winner; the row stays out of the
  // forecast. The observable endpoint cannot expose the ambiguity list; that
  // observability limit is documented here, not asserted.
  expect(judged.get(ambiguousOne.id)).toBeUndefined();
  expect(judged.get(ambiguousTwo.id)).toBeUndefined();
  // Positive control: a row with a single claimant still gets its concrete winner.
  expect(judged.get(decidable.id)).toEqual([unique.id]);
  expect(bank.matchResult.totalCount).toBe(1);
  expect(bank.matchResult.transactions.map(tx => tx.id)).toEqual([decidable.id]);
});
