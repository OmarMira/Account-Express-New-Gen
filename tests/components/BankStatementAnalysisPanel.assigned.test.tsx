// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BankStatementAnalysisPanel } from '@/components/spa/BankStatementAnalysisPanel';
import { EntityAccountGuidance } from '@/components/learning/EntityAccountGuidance';

vi.mock('@/store/language-store', () => ({
  useLanguageStore: (selector?: (value: any) => unknown) => {
    const value = { language: 'es', t: (key: string, values?: Record<string, number>) => {
      if (key.endsWith('.savedMovementCount')) return `${values?.count} assigned to:`;
      if (key.endsWith('.savedMovementOne')) return '1 assigned to:'
      return key;
    } };
    return selector ? selector(value) : value;
  },
}));
beforeEach(() => { window.localStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('collapses an assigned group without editing controls and keeps pending review available', async () => {
  const row = { date: '2025-01-01', amount: -10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank' };
  const entity = { id: 'saved-entity', name: 'Assigned entity', confirmedRole: 'SOCIO' };
  const fetchMock = vi.fn((url: string) => Promise.resolve({ ok: true, json: async () => url.includes('statementId=')
    ? { results: [
      { ...row, id: 'a', description: 'Recorded transfer one', state: 'categorized', accountCode: '3020-04', account: 'Example account', entity },
      { ...row, id: 'b', description: 'Recorded transfer two', state: 'categorized', accountCode: '3020-04', account: 'Example account', entity },
      { ...row, id: 'c', description: 'Review this movement', state: 'pending', entity: { id: 'pending-entity', name: 'Pending entity' } },
    ], balances: [], statementCount: 1, summary: { rulesCreated: 1, pendingGroups: 1, totalGroups: 2 } }
    : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-01-01', endDate: '2025-01-31' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const summary = await screen.findByTestId('statement-group-summary');
  expect(summary).toHaveTextContent('workflow.groupsProgress');
  expect(summary).toHaveTextContent('workflow.groupsPending');
  const group = (await screen.findByText('3020-04 · Example account', { selector: 'strong' })).closest('details')!;
  expect(group).not.toHaveAttribute('open');
  expect(within(group).getByText('bankRules.statementAnalysis.savedRole.SOCIO', { exact: false })).toBeInTheDocument();
  expect(within(group).queryByRole('checkbox', { hidden: true })).not.toBeInTheDocument();
  expect(within(group).queryByText('bankRules.statementAnalysis.suggestRule')).not.toBeInTheDocument();
  await user.click(within(group).getByText('3020-04 · Example account', { selector: 'strong' }));
  expect(group).toHaveAttribute('open');
  expect(within(group).getByText('Recorded transfer one')).toBeVisible();
  expect(within(group).getByText('Recorded transfer two')).toBeVisible();
  expect(screen.getByText('Review this movement')).toBeVisible();
  expect(screen.getByRole('button', { name: 'bankRules.statementAnalysis.suggestRule' })).toBeInTheDocument();
  expect(fetchMock.mock.calls).toHaveLength(2);
});

const ID = 'bankRules.statementAnalysis.';
function identityFixture(options: { name?: string; candidate?: any[]; failSearch?: boolean; failSave?: boolean; domain?: boolean; remembered?: string } = {}) {
  const name = options.name ?? 'Example Finance';
  const posts: Array<[string, any]> = [];
  let saves = 0;
  const rows = [
    { id: 'a', date: '2025-01-01', description: options.domain ? name + ' DES:EXAMPLEFINANCE.COM ID:SECRET123 INDN:Private Name CO' : name + ' DES:PMT ID:SECRET123 INDN:Private Name CO',
      amount: -100, currency: 'USD', bankAccount: 'Fixture bank', bankAccountId: 'bank', state: 'pending', entity: { id: 'entity', name, rememberedRelationship: options.remembered },
      participants: [{ kind: 'indn', name: 'Private Name', relationship: null, roles: [], ruleCount: 1, accounts: [{ code: '3040', name: 'Private account' }] }] },
  ];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') posts.push([url, JSON.parse(String(init.body))]);
    if (url.includes('public-business')) return { ok: !options.failSearch, json: async () => ({ candidates: options.candidate ?? [] }) };
    if (url.includes('/memory')) { saves++; return { ok: !options.failSave || saves > 1, json: async () => ({ status: 'SAVED' }) }; }
    return { ok: true, json: async () => url.includes('suggest-role') ? { question: 'What was paid?' }
      : url.includes('statementId=') ? { results: rows, balances: [], statementCount: 1 }
      : { statements: [{ id: 'one', accountName: 'Fixture bank', startDate: '2025-01-01', endDate: '2025-01-31' }] } };
  });
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  const mount = () => render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const open = async () => {
    const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
    await waitFor(() => expect(start).toBeEnabled());
    await user.click(start);
    await user.click(await screen.findByText(options.remembered ?? ID + 'relationshipTitle', { selector: 'summary span' }));
  };
  return { name, posts, user, mount, open };
}

it('asks first whether the entity is a person without showing bank facts or making a public request', async () => {
  const f = identityFixture({ name: 'Sample Person' });
  f.mount(); await f.open();
  const view = screen.getByTestId('entity-identification');
  expect(within(view).getByText(ID + 'identityKindQuestion')).toBeVisible();
  expect(view).not.toHaveTextContent('Private Name');
  expect(view).not.toHaveTextContent('Private account');
  expect(screen.queryByTestId('relationship-bank-evidence')).not.toBeInTheDocument();
  expect(f.posts).toEqual([]);
  await f.user.click(within(view).getByRole('button', { name: ID + 'identityPerson' }));
  const text = screen.getByRole('textbox', { name: ID + 'identityPersonQuestion' });
  await f.user.type(text, 'Contador de la empresa');
  expect(f.posts).toEqual([]);
  await f.user.click(screen.getByRole('button', { name: ID + 'relationshipConfirm' }));
  await screen.findByText('Contador de la empresa', { selector: 'summary span' });
  expect(f.posts).toEqual([['/api/ai-assistant/memory?companyId=fake', expect.objectContaining({ scope: 'bank_relationship', proposal: expect.objectContaining({ content: 'Sample Person: Contador de la empresa' }) })]]);
});

it.each([true, false])('confirms a public business identity directly with or without activity (%s)', async identityOnly => {
  const f = identityFixture({ domain: true, candidate: [{ name: 'North Cedar Finance', summary: identityOnly ? 'Identity only' : 'North Cedar Finance provides vehicle financing.', identityOnly, url: 'https://examplefinance.com/' }] });
  f.mount(); await f.open();
  expect(f.posts).toEqual([]);
  await f.user.click(screen.getByRole('button', { name: ID + 'identityCompany' }));
  expect(await screen.findByText(ID + 'identityCandidateQuestion')).toBeVisible();
  expect(screen.getByRole('link', { name: ID + 'publicLookupSource' })).toHaveAttribute('href', 'https://examplefinance.com/');
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(f.posts).toEqual([['/api/company-knowledge/public-business?source=entity&companyId=fake', { publicName: 'examplefinance.com', manual: true }]]);
  await f.user.click(screen.getByRole('button', { name: ID + 'identityYes' }));
  await screen.findByText('North Cedar Finance', { selector: 'summary span' });
  const saved = f.posts[1][1].proposal.content;
  expect(saved).toContain('Example Finance: Empresa identificada: North Cedar Finance');
  expect(saved.includes('Actividad:')).toBe(!identityOnly);
  expect(f.posts).toHaveLength(2);
  expect(JSON.stringify(f.posts[0])).not.toMatch(/SECRET123|Private Name/);
  await f.user.click(screen.getByRole('checkbox', { name: ID + 'selectMovement' }));
  await f.user.click(screen.getByRole('button', { name: ID + 'accountLookUp' }));
  expect(await screen.findByRole('textbox', { name: 'What was paid?' })).toBeVisible();
  expect(f.posts.at(-1)?.[1]).toMatchObject({ previewAccountOnly: true, previewRole: saved.split(': ').slice(1).join(': ') });
});

it.each(['missing','unavailable'])('asks for a concise company explanation after an empty/unavailable public lookup (%s)', async outcome => {
  const f = identityFixture({ failSearch: outcome === 'unavailable' });
  f.mount(); await f.open();
  await f.user.click(screen.getByRole('button', { name: ID + 'identityCompany' }));
  expect(await screen.findByText(ID + (outcome === 'missing' ? 'publicLookupNotFound' : 'publicLookupUnavailable'))).toBeVisible();
  const text = screen.getByRole('textbox', { name: ID + 'identityCompanyQuestion' });
  await f.user.type(text, 'Taller de reparacion de vehiculos');
  expect(f.posts).toHaveLength(1);
  await f.user.click(screen.getByRole('button', { name: ID + 'relationshipConfirm' }));
  await screen.findByText('Taller de reparacion de vehiculos', { selector: 'summary span' });
  expect(f.posts[1][1].proposal.content).toBe('Example Finance: Taller de reparacion de vehiculos');
});

it('never selects an ambiguous identity or remembers a rejected candidate', async () => {
  const f = identityFixture({ candidate: [
    { name: 'Cedar Finance', summary: 'Offers loans', url: 'https://cedarfinance.com/' },
    { name: 'Cedar Transport', summary: 'Provides transportation', url: 'https://cedartransport.com/' },
  ] });
  f.mount(); await f.open();
  await f.user.click(screen.getByRole('button', { name: ID + 'identityCompany' }));
  await f.user.click(await screen.findByRole('button', { name: 'Cedar Finance' }));
  await f.user.click(screen.getByRole('button', { name: ID + 'identityNo' }));
  expect(f.posts).toHaveLength(1);
  await f.user.click(screen.getByRole('button', { name: ID + 'identityUnknownName' }));
  await f.user.type(screen.getByRole('textbox', { name: ID + 'identityCompanyQuestion' }), 'Proveedor de materiales');
  await f.user.click(screen.getByRole('button', { name: ID + 'relationshipConfirm' }));
  expect(f.posts[1][1].proposal.content).toBe('Example Finance: Proveedor de materiales');
  expect(JSON.stringify(f.posts[1])).not.toContain('Cedar Finance');
});

it('preserves the typed answer after a failed save and retries only on another confirmation', async () => {
  const f = identityFixture({ failSave: true });
  f.mount(); await f.open();
  await f.user.click(screen.getByRole('button', { name: ID + 'identityPerson' }));
  const field = screen.getByRole('textbox', { name: ID + 'identityPersonQuestion' });
  await f.user.type(field, 'Cliente de la empresa');
  await f.user.click(screen.getByRole('button', { name: ID + 'relationshipConfirm' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(ID + 'identitySaveFailed');
  expect(field).toHaveValue('Cliente de la empresa');
  expect(f.posts).toHaveLength(1);
  await f.user.click(screen.getByRole('button', { name: ID + 'relationshipConfirm' }));
  await screen.findByText('Cliente de la empresa', { selector: 'summary span' });
  expect(f.posts).toHaveLength(2);
});

it('does not query or save when identity type selection is cancelled', async () => {
  const f = identityFixture();
  f.mount(); await f.open();
  await f.user.click(screen.getByRole('button', { name: ID + 'identityPerson' }));
  await f.user.click(screen.getByRole('button', { name: ID + 'identityBack' }));
  expect(screen.getByRole('button', { name: ID + 'identityCompany' })).toBeVisible();
  expect(f.posts).toEqual([]);
});


it('sends analysis answers with Enter without confirming or assigning anything', async () => {
  const body = vi.fn();
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => ({
    ok: true,
    json: async () => {
      if (url.includes('/api/learning/suggest-role')) {
        const sent = JSON.parse(String(init?.body));
        body(sent);
        if (sent.relationshipOnly) return sent.description.includes('Proveedor')
          ? { relationship: 'Proveedor de taller' }
          : sent.movementClarification
          ? { relationship: 'Socio dueño' }
          : { question: '¿Es dueño?' };
        if (sent.previewAnswer === 'Reintegro de taller') return {
          interpretation: 'Reintegro de gastos de taller', accountId: null, accountIssue: 'missing',
          subaccountProposal: { parent: { id: 'fixture-account' }, name: 'Reintegros de taller' },
        };
        return sent.previewAnswer ? {} : { question: '¿Para qué fue?' };
      }
      if (url.includes('statementId=')) return { results: [{
        id: 'tx', date: '2025-01-01', description: 'Transferencia de prueba', amount: -10, currency: 'USD',
        bankAccount: 'Example bank', bankAccountId: 'bank', state: 'pending', entity: { id: 'entity', name: 'Persona de prueba', confirmedIdentity: 'Persona de prueba' },
      }], balances: [], statementCount: 1 };
      return { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-01-01', endDate: '2025-01-31' }] };
    },
  }));
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{ id: 'fixture-account', code: '12', name: 'Reintegros', normalBalance: 'debit', accountType: 'asset', parentId: null },
    { id: 'reused-account', code: '12-01', name: 'International Reintegros de taller', normalBalance: 'debit', accountType: 'asset', parentId: 'fixture-account' },
    { id: 'conflict-account', code: '61-01', name: 'Reintegros de taller', normalBalance: 'debit', accountType: 'expense', parentId: null },
  ]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  await user.click(await screen.findByText('bankRules.statementAnalysis.relationshipTitle'));
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.identityPerson' }));
  const relationship = screen.getByRole('textbox', { name: 'bankRules.statementAnalysis.identityPersonQuestion' });
  await user.click(relationship);
  await user.keyboard('{Enter}');
  expect(body).not.toHaveBeenCalled();
  await user.keyboard('Socio dueno{Shift>}{Enter}{/Shift}de esta empresa');
  expect(body).not.toHaveBeenCalled();
  await user.keyboard('{Enter}{Enter}');
  await screen.findByText('Socio dueno de esta empresa', { selector: 'summary span' });
  const movement = screen.getByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  await user.click(movement);
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' }));
  const reply = await screen.findByRole('textbox', { name: '¿Para qué fue?' });
  await user.type(reply, 'Retiro de socio{Enter}{Enter}');
  await waitFor(() => expect(body).toHaveBeenCalledTimes(2));
  expect(body).toHaveBeenLastCalledWith(expect.objectContaining({ previewAccountOnly: true, previewAnswer: 'Retiro de socio' }));
  await screen.findByText('bankRules.statementAnalysis.accountNoMatch');
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' }));
  await screen.findByRole('textbox', { name: /fue/ });
  expect(body).toHaveBeenLastCalledWith(expect.objectContaining({ resetClarification: false, movementClarification: 'Retiro de socio' }));
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountStartOver' }));
  const retry = screen.getByRole('textbox', { name: 'bankRules.statementAnalysis.accountPurposeQuestion' });
  expect(retry).toHaveValue('');
  expect(movement).toBeChecked();
  expect(body).toHaveBeenCalledTimes(3);
  await user.type(retry, 'Reintegro de taller{Enter}');
  await waitFor(() => expect(body).toHaveBeenCalledTimes(4));
  expect(body).toHaveBeenLastCalledWith(expect.objectContaining({ previewRole: 'Socio dueno de esta empresa', movementClarification: 'Reintegro de taller' }));
  expect(await screen.findByText('bankRules.statementAnalysis.accountInterpretation')).toBeVisible();
  expect(screen.getByText('bankRules.statementAnalysis.accountPreviewMissing')).toBeVisible();
  expect(screen.getByText('bankRules.statementAnalysis.accountSubaccountProposal')).toBeVisible();
  await user.click(screen.getByTestId('create-subaccount-btn'));
  const duplicateReview = within(screen.getByTestId('subaccount-match-review'));
  expect(duplicateReview.getByText('12-01 - International Reintegros de taller')).toBeVisible();
  expect(duplicateReview.getByText('61-01 - Reintegros de taller')).toBeVisible();
  expect(screen.getByTestId('confirm-subaccount-btn')).toBeDisabled();
  expect(duplicateReview.getAllByRole('button', { name: 'learning.accountGuidance.matchReuse' })).toHaveLength(1);
  await user.click(duplicateReview.getByRole('button', { name: 'learning.accountGuidance.matchReuse' }));
  expect(screen.getByText(/(?:Selected account|Cuenta seleccionada): International Reintegros de taller/)).toBeVisible();
  expect(screen.queryByTestId('create-subaccount-btn')).not.toBeInTheDocument();
  expect(movement).toBeChecked();
  expect(fetchMock.mock.calls.filter(([, init]) => ['POST', 'PATCH', 'PUT', 'DELETE'].includes(init?.method ?? '')).map(([url]) => url))
    .toEqual([

      '/api/ai-assistant/memory?companyId=fake', // only the explicit Confirm click writes a fact
      ...Array(4).fill('/api/learning/suggest-role?companyId=fake'),
    ]);

  await user.click(screen.getByText('Socio dueno de esta empresa', { exact: true, selector: 'summary span' }));
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.identityEdit' }));
  const editRole = screen.getByRole('textbox', { name: 'bankRules.statementAnalysis.identityEdit' });
  await user.clear(editRole);
  await user.type(editRole, 'Proveedor de taller{Enter}');
  await screen.findByText('Proveedor de taller', { selector: 'summary span' });
  expect(movement).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' }));
  await waitFor(() => expect(body).toHaveBeenLastCalledWith(expect.objectContaining({
    previewRole: 'Proveedor de taller', movementClarification: 'Reintegro de taller',
  })));
});


it('warns immediately on selecting a mixed entity group and clears the warning when only similar rows remain', async () => {
  const base = { date: '2025-02-01', amount: -10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', state: 'pending', entity: { id: 'entity', name: 'Supplier company' } };
  const fetchMock = vi.fn(async (url: string) => ({ ok: true, json: async () => {
    if (url.includes('/api/learning/suggest-role')) return { question: '¿Para qué fue?' };
    if (url.includes('statementId=')) return { balances: [], statementCount: 1, results: [
      { ...base, id: 'first', description: 'Transfer to Supplier company for rent Conf# xy9321' },
      { ...base, id: 'second', amount: -50, description: 'Transfer to Supplier company for rent Conf# ab9322' },
      { ...base, id: 'different', description: 'Transfer to Other beneficiary for equipment Conf# az9313' },
    ] };
    return { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-02-01', endDate: '2025-02-28' }] };
  } }));
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const group = await screen.findByRole('checkbox', { name: 'bankRules.statementAnalysis.selectGroup' });
  const suggest = () => screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  const warning = 'bankRules.statementAnalysis.accountMixedSelection';
  expect(screen.queryByText(warning)).not.toBeInTheDocument();
  await user.click(group);
  expect(screen.getByText(warning)).toBeVisible();
  expect(suggest()).toBeDisabled();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  const rows = screen.getAllByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  const marked = () => rows.map(row => row.closest('li')?.hasAttribute('data-selection-conflict'));
  expect(marked()).toEqual([false, false, true]);
  expect(screen.getByText('bankRules.statementAnalysis.accountMixedTitle')).toBeVisible();
  await user.click(rows[0]!);
  expect(marked()).toEqual([false, true, true]);
  await user.click(rows[0]!);
  await user.click(rows[2]!);
  expect(marked()).toEqual([false, false, false]);
  expect(screen.queryByText(warning)).not.toBeInTheDocument();
  expect(rows[0]).toBeChecked();
  expect(rows[1]).toBeChecked();
  expect(suggest()).toBeEnabled();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  await user.click(suggest());
  expect(await screen.findByRole('textbox', { name: '¿Para qué fue?' })).toBeVisible();
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it('shows the remembered relationship at reopening and lets the user edit it', async () => {
  const relation = 'Empresa de los mismos socios';
  const fetchMock = vi.fn(async (url: string) => ({
    ok: true, json: async () => url.includes('statementId=') ? { results: [{
      id: 'pending-1', date: '2025-01-01', description: 'Transferencia', amount: -10, currency: 'USD',
      bankAccount: 'Example bank', bankAccountId: 'bank', state: 'pending',
      entity: { id: 'entity', name: 'Empresa de prueba', rememberedRelationship: relation },
    }], balances: [], statementCount: 1 } : {
      statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-01-01', endDate: '2025-01-31' }],
    },
  }));
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const saved = (await screen.findAllByText(relation)).find(node => node.closest('summary'))!;
  expect(saved).toBeVisible();
  await user.click(saved);
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.identityEdit' }));
  const input = screen.getByRole('textbox', { name: 'bankRules.statementAnalysis.identityEdit' });
  expect(input).toHaveValue(relation);
  await user.type(input, ' vinculada');
  expect(input).toHaveValue(relation + ' vinculada');
  expect(saved).toHaveTextContent(relation);
  expect(fetchMock.mock.calls).toHaveLength(2);
});

it('keeps the one pending row above the collapsed assigned history in the same entity', async () => {
  const entity = { id: 'mixed', name: 'Example entity', confirmedRole: 'SOCIO' };
  const row = { date: '2025-09-02', amount: -4000, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', entity };
  const saved = Array.from({ length: 23 }, (_, i) => ({
    ...row, id: 'saved-' + i, description: 'Saved movement ' + i, state: 'categorized',
    account: 'Existing investment', accountCode: '1200-01',
  }));
  const fetchMock = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('statementId=')
    ? { results: [...saved, { ...row, id: 'pending', description: 'Cuota casa', state: 'pending' }], balances: [], statementCount: 1 }
    : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-09-01', endDate: '2025-09-30' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const pending = await screen.findByText('Cuota casa');
  const details = screen.getByText('bankRules.statementAnalysis.savedAssignmentDetail').closest('details')!;
  expect(pending).toBeVisible();
  expect(details).not.toHaveAttribute('open');
  expect(pending.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getAllByRole('button', { name: 'bankRules.statementAnalysis.assign' })).toHaveLength(1);
  await user.click(screen.getByRole('checkbox', { name: 'bankRules.statementAnalysis.selectGroup' }));
  expect(screen.getByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' })).toBeChecked();
  expect(screen.queryByText('bankRules.statementAnalysis.accountMixedSelection')).not.toBeInTheDocument();
  await user.click(within(details).getByText('bankRules.statementAnalysis.savedAssignmentDetail'));
  expect(details).toHaveAttribute('open');
  expect(within(details).getAllByRole('listitem')).toHaveLength(23);
  expect(within(details).getByText('Saved movement 0')).toBeVisible();
  expect(within(details).queryByRole('button')).not.toBeInTheDocument();
  expect(within(details).queryByRole('checkbox')).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('shows both accounts in the collapsed header and keeps the transaction detail below', async () => {
  const row = { date: '2025-01-01', amount: -10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', state: 'categorized', entity: { id: 'entity', name: 'Example group' } };
  const fetchMock = vi.fn((url: string) => Promise.resolve({ ok: true, json: async () => url.includes('statementId=')
    ? { results: [
      { ...row, id: 'a', description: 'First transfer', accountCode: '1200-11', account: 'Investment' },
      { ...row, id: 'b', description: 'Second transfer', accountCode: '1200-11-01', account: 'Property contribution' },
      { ...row, id: 'c', description: 'Third transfer', accountCode: '1200-11', account: 'Investment' },
    ], balances: [], statementCount: 1 }
    : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-01-01', endDate: '2025-01-31' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const heading = await screen.findByText('Example group (3)');
  const summary = heading.closest('summary')!;
  const group = summary.closest('details')!;
  expect(group).not.toHaveAttribute('open');
  const breakdown = within(summary).getByLabelText('bankRules.statementAnalysis.savedByAccount');
  expect(breakdown).toBeVisible();
  expect(within(breakdown).getByText('2 assigned to:').parentElement).toHaveTextContent('1200-11 · Investment');
  expect(within(breakdown).getByText('1 assigned to:').parentElement).toHaveTextContent('1200-11-01 · Property contribution');
  expect(within(group).getByText('First transfer')).not.toBeVisible();
  await user.click(heading);
  expect(within(group).getAllByLabelText('bankRules.statementAnalysis.savedByAccount')).toHaveLength(1);
  expect(within(group).getAllByText(/^(First|Second|Third) transfer$/).map(row => row.textContent))
    .toEqual(['First transfer', 'Second transfer', 'Third transfer']);
  expect(within(group).queryByRole('checkbox')).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it.each(['ACH', 'EDI', 'FINANCING'] as const)('suggests a scoped draft for %s payments with different IDs without mixing named parties', async (format) => {
  const base = { date: '2025-02-01', amount: -10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', state: 'pending', entity: { id: 'entity', name: 'EXAMPLE CARDS' } };
  const prefix = format === 'ACH' ? 'EXAMPLE CARDS DES:ACH PMT ID:' : format === 'EDI' ? 'EXAMPLE CARDS 6795 DES:EDI PAYMNT ID:' : 'EXAMPLE CARDS DES:AUTO FINAN ID:';
  if (format === 'EDI') base.amount = 10;
  const description = (reference: string, party: string) => prefix + reference + ' INDN:' + party + (format === 'ACH' ? ' CO ID:812 CCD' : format === 'FINANCING' ? ' CO' : '');
  const results = [
    { ...base, id: 'a', description: description('65432', 'JANE SAMPLE') },
    { ...base, id: 'b', description: description(format === 'EDI' ? 'ABCDEF' : '12345', 'JANE SAMPLE') },
    { ...base, id: 'c', description: description('56789', 'JANE SAMPLE JR') },
  ];
  let ruleSaved = false;
  const fetchMock = vi.fn(async (url: string) => ({
    ok: true,
    json: async () => url.includes('statementId=') ? { results: ruleSaved ? results.map(row => row.id === "c" ? row : { ...row, state: "suggested", account: "Card payments", accountCode: "3010-01", rule: "Saved rule" }) : results, balances: [], statementCount: 1 }
      : url.includes('/api/learning/suggest-role') ? { accountId: 'card-account' }
      : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-02-01', endDate: '2025-02-28' }] },
  }));
  vi.stubGlobal('fetch', fetchMock);
  const onSuggestRule = vi.fn();
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{ id: 'card-account', code: '3010-01', name: 'Card payments', normalBalance: format === 'EDI' ? 'credit' : 'debit', accountType: 'equity', parentId: null }]} onClose={() => {}} onSuggestRule={onSuggestRule} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const rows = await screen.findAllByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  await user.click(rows[0]!);
  await user.click(rows[1]!);
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' }));
  const buttons = screen.getAllByRole('button', { name: 'bankRules.statementAnalysis.assign' });
  await waitFor(() => expect(buttons[0]).toBeEnabled());
  await user.click(buttons[0]!);
  await user.click(buttons[1]!);
  const suggest = screen.getByRole('button', { name: 'bankRules.statementAnalysis.suggestRule' });
  expect(suggest).toBeEnabled();
  await user.click(suggest);
  expect(onSuggestRule).toHaveBeenCalledOnce();
  expect(onSuggestRule).toHaveBeenCalledWith(expect.objectContaining({
    conditionType: 'starts_with', conditionValue: prefix,
    requiredDescription: format === 'ACH' ? 'INDN:JANE SAMPLE CO ID:' : format === 'FINANCING' ? 'INDN:JANE SAMPLE CO' : 'INDN:JANE SAMPLE',
    ...(format !== 'ACH' ? { requiredDescriptionOperator: 'ends_with' } : {}),
    exampleCount: 2, direction: format === 'EDI' ? 'credit' : 'debit', bankAccountId: 'bank',
    account: expect.objectContaining({ id: 'card-account' }),
  }), expect.any(Function));
  const draft = onSuggestRule.mock.calls[0]![0];
  expect(results.filter(row => row.description.startsWith(draft.conditionValue) &&
    (draft.requiredDescriptionOperator === 'ends_with' ? row.description.endsWith(draft.requiredDescription)
      : row.description.includes(draft.requiredDescription))).map(row => row.id)).toEqual(['a', 'b']);
  expect(suggest).toBeVisible();
  expect(screen.queryByTestId('rule-summary-toggle')).not.toBeInTheDocument();
  const { act } = await import('@testing-library/react');
  ruleSaved = true;
  act(() => onSuggestRule.mock.calls[0]![1]());
  const summary = await screen.findByTestId('rule-summary-toggle');
  await waitFor(() => expect(screen.getByTestId('rule-matched-count')).toHaveTextContent('ruleMatchedCount'));
  await waitFor(() => expect(screen.getByTestId('rule-pending-count')).toHaveTextContent('rulePendingOne'));
  await waitFor(() => expect(screen.getAllByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' })).toHaveLength(1));
  expect(summary).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByText(results[2]!.description)).toBeVisible();
  expect(screen.getByTestId('rule-destination-summary')).toHaveTextContent('3010-01 · Card payments');
  expect(screen.queryByText('EXAMPLE CARDS (3)', { exact: true })).not.toBeInTheDocument();
  expect(within(screen.getByTestId('rule-entity-header')).getByText('EXAMPLE CARDS', { exact: true })).toBeVisible();
  expect(within(screen.getByTestId('rule-entity-header')).getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' })).toBeVisible();
  expect(within(screen.getByTestId('rule-entity-header')).getByRole('button', { name: 'bankRules.statementAnalysis.suggestRule' })).toBeVisible();
  expect(within(screen.getByTestId('rule-entity-header')).queryByTestId('rule-destination-summary')).not.toBeInTheDocument();
  expect(within(screen.getByTestId('rule-entity-header')).getByText('bankRules.statementAnalysis.relationshipTitle')).toBeVisible();
  expect(screen.queryByRole('checkbox', { name: 'bankRules.statementAnalysis.selectGroup' })).not.toBeInTheDocument();
  await user.click(summary);
  expect(summary).toHaveAttribute('aria-expanded', 'true');
  const expandedRows = screen.getAllByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  expect(expandedRows).toHaveLength(3);
  expect(screen.getAllByTestId('rule-row-account')).toHaveLength(2);
  expect(screen.getAllByTestId('rule-row-account')[0]).toHaveTextContent('3010-01 · Card payments');
  expect(expandedRows.every(row => !(row as HTMLInputElement).checked)).toBe(true);
  await user.click(expandedRows[0]!);
  expect(screen.getByRole('button', { name: 'bankRules.statementAnalysis.suggestRule' })).toBeDisabled();
  expect(fetchMock).toHaveBeenCalledTimes(4);
});
it.each(['AI_NOT_CONFIGURED', 'AI_PROVIDER_RATE_LIMITED'] as const)('offers AI configuration only for missing configuration and preserves the relationship draft (%s)', async (code) => {
  const calls: string[] = [];
  const fetchMock = vi.fn(async (url: string) => {
    calls.push(url);
    if (url.includes('/api/learning/suggest-role')) return { ok: false, json: async () => ({ code }) };
    if (url === '/api/config/ai') return { ok: true, json: async () => ({ isSaved: false, profiles: [] }) };
    return { ok: true, json: async () => url.includes('statementId=')
      ? { results: [{ id: 'row', date: '2025-01-01', description: 'Test', amount: -10, currency: 'USD', bankAccount: 'Test bank', bankAccountId: 'bank', state: 'pending',
        entity: { id: 'entity', name: 'Test entity', confirmedIdentity: 'Test entity' } }], balances: [], statementCount: 1 }
      : { statements: [{ id: 'one', accountName: 'Test bank', startDate: '2025-01-01', endDate: '2025-01-31' }] } };
  });
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  await user.click(screen.getByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' }));
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' }));
  const warning = await screen.findByText(code === 'AI_NOT_CONFIGURED' ? 'bankRules.statementAnalysis.relationshipUnavailable' : 'bankRules.statementAnalysis.relationshipRateLimited');
  const label = 'bankRules.statementAnalysis.relationshipConfigureAi';
  if (code === 'AI_NOT_CONFIGURED') {
    expect(warning).toHaveTextContent('bankRules.statementAnalysis.relationshipUnavailable');
    await user.click(within(warning).getByRole('button', { name: label }));
    const dialog = await screen.findByRole('dialog', { name: 'settings.aiConfigTab' });
    await waitFor(() => expect(calls).toContain('/api/config/ai'));
    expect(dialog).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  } else {
    expect(warning).toHaveTextContent('bankRules.statementAnalysis.relationshipRateLimited');
    expect(within(warning).queryByRole('button', { name: label })).not.toBeInTheDocument();
  }

  expect(calls.filter(url => url.includes('/api/learning/suggest-role'))).toHaveLength(1);
});

it('shows draft matches as not applied and keeps the group expandable rather than claiming assignment', async () => {
  const draftRule = { id: 'draft', name: 'Draft rule', account: 'Test account', accountCode: '1234' };
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('statementId=')
    ? { results: [{ id: 'row', date: '2025-01-01', description: 'Example pending transfer', amount: -10, currency: 'USD', bankAccount: 'Test bank', bankAccountId: 'bank', state: 'pending', draftRule, entity: { id: 'entity', name: 'Example entity', rememberedRelationship: 'Tu empresa tiene un socio.' } }], balances: [], statementCount: 1 }
    : { statements: [{ id: 'one', accountName: 'Test bank', startDate: '2025-01-01', endDate: '2025-01-31' }] } })));
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const group = await screen.findByTestId('rule-summary-toggle');
  expect(group).toHaveAttribute('aria-expanded', 'false');
  expect(group).toHaveTextContent('ruleDraftMatchedOne');
  expect(screen.getByTestId('rule-destination-summary')).toHaveTextContent('1234 · Test account');
  expect(within(screen.getByTestId('rule-entity-header')).getByText('Socio', { exact: true, selector: 'summary span' })).toHaveAttribute('title', 'Tu empresa tiene un socio.');
  expect(screen.queryByText('bankRules.statementAnalysis.savedAssignment')).not.toBeInTheDocument();
  await user.click(group);
  expect(screen.getByTestId('rule-summary-toggle')).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('Example pending transfer', { exact: false })).toBeVisible();
  expect(screen.getByTestId('rule-row-account')).toHaveTextContent('1234 · Test account');
  expect(screen.getByTestId('rule-row-account')).toHaveTextContent('ruleAccountNotApplied');
  expect(screen.getByRole('button', { name: 'bankRules.statementAnalysis.assign' })).toBeDisabled();
});

it('navigates one real account level at a time and creates only under the explicitly chosen mother', async () => {
  const base = { accountType: 'equity', normalBalance: 'debit' };
  const accounts = [
    { ...base, id: 'root', code: 'D', name: 'Retiros de socios', parentId: null },
    { ...base, id: 'a', code: 'D-01', name: 'Dana Flores', parentId: 'root' },
    { ...base, id: 'b', code: 'D-02', name: 'Robin Jara', parentId: 'root' },
    { ...base, id: 'nested', code: 'D-01-01', name: 'Pagos personales', parentId: 'a' },
  ];
  const calls = vi.fn(async (_url: string, _init: RequestInit) => ({ ok: true, json: async () => ({ account: { ...base, id: 'new', code: 'D-03', name: 'Nueva persona', parentId: 'root' } }) }));
  vi.stubGlobal('fetch', calls);
  const user = userEvent.setup();
  render(<EntityAccountGuidance companyId="fake" accounts={accounts} selectedCode="D" locale="es" rentReceipt={false}
    clarification="" suggestedSubaccountName="Nueva persona" onClarify={() => {}} onSelect={() => {}} onCreated={() => {}} onBusyChange={() => {}}
    t={(key, params) => key.endsWith(".createSubaccountNote") ? `Se creará la cuenta ${params?.code} · ${params?.name}` : key} confirmCreateInChart restrictToSuggestion allowSuggestedBreakdown />);
  expect(screen.queryByTestId('existing-subaccounts-list')).not.toBeInTheDocument();
  expect(screen.queryByTestId('subaccount-parent-tree')).not.toBeInTheDocument();
  await user.click(screen.getByTestId('create-subaccount-btn'));
  const tree = () => within(screen.getByTestId('subaccount-parent-tree'));
  expect(tree().getByTestId('subaccount-current-parent')).toHaveTextContent('D · Retiros de socios');
  expect(screen.getByText('Se creará la cuenta D-03 · Nueva persona')).toBeVisible();
  expect(screen.getByText('Se creará la cuenta D-03 · Nueva persona').tagName).toBe('STRONG');
  await user.clear(screen.getByTestId('subaccount-name'));
  await user.type(screen.getByTestId('subaccount-name'), 'Nombre editado');
  expect(screen.getByText('Se creará la cuenta D-03 · Nombre editado')).toBeVisible();
  await user.clear(screen.getByTestId('subaccount-name'));
  await user.type(screen.getByTestId('subaccount-name'), 'Nueva persona');
  expect(tree().getAllByTestId('subaccount-child-option')).toHaveLength(2);
  expect(tree().queryByText('D-01-01 · Pagos personales')).not.toBeInTheDocument();
  await user.click(tree().getByText('D-01 · Dana Flores'));
  expect(tree().getByTestId('subaccount-current-parent')).toHaveTextContent('D-01 · Dana Flores');
  expect(tree().getByText('D-01-01 · Pagos personales')).toBeVisible();
  expect(tree().getByTestId('subaccount-parent-back')).toHaveTextContent('D · Retiros de socios');
  expect(tree().queryByText('D-02 · Robin Jara')).not.toBeInTheDocument();
  await user.click(tree().getByText('D-01-01 · Pagos personales'));
  expect(tree().queryByTestId('subaccount-direct-children')).not.toBeInTheDocument();
  await user.click(tree().getByTestId('subaccount-parent-back'));
  await user.click(tree().getByTestId('subaccount-parent-back'));
  expect(calls).not.toHaveBeenCalled();
  await user.click(screen.getByTestId('confirm-subaccount-btn'));
  expect(calls).toHaveBeenCalledOnce();
  expect(JSON.parse(String(calls.mock.calls[0][1].body))).toMatchObject({ parentId: 'root', code: 'D-03', name: 'Nueva persona' });
});
it('allows a single uncovered transaction to get account guidance and prepare a specific rule', async () => {
  const base = { date: '2025-02-01', amount: -10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', entity: { id: 'entity', name: 'Example LLC', rememberedRelationship: 'Tu empresa comparte los mismos socios con la entidad.' } };
  const results = [{ ...base, id: 'covered', description: 'Zelle payment to Example LLC Conf# old123', state: 'suggested', account: 'Old destination', accountCode: 'A-01', rule: 'Existing rule' },
    { ...base, id: 'uncovered', description: 'Zelle payment to Example LLC for "Special installment"; Conf# new456', state: 'pending' }];
  const fetchMock = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('statementId=')
    ? { results, balances: [], statementCount: 1 } : url.includes('/api/learning/suggest-role') ? { accountId: 'new-account' }
      : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-02-01', endDate: '2025-02-28' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const suggestRule = vi.fn();
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{ id: 'new-account', code: 'A-02', name: 'New destination', normalBalance: 'debit', accountType: 'asset', parentId: null }]} onClose={() => {}} onSuggestRule={suggestRule} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const checkbox = await screen.findByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  expect(screen.getByText('bankRules.statementAnalysis.selectPendingHint')).toBeVisible();
  expect(within(screen.getByTestId('rule-entity-header')).getByText('bankRules.statementAnalysis.relationshipSharedOwners')).toHaveAttribute('title', 'Tu empresa comparte los mismos socios con la entidad.');
  const lookUp = screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  expect(lookUp).toBeDisabled();
  await user.click(checkbox);
  const enabledLookUp = screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  expect(enabledLookUp).toBeEnabled();
  await user.click(enabledLookUp);
  const assign = screen.getByRole('button', { name: 'bankRules.statementAnalysis.assign' });
  await waitFor(() => expect(assign).toBeEnabled());
  await user.click(assign);
  const rule = screen.getByRole('button', { name: 'bankRules.statementAnalysis.suggestRule' });
  expect(rule).toBeEnabled();
  await user.click(rule);
  expect(suggestRule).toHaveBeenCalledWith(expect.objectContaining({ exampleCount: 1, conditionType: 'starts_with', conditionValue: 'Zelle payment to Example LLC for "Special installment"; Conf#', bankAccountId: 'bank', direction: 'debit' }), expect.any(Function));
  expect(suggestRule.mock.calls[0][0]).not.toHaveProperty('intent');
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it('preserves a memo after an opaque reference and requires it in the suggested rule', async () => {
  const base = { date: '2025-02-01', amount: -10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', entity: { id: 'entity', name: 'Example LLC', rememberedRelationship: 'Tu empresa comparte los mismos socios con la entidad.' } };
  const results = [{ ...base, id: 'covered', description: 'Zelle payment to Example LLC Conf# old123', state: 'suggested', account: 'Old destination', accountCode: 'A-01', rule: 'Existing rule' },
    { ...base, id: 'uncovered', description: 'Zelle payment to Example LLC Conf# privateabc; jardinería de septiembre', state: 'pending' }];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => ({ ok: true, json: async () => url.includes('statementId=')
    ? { results, balances: [], statementCount: 1 } : url.includes('/api/learning/suggest-role') ? { accountId: 'new-account' }
      : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-02-01', endDate: '2025-02-28' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const suggestRule = vi.fn();
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{ id: 'new-account', code: 'A-02', name: 'New destination', normalBalance: 'debit', accountType: 'asset', parentId: null }]} onClose={() => {}} onSuggestRule={suggestRule} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const checkbox = await screen.findByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  expect(screen.getByText('bankRules.statementAnalysis.selectPendingHint')).toBeVisible();
  expect(within(screen.getByTestId('rule-entity-header')).getByText('bankRules.statementAnalysis.relationshipSharedOwners')).toHaveAttribute('title', 'Tu empresa comparte los mismos socios con la entidad.');
  const lookUp = screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  expect(lookUp).toBeDisabled();
  await user.click(checkbox);
  const enabledLookUp = screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  expect(enabledLookUp).toBeEnabled();
  await user.click(enabledLookUp);
  const sent = JSON.parse(String(fetchMock.mock.calls.find(([url]) => url.includes('/api/learning/suggest-role'))?.[1]?.body));
  expect(sent.description).toContain('jardinería de septiembre');
  expect(sent.description).toContain('[counterparty]');
  expect(sent.description).not.toContain('privateabc');
  expect(sent.description).not.toContain('Example LLC');
  const assign = screen.getByRole('button', { name: 'bankRules.statementAnalysis.assign' });
  await waitFor(() => expect(assign).toBeEnabled());
  await user.click(assign);
  const rule = screen.getByRole('button', { name: 'bankRules.statementAnalysis.suggestRule' });
  expect(rule).toBeEnabled();
  await user.click(rule);
  expect(suggestRule).toHaveBeenCalledWith(expect.objectContaining({ exampleCount: 1, conditionType: 'starts_with', conditionValue: 'Zelle payment to Example LLC Conf#', requiredDescription: '; jardinería de septiembre', requiredDescriptionOperator: 'ends_with', bankAccountId: 'bank', direction: 'debit' }), expect.any(Function));
  expect(fetchMock).toHaveBeenCalledTimes(3);
});


it('includes the actual memo in an editable proposed subaccount name without creating it', async () => {
  const base = { date: '2025-02-01', amount: -10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', entity: { id: 'entity', name: 'Example LLC', rememberedRelationship: 'Tu empresa comparte los mismos socios con la entidad.' } };
  const results = [{ ...base, id: 'covered', description: 'Zelle payment to Example LLC Conf# old123', state: 'suggested', account: 'Old destination', accountCode: 'A-01', rule: 'Existing rule' },
    { ...base, id: 'uncovered', description: 'Zelle payment to Example LLC for "Special installment"; Conf# new456', state: 'pending' }];
  const fetchMock = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('statementId=')
    ? { results, balances: [], statementCount: 1 } : url.includes('/api/learning/suggest-role') ? { accountId: 'new-account' }
      : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-02-01', endDate: '2025-02-28' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const suggestRule = vi.fn();
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{ id: 'new-account', code: 'A-02', name: 'Retiros de socios', normalBalance: 'debit', accountType: 'equity', parentId: null }, { id:'entity-child', code:'A-02-01', name:'Retiros de socios · Example LLC', normalBalance:'debit', accountType:'equity', parentId:'new-account' }]} onClose={() => {}} onSuggestRule={suggestRule} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const checkbox = await screen.findByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  expect(screen.getByText('bankRules.statementAnalysis.selectPendingHint')).toBeVisible();
  expect(within(screen.getByTestId('rule-entity-header')).getByText('bankRules.statementAnalysis.relationshipSharedOwners')).toHaveAttribute('title', 'Tu empresa comparte los mismos socios con la entidad.');
  const lookUp = screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  expect(lookUp).toBeDisabled();
  await user.click(checkbox);
  const enabledLookUp = screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  expect(enabledLookUp).toBeEnabled();
  await user.click(enabledLookUp);
  await user.click(await screen.findByTestId('create-subaccount-btn'));
  expect(screen.getByTestId('subaccount-name')).toHaveValue('Retiros de socios · Example LLC · Special installment');
  await user.click(within(screen.getByTestId('subaccount-parent-tree')).getByText('A-02-01 · Retiros de socios · Example LLC'));
  expect(screen.getByTestId('subaccount-current-parent')).toHaveTextContent('A-02-01');
  expect(screen.getByTestId('subaccount-name')).toHaveValue('Retiros de socios · Example LLC · Special installment');
  expect(screen.queryByTestId('subaccount-match-review')).not.toBeInTheDocument();
  expect(screen.getByTestId('confirm-subaccount-btn')).toBeEnabled();
  expect(fetchMock.mock.calls.some(([url]) => url.startsWith('/api/accounts'))).toBe(false);
});


it.each(['Dana Flores', 'Morgan Reed'])('keeps the merchant and selected INDN in the editable subaccount for %s without mixing holders', async (holder) => {
  const participants = (name: string) => [
    { kind: 'merchant', name: 'Example Finance', relationship: null, roles: [], ruleCount: 0, accounts: [] },
    { kind: 'indn', name, relationship: null, roles: [], ruleCount: 0, accounts: [] },
  ];
  const base = { date: '2025-02-01', amount: -100, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', state: 'pending',
    entity: { id: 'entity', name: 'Example Finance', rememberedRelationship: 'Vehicle financing' } };
  const names = ['Dana Flores', 'Dana Flores', 'Morgan Reed'];
  const results = names.map((name, index) => ({ ...base, id: `movement-${index}`, participants: participants(name),
    description: `Example Finance DES:AUTO FINAN ID:abc${index} INDN:${name} CO` }));
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => ({ ok: true, json: async () => url.includes('statementId=')
    ? { results, balances: [], statementCount: 1 } : url.includes('/api/learning/suggest-role') ? { accountId: 'parent', accountGuidance: { account: { id: 'parent', code: 'L', name: 'Prestamos por pagar', accountType: 'liability', normalBalance: 'credit', parentId: null }, intent: 'LOAN_PAYMENT', needsClarification: false, question: null, reason: 'Confirmed installment' } }
      : url.startsWith('/api/accounts') ? { account: { id: 'new-child', ...JSON.parse(String(init?.body)) } }
      : { statements: [{ id: 'one', accountName: 'Example bank', startDate: '2025-02-01', endDate: '2025-02-28' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  const onSuggestRule = vi.fn();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{ id: 'parent', code: 'L', name: 'Prestamos por pagar', normalBalance: 'credit', accountType: 'liability', parentId: null }]} onClose={() => {}} onSuggestRule={onSuggestRule} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  const rows = await screen.findAllByRole('checkbox', { name: 'bankRules.statementAnalysis.selectMovement' });
  await user.click(screen.getByRole('checkbox', { name: 'bankRules.statementAnalysis.selectGroup' }));
  expect(screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' })).toBeDisabled();
  for (let index = 0; index < rows.length; index++) if (names[index] !== holder) await user.click(rows[index]);
  const lookup = screen.getByRole('button', { name: 'bankRules.statementAnalysis.accountLookUp' });
  expect(lookup).toBeEnabled();
  await user.click(lookup);
  const context = await screen.findByTestId('account-participant-context');
  expect(context).toHaveTextContent('Example Finance');
  expect(context).toHaveTextContent(holder);
  expect(context).not.toHaveTextContent(names.find(name => name !== holder)!);
  await user.click(await screen.findByTestId('create-subaccount-btn'));
  const proposed = `Prestamos por pagar \u00b7 Example Finance \u00b7 ${holder}`;
  expect(screen.getByTestId('subaccount-name')).toHaveValue(proposed);
  expect(fetchMock.mock.calls.some(([url]) => url.startsWith('/api/accounts'))).toBe(false);
  await user.click(screen.getByTestId('confirm-subaccount-btn'));
  await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url.startsWith('/api/accounts'))).toBe(true));
  const call = fetchMock.mock.calls.find(([url]) => url.startsWith('/api/accounts'))!;
  expect(JSON.parse(String(call[1]?.body))).toMatchObject({ parentId: 'parent', name: proposed, accountType: 'liability', normalBalance: 'credit' });
  const batch = await screen.findByRole('button', { name: /bankRules.statementAnalysis.assignBatch(One|Many)/ });
  await user.click(batch);
  const button = screen.getByRole('button', { name: 'bankRules.statementAnalysis.suggestRule' });
  expect(button).toBeEnabled();
  await user.click(button);
  expect(onSuggestRule).toHaveBeenCalledWith(expect.objectContaining({
    name: `Example Finance \u00b7 ${holder} \u00b7 Prestamos por pagar`,
    conditionType: 'starts_with', conditionValue: 'Example Finance DES:AUTO FINAN ID:',
    requiredDescription: `INDN:${holder} CO`, requiredDescriptionOperator: 'ends_with',
    exampleCount: names.filter(name => name === holder).length,
    account: expect.objectContaining({ id: 'new-child', name: proposed, parentId: 'parent' }),
    intent: 'LOAN_PAYMENT',
  }), expect.any(Function));
});


it('treats optional terminal bank markers and settlement dates as formatting, retaining purpose and full named participant', async () => {
  const base = { date: '2025-02-01', amount: 10, currency: 'USD', bankAccount: 'Example bank', bankAccountId: 'bank', state: 'pending', entity: { id: 'entity', name: 'sample.com', confirmedRole: 'Customer' } };
  const results = [
    { ...base, id: 'a', description: 'sample.com DES:Sample 02-01 ID:ST-123 INDN:JANE SAMPLE CO' },
    { ...base, id: 'b', description: 'SAMPLE.COM DES:SAMPLE 02-08 ID:ST-456 INDN:JANE SAMPLE CO ID' },
    { ...base, id: 'c', description: 'sample.com DES:Sample 02-15 ID:ST-789 INDN:JANE SAMPLE CO' },
    { ...base, id: 'other-person', description: 'sample.com DES:Sample 02-22 ID:ST-901 INDN:JANE SAMPLE JR CO' },
    { ...base, id: 'other-purpose', description: 'sample.com DES:Refund 02-22 ID:ST-902 INDN:JANE SAMPLE CO' },
  ];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok:true, json:async()=>url.includes('statementId=') ? { results, balances:[], statementCount:1 } : url.includes('/api/learning/suggest-role') ? {accountId:'revenue'} : {statements:[{id:'one',accountName:'Example bank',startDate:'2025-02-01',endDate:'2025-02-28'}]} })));
  const onSuggestRule = vi.fn();
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{id:'revenue',code:'4000',name:'Services',accountType:'revenue',normalBalance:'credit',parentId:null}]} onClose={()=>{}} onSuggestRule={onSuggestRule}/>);
  const start=await screen.findByRole('button',{name:'bankRules.analyzeStatement'});
  await waitFor(()=>expect(start).toBeEnabled()); await user.click(start);
  await user.click(await screen.findByRole('checkbox',{name:'bankRules.statementAnalysis.selectGroup'}));
  const rows=screen.getAllByRole('checkbox',{name:'bankRules.statementAnalysis.selectMovement'});
  expect(rows.map(row=>row.closest('li')?.hasAttribute('data-selection-conflict'))).toEqual([false,false,false,true,true]);
  await user.click(rows[3]!); await user.click(rows[4]!);
  const suggest=screen.getByRole('button',{name:'bankRules.statementAnalysis.accountLookUp'});
  expect(suggest).toBeEnabled(); await user.click(suggest);
  const assign=screen.getAllByRole('button',{name:'bankRules.statementAnalysis.assign'});
  await waitFor(()=>expect(assign[0]).toBeEnabled());
  for(const button of assign.slice(0,3)) await user.click(button);
  const rule=screen.getByRole('button',{name:'bankRules.statementAnalysis.suggestRule'});
  expect(rule).toBeEnabled(); await user.click(rule);
  expect(onSuggestRule).toHaveBeenCalledWith(expect.objectContaining({conditionType:'starts_with',conditionValue:'sample.com DES:Sample ',requiredDescription:'INDN:JANE SAMPLE CO',exampleCount:3,direction:'credit'}),expect.any(Function));
  const draft=onSuggestRule.mock.calls[0]![0];
  expect(results.filter(row=>row.description.toLowerCase().startsWith(draft.conditionValue.toLowerCase())&&row.description.toLowerCase().includes(draft.requiredDescription.toLowerCase())).map(row=>row.id)).toEqual(['a','b','c']);
});


it('names a revenue subaccount after the current entity only while retaining the associated person as evidence', async () => {
  const parent={id:'parent',code:'REV',name:'Service Revenue',normalBalance:'credit',accountType:'revenue',parentId:null};
  const foreign={...parent,id:'foreign',code:'REV-01',name:'Service Revenue · Other Vendor',parentId:'parent'};
  const row={id:'one',date:'2025-02-01',amount:100,currency:'USD',bankAccount:'Example bank',bankAccountId:'bank',state:'pending',entity:{id:'entity',name:'Current Vendor',rememberedRelationship:'Transport services'},participants:[{kind:'indn',name:'Dana Flores',relationship:null,roles:[],ruleCount:0,accounts:[]}],description:'Current Vendor DES:PAY ID:abc INDN:Dana Flores CO'};
  const fetchMock=vi.fn(async (url:string)=>({ok:true,json:async()=>url.includes('statementId=') ? {results:[row],balances:[],statementCount:1} : url.includes('/api/learning/suggest-role') ? {accountId:null,subaccountProposal:{parent,name:'Current Vendor'}} : {statements:[{id:'one',accountName:'Example bank',startDate:'2025-02-01',endDate:'2025-02-28'}]}}));
  vi.stubGlobal('fetch',fetchMock);
  const user=userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[parent,foreign]} onClose={()=>{}} onSuggestRule={()=>{}}/>);
  const start=await screen.findByRole('button',{name:'bankRules.analyzeStatement'}); await waitFor(()=>expect(start).toBeEnabled()); await user.click(start);
  await user.click(await screen.findByRole('checkbox',{name:'bankRules.statementAnalysis.selectGroup'}));
  await user.click(screen.getByRole('button',{name:'bankRules.statementAnalysis.accountLookUp'}));
  expect(await screen.findByTestId('account-participant-context')).toHaveTextContent('Dana Flores');
  await user.click(await screen.findByTestId('create-subaccount-btn'));
  expect(screen.getByTestId('subaccount-name')).toHaveValue('Current Vendor');
  expect(fetchMock.mock.calls.some(([url])=>url.startsWith('/api/accounts'))).toBe(false);
});


it('sends the active company for edit and delete, confirms before writing, and shows a linked-account refusal in the reduced tree',async()=>{
  const parent={id:'parent',code:'D',name:'Mother',accountType:'expense',normalBalance:'debit',parentId:null};
  const child={...parent,id:'child',code:'D-01',name:'Wrong name',parentId:'parent'};
  const calls=vi.fn(async(url:string,init:RequestInit)=>({ok:init.method==='PUT',json:async()=>init.method==='PUT'?{account:{...child,name:'Correct name'}}:{error:'No se puede eliminar: tiene reglas bancarias.'}}));
  vi.stubGlobal('fetch',calls);const changed=vi.fn();const user=userEvent.setup();
  render(<EntityAccountGuidance companyId="active-company" accounts={[parent,child]} selectedCode="D" locale="es" rentReceipt={false} clarification="" suggestedSubaccountName="New" onClarify={()=>{}} onSelect={()=>{}} onCreated={()=>{}} onBusyChange={()=>{}} onAccountChanged={changed} t={key=>key} confirmCreateInChart restrictToSuggestion allowSuggestedBreakdown/>);
  await user.click(screen.getByTestId('create-subaccount-btn'));
  expect(screen.getByRole('button',{name:'Eliminar D'})).toBeVisible();
  await user.click(screen.getByRole('button',{name:'Editar D-01'}));expect(calls).not.toHaveBeenCalled();
  await user.clear(screen.getByRole('textbox',{name:'Nombre de la cuenta existente'}));await user.type(screen.getByRole('textbox',{name:'Nombre de la cuenta existente'}),'Correct name');
  await user.click(within(screen.getByTestId('subaccount-existing-action')).getByRole('button',{name:'common.save'}));
  await waitFor(()=>expect(changed).toHaveBeenCalledWith('child',expect.objectContaining({name:'Correct name'})));
  expect(calls).toHaveBeenCalledWith('/api/accounts/child?companyId=active-company&unusedOnly=1',expect.objectContaining({method:'PUT',body:JSON.stringify({name:'Correct name'})}));
  await user.click(screen.getByRole('button',{name:'Eliminar D-01'}));expect(calls).toHaveBeenCalledTimes(1);
  await user.click(within(screen.getByTestId('subaccount-existing-action')).getByRole('button',{name:'common.delete'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('reglas bancarias');expect(changed).toHaveBeenCalledTimes(1);
  expect(calls).toHaveBeenCalledWith('/api/accounts/child?companyId=active-company&unusedOnly=1',expect.objectContaining({method:'DELETE'}));
});


it('keeps confirmed recurring rent together despite monthly memo variants and refuses a different beneficiary or purpose', async () => {
  const base={date:'2025-02-01',amount:1100,currency:'USD',bankAccount:'Example bank',bankAccountId:'bank',state:'pending',entity:{id:'rent',name:'Example Payer',rememberedRelationship:'paga la renta de Sample Tenant'}};
  const memo=(text:string, n:number)=>'Zelle payment from Example Payer for "'+text+'"; Conf# id'+n+'xxx';
  const results=[
    {...base,id:'bare',amount:500,description:memo('SAMPLE TENANT',1)},
    {...base,id:'feb',description:memo('RENTA SAMPLE TENANT FEBRERO',2)},
    {...base,id:'mar',description:memo('SAMPLE TENANT RENTA MARZO',3)},
    {...base,id:'may',description:memo('SAMPLE TENANT MES DE MAYO',4)},
    {...base,id:'jul',description:memo('SAMPLE TENANT JULIO RENTA',7)},
    {...base,id:'other',description:memo('RENTA OTHER TENANT FEBRERO',5)},
    {...base,id:'deposit',description:memo('DEPOSITO SAMPLE TENANT',6)},
  ];
  const fetchMock=vi.fn(async (url:string, _init?:RequestInit)=>({ok:true,json:async()=>url.includes('statementId=')?{results,balances:[],statementCount:1}:url.includes('/api/learning/suggest-role')?{accountId:'rent-account'}:{statements:[{id:'one',accountName:'Example bank',startDate:'2025-02-01',endDate:'2025-02-28'}]}}));
  vi.stubGlobal('fetch',fetchMock);
  const user=userEvent.setup();
  const suggestRule=vi.fn();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{id:'rent-account',code:'R1',name:'Rental Revenue',normalBalance:'credit',accountType:'revenue',parentId:null}]} onClose={()=>{}} onSuggestRule={suggestRule} />);
  const start=await screen.findByRole('button',{name:'bankRules.analyzeStatement'});
  await waitFor(()=>expect(start).toBeEnabled());await user.click(start);
  await user.click(await screen.findByRole('checkbox',{name:'bankRules.statementAnalysis.selectGroup'}));
  const rows=screen.getAllByRole('checkbox',{name:'bankRules.statementAnalysis.selectMovement'});
  expect(rows.map(row=>row.closest('li')?.hasAttribute('data-selection-conflict'))).toEqual([false,false,false,false,false,true,true]);
  await user.click(rows[5]!);await user.click(rows[6]!);
  expect(screen.queryByText('bankRules.statementAnalysis.accountMixedSelection')).not.toBeInTheDocument();
  const button=screen.getByRole('button',{name:'bankRules.statementAnalysis.accountLookUp'});
  expect(button).toBeEnabled();await user.click(button);
  await waitFor(()=>expect(fetchMock.mock.calls.some(([url])=>url.includes('/api/learning/suggest-role'))).toBe(true));
  const body=JSON.parse(String(fetchMock.mock.calls.find(([url])=>url.includes('/api/learning/suggest-role'))?.[1]?.body));
  expect(body.previewSelection.ids).toEqual(['bare','feb','mar','may','jul']);
  expect(body.description).toContain('RENTA SAMPLE TENANT FEBRERO');
  const assignments=screen.getAllByRole('button',{name:'bankRules.statementAnalysis.assign'});
  await waitFor(()=>expect(assignments[0]).toBeEnabled());
  for (const assign of assignments.slice(0,5)) await user.click(assign);
  const rule=screen.getByRole('button',{name:'bankRules.statementAnalysis.suggestRule'});
  expect(rule).toBeEnabled();await user.click(rule);
  expect(suggestRule).toHaveBeenCalledWith(expect.objectContaining({conditionType:'recurring_rent',conditionValue:'zelle payment from example payer | sample tenant',exampleCount:5,direction:'credit',bankAccountId:'bank'}),expect.any(Function));
});


it.each(['named','transfer'] as const)('accepts reviewed structural variants for any entity: %s',async kind=>{
  const base={date:'2025-02-01',amount:kind==='named'?-120:100,currency:'USD',bankAccount:'Example bank',bankAccountId:'bank',state:'pending',entity:{id:'example',name:'Sample Company'}};
  const descriptions=kind==='named'?['Sample Company DES:ONLINE PMT ID:contract48 INDN:MARIA ELENA SAMPLE CO','Sample Company DES:ONLINE PMT ID:contract48 INDN:MARIA SAMPLE CO']:
    ['Zelle payment from Sample Company Conf# ref111','Zelle payment from Sample Company for "settlement"; Conf# ref222'];
  const results=descriptions.map((description,index)=>({...base,id:'movement'+index,description}));
  const fetchMock=vi.fn(async(url:string,_init?:RequestInit)=>({ok:true,json:async()=>url.includes('statementId=')?{results,balances:[],statementCount:1}:url.includes('/api/learning/suggest-role')?{accountId:'matched'}:{statements:[{id:'one',accountName:'Example bank',startDate:'2025-02-01',endDate:'2025-02-28'}]}}));
  vi.stubGlobal('fetch',fetchMock);const suggestRule=vi.fn();const user=userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[{id:'matched',code:'A',name:'Destination',normalBalance:kind==='named'?'debit':'credit',accountType:kind==='named'?'expense':'revenue',parentId:null}]} onClose={()=>{}} onSuggestRule={suggestRule}/>);
  const start=await screen.findByRole('button',{name:'bankRules.analyzeStatement'});await waitFor(()=>expect(start).toBeEnabled());await user.click(start);
  await user.click(await screen.findByRole('checkbox',{name:'bankRules.statementAnalysis.selectGroup'}));
  const rows=screen.getAllByRole('checkbox',{name:'bankRules.statementAnalysis.selectMovement'});expect(rows.every(row=>!row.closest('li')?.hasAttribute('data-selection-conflict'))).toBe(true);
  const button=screen.getByRole('button',{name:'bankRules.statementAnalysis.accountLookUp'});expect(button).toBeEnabled();await user.click(button);
  const assign=screen.getAllByRole('button',{name:'bankRules.statementAnalysis.assign'});await waitFor(()=>expect(assign[0]).toBeEnabled());for(const item of assign)await user.click(item);
  const rule=screen.getByRole('button',{name:'bankRules.statementAnalysis.suggestRule'});expect(rule).toBeEnabled();await user.click(rule);
  expect(suggestRule).toHaveBeenCalledWith(expect.objectContaining({conditionType:'reviewed_variants',exampleCount:2}),expect.any(Function));
  const request=JSON.parse(String(fetchMock.mock.calls.find(([url])=>url.includes('/api/learning/suggest-role'))?.[1]?.body));expect(request.previewReviewVariants).toBe(true);
  if(kind==='transfer')expect(request.description).toContain('settlement');
});

it('automatically looks up the common public ACH domain rather than the abbreviated bank label', async () => {
  const posts: unknown[] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') posts.push(JSON.parse(String(init.body)));
    return { ok: true, json: async () => url.includes('/public-business') ? { candidates: [{ name: 'North Cedar Finance America', summary: 'Public site identity only', identityOnly: true, url: 'https://northcedarfinance.com/' }] }
      : url.includes('statementId=') ? { results: [{ id: 'a', date: '2025-01-01', description: 'NCF DES:NCFUSA.COM ID:93849 INDN:SAMPLE NAME CO', amount: -20, currency: 'USD', bankAccount: 'Fixture', bankAccountId: 'bank', state: 'pending', entity: { id: 'ent', name: 'NCF' } }], balances: [], statementCount: 1 }
      : { statements: [{ id: 'one', accountName: 'Fixture', startDate: '2025-01-01', endDate: '2025-01-31' }] } };
  });
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<BankStatementAnalysisPanel companyId="fake" accounts={[]} onClose={() => {}} onSuggestRule={() => {}} />);
  const start = await screen.findByRole('button', { name: 'bankRules.analyzeStatement' });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);
  await user.click(await screen.findByText('bankRules.statementAnalysis.relationshipTitle'));
  await user.click(screen.getByRole('button', { name: 'bankRules.statementAnalysis.identityCompany' }));
  expect(await screen.findByText('bankRules.statementAnalysis.identityCandidateQuestion')).toBeVisible();
  expect(posts).toEqual([{ publicName: 'ncfusa.com', manual: true }]);
});
