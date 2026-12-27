// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ContextualHelpProvider, HelpNavButton } from '@/components/app/ContextualHelp';
import { ReconciliationPage } from '@/components/spa/ReconciliationPage';
import { useLanguageStore } from '@/store/language-store';
import { toast } from 'sonner';

const state = vi.hoisted(() => ({ activeCompany: { id: 'company-test', dateFormat: 'DMY' as const }, setCurrentView: vi.fn(), startProcessing: vi.fn(), stopProcessing: vi.fn() }));
vi.mock('@/store/auth-store', () => ({ useAuthStore: (select: (s: typeof state) => unknown) => select(state) }));
vi.mock('@tanstack/react-virtual', () => ({ useVirtualizer: ({ count }: { count: number }) => ({
  getVirtualItems: () => Array.from({ length: count }, (_, index) => ({ index, key: index, start: index * 53, end: (index + 1) * 53, size: 53 })),
  getTotalSize: () => count * 53, measureElement: vi.fn(),
}) }));
const fetchMock = vi.fn();
const gl = { id: 'gl-bank', code: '1011', name: 'Example Bank', normalBalance: 'debit', accountType: 'asset' };
const statement = (id: string, start: string, end: string, opening: number, closing: number) => ({ id, startDate: start + 'T00:00:00.000Z', endDate: end + 'T00:00:00.000Z', openingBalance: opening, closingBalance: closing, fileName: null, format: 'pdf' });
const statements = [statement('dec', '2025-12-01', '2025-12-31', 11538.28, 9652.70), statement('jan', '2025-01-01', '2025-01-31', 32615.55, 34461.61)];
const transaction = (id: string, amount: number, classified = false) => ({ id, date: '2025-12-15T00:00:00.000Z', createdAt: '2026-10-22T18:34:31.000Z', description: 'Example ' + id, reference: null, amount, glAccountId: classified ? 'gl-income' : null, glAccount: classified ? { id: 'gl-income', code: '4000', name: 'Income' } : null, journalEntryId: null, journalLineId: null, matchedRule: null, reconciledAt: null });
const data = () => ({
  bankAccount: { id: 'bank-test', accountName: 'Example Bank', bankName: 'Example Bank', balance: 9652.70, currency: 'USD', glAccount: gl },
  statements, latestStatement: { id: 'dec', endDate: statements[0].endDate, closingBalance: 9652.70 },
  summary: { statementBalance: 9652.70, bookBalance: 0, difference: 9652.70, totalTransactions: 3, reconciledCount: 0, unreconciledCount: 3, pendingReviewCount: 0, depositsTotal: 25, paymentsTotal: -5, filteredCount: 3 },
  deposits: [transaction('deposit', 20, true), transaction('other', 5)], payments: [transaction('payment', -5)], openPeriod: null, recentPeriods: [],
});
beforeEach(() => {
  localStorage.clear(); vi.clearAllMocks(); useLanguageStore.getState().setLanguage('es');
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
  fetchMock.mockImplementation(async (input: string) => {
    const path = new URL(input, 'http://test.local').pathname;
    if (path === '/api/dashboard') return { ok: true, json: async () => ({ bankAccounts: [data().bankAccount] }) };
    if (path === '/api/journal/accounts') return { ok: true, json: async () => ({ data: [gl, { id: 'gl-income', code: '4000', name: 'Income' }] }) };
    if (path === '/api/reconciliation/auto-preview') return { ok: true, json: async () => ({ success: true, matched: 0 }) };
    if (path === '/api/reconciliation') return { ok: true, json: async () => data() };
    throw new Error('Unexpected mocked request: ' + path);
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
async function openPage(help = false) {
  const result = render(help ? <ContextualHelpProvider available scope="reconcile"><HelpNavButton/><ReconciliationPage/></ContextualHelpProvider> : <ReconciliationPage />);
  await screen.findByRole('button', { name: /Exportar|Export/ });
  await waitFor(() => expect(result.container.querySelector('#createJE')).not.toBeNull());
  return result;
}
it('F1 explains balances and prevents reconciliation controls from changing state', async () => {
  vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,100,32));
  await openPage(true);
  const calls = fetchMock.mock.calls.length;
  const toggle = screen.getByRole('switch',{name:'Crear Asientos Contables'});
  fireEvent.keyDown(window,{key:'F1'});
  fireEvent.click(document.querySelector('[data-context-help="reconcile.statementBalance"]')!);
  expect(screen.getByTestId('context-help-popover').textContent).toContain('Saldo original');
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-checked')).toBe('true');
  fireEvent.click(document.querySelector('[data-context-help="reconcile.adjust"]')!);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(fetchMock.mock.calls.length).toBe(calls);
  fireEvent.keyDown(window,{key:'Escape'});
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-checked')).toBe('false');
});
it('shows the statement period, opening and pending preparation independently of import date', async () => {
  await openPage();
  const context = screen.getByRole('region', { name: 'Información bancaria para revisión contable' });
  expect(context.textContent).toContain('01/01/2025');
  expect(context.textContent).toContain('31/12/2025');
  expect(context.textContent).not.toContain('2026');
  expect(context.textContent).toContain('$32,615.55');
  expect(context.textContent).toContain('2 resúmenes seleccionados');
  expect(context.textContent).toContain('3 movimientos importados en esta cuenta');
  expect(context.textContent).toContain('Sin clasificación guardada: 2');
  expect(context.textContent).toContain('Sin asiento vinculado: 3');
  expect(context.textContent).toContain('no es una presentación oficial');
  expect(context.textContent).toContain('La fecha de carga no cambia el período');
});
it('explains both cutoffs and the real difference without treating it as an import error', async () => {
  await openPage();
  expect(screen.getAllByText(/Fecha de corte: 31\/12\/2025/)).toHaveLength(2);
  expect(screen.getByText(/Los asientos posteriores al corte no se incluyen/)).toBeTruthy();
  expect(screen.getByText(/Una diferencia no implica por sí sola un error de importación/)).toBeTruthy();
  expect(screen.getByText('$0.00')).toBeTruthy();
  expect(screen.getAllByText('$9,652.70')).toHaveLength(2);
  fireEvent.change(screen.getByLabelText('Hasta (movimientos)'), { target: { value: '30/06/2025' } });
  await waitFor(() => expect(screen.getByText(/Fecha de corte: 30\/06\/2025/)).toBeTruthy());
  expect(screen.getByText(/Los saldos tienen fechas de corte distintas/)).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('endDate=2025-06-30'));
});
it('labels internal review and counterpart accounts, preserves default posting, and does not post on toggle', async () => {
  await openPage();
  expect(screen.getByRole('tab', { name: /Revisión interna pendiente/ })).toBeTruthy();
  expect(screen.getAllByRole('columnheader', { name: 'Contrapartida del movimiento' })).toHaveLength(2);
  const toggle = screen.getByRole('switch', { name: 'Crear Asientos Contables' });
  expect(toggle.getAttribute('aria-checked')).toBe('true');
  expect(screen.getByText(/Al confirmar se solicitarán asientos publicados/)).toBeTruthy();
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-checked')).toBe('false');
  expect(screen.getByText(/No se solicitarán asientos nuevos/)).toBeTruthy();
  expect(fetchMock.mock.calls.filter(([url, init]) => init?.method === 'POST' && url !== '/api/reconciliation/auto-preview')).toHaveLength(0);
});
it('keeps selected-row confirmation and the existing local text export contract', async () => {
  await openPage();
  const row = screen.getByText('Example deposit').closest('tr')!;
  fireEvent.click(within(row).getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Conciliar Seleccionados (1)' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText(/Crear automáticamente asientos contables publicados/)).toBeTruthy();
  expect(within(dialog).getByRole('button', { name: 'Conciliar Seleccionados (1)' })).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  const createUrl = vi.fn((_blob: Blob) => 'blob:test');
  Object.defineProperty(URL, 'createObjectURL', { value: createUrl, configurable: true });
  Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
  let downloadedName = '';
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { downloadedName = this.download; });
  fireEvent.click(screen.getByRole('button', { name: /Exportar|Export/ }));
  expect(createUrl).toHaveBeenCalledOnce();
  expect(createUrl.mock.calls[0][0]).toBeInstanceOf(Blob);
  expect((createUrl.mock.calls[0][0] as Blob).type).toBe('text/plain');
  expect(downloadedName).toBe('reconciliation-example-bank.txt');
});
it('uses UTC statement dates when selecting a single statement, independently of loaded-list counts', async () => {
  await openPage();
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Extractos para el control' }), { key: 'Enter' });
  const january = screen.getByRole('option', { name: '01/01/2025 a 31/01/2025' });
  fireEvent.click(january);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('statementId=jan')));
  const context = await screen.findByRole('region', { name: 'Información bancaria para revisión contable' });
  expect(context.textContent).toContain('1 resúmenes seleccionados');
  expect(context.textContent).toContain('01/01/2025 — 31/01/2025');
  expect(screen.getAllByText(/Fecha de corte: 31\/01\/2025/)).toHaveLength(2);
});
it('localizes the preparation context in English without raw translation keys', async () => {
  useLanguageStore.getState().setLanguage('en');
  const page = await openPage();
  expect(screen.getByRole('region', { name: 'Bank information for accounting review' })).toBeTruthy();
  expect(page.container.textContent).not.toContain('reconciliation.report.');
  expect(screen.getByRole('tab', { name: /Pending internal review/ })).toBeTruthy();
});

it('marks the selected status clearly and changes the filter without posting', async () => {
  await openPage();
  const tabs = screen.getAllByRole('tab');
  expect(tabs).toHaveLength(4);
  expect(tabs.every(tab => tab.classList.contains('border-muted-foreground/50') && tab.classList.contains('min-h-9'))).toBe(true);
  const open = screen.getByRole('tab', { name: /Mostrar Sin Conciliar/i });
  const reconciled = screen.getByRole('tab', { name: /Mostrar Conciliadas/i });
  expect(open.getAttribute('aria-selected')).toBe('true');
  expect(reconciled.getAttribute('aria-selected')).toBe('false');
  fireEvent.mouseDown(reconciled, { button: 0, ctrlKey: false });
  await waitFor(() => expect(reconciled.getAttribute('aria-selected')).toBe('true'));
  expect(open.getAttribute('aria-selected')).toBe('false');
  // Auto-preview is a read-only POST; it never applies or stores the result.
  const writes = fetchMock.mock.calls.filter(([url, init]) =>
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(init?.method ?? '') && !String(url).includes('/api/reconciliation/auto-preview'));
  expect(writes).toEqual([]);
});

it('shows the primary automatic match action above the statement details and distinguishes draft entries from reconciled movements', async () => {
  const fallback = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation(async (input: string) => {
    const path = new URL(input, 'http://test.local').pathname;
    if (path === '/api/reconciliation') {
      const state = data();
      return { ok: true, json: async () => ({ ...state, summary: { ...state.summary, classifiedCount: 2, draftEntryCount: 2, postedEntryCount: 0 } }) };
    }
    if (path === '/api/reconciliation/auto-preview') return { ok: true, json: async () => ({ success: true, matched: 2 }) };
    return fallback(input);
  });
  await openPage();
  const region=screen.getByRole('region',{name:'Estado de los movimientos'});
  const action=within(region).getByRole('button',{name:'Conciliar automáticamente'});
  await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
  expect(action.classList.contains('reconciliation-match-pending')).toBe(true);
  expect(action.classList.contains('bg-red-700')).toBe(true);
  expect(within(region).getByText('Con cuenta asignada')).toBeTruthy();
  expect(within(region).getByText('2 de 3')).toBeTruthy();
  expect(within(region).getByText('0 de 3')).toBeTruthy();
  expect(within(region).getByText('Con asiento en borrador')).toBeTruthy();
  const reviewDrafts = within(region).getByRole('button', { name: 'Revisar borradores' }); expect(reviewDrafts.classList.contains('bg-orange-700')).toBe(true); fireEvent.click(reviewDrafts);
  expect(state.setCurrentView).toHaveBeenCalledWith('journal', 'draft');
  expect(within(region).getByText('Con asiento contabilizado')).toBeTruthy();
  expect(await within(region).findByText('2 movimientos pueden emparejarse en toda esta cuenta bancaria.')).toBeTruthy();
  expect(region.compareDocumentPosition(screen.getByRole('region',{name:'Información bancaria para revisión contable'})) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(action);
  expect(screen.getByRole('dialog',{name:'Conciliar automáticamente'})).toBeTruthy();
  expect(fetchMock.mock.calls.filter(([url,init])=>init?.method==='POST' && url!=='/api/reconciliation/auto-preview')).toHaveLength(0);
});

it('keeps the button green and shows an informational message when no matches exist', async () => {
  const info = vi.spyOn(toast, 'info');
  await openPage();
  const action = screen.getByTestId('auto-match-primary');
  await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
  expect(action.classList.contains('bg-primary')).toBe(true);
  expect(action.classList.contains('reconciliation-match-pending')).toBe(false);
  fireEvent.click(action);
  expect(info).toHaveBeenCalledWith('En este momento no hay movimientos para conciliar automáticamente.');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(fetchMock.mock.calls.some(([url]) => url === '/api/reconciliation/auto')).toBe(false);
});

it('keeps the green button available even when all transactions are reconciled', async () => {
  const fallback = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation(async (input: string) => {
    if (new URL(input, 'http://test.local').pathname === '/api/reconciliation') {
      const state = data();
      return { ok: true, json: async () => ({ ...state, summary: { ...state.summary, unreconciledCount: 0, reconciledCount: 3 } }) };
    }
    return fallback(input);
  });
  const info = vi.spyOn(toast, 'info');
  await openPage();
  const action = screen.getByTestId('auto-match-primary');
  expect((action as HTMLButtonElement).disabled).toBe(false);
  expect(action.classList.contains('reconciliation-match-pending')).toBe(false);
  fireEvent.click(action);
  expect(info).toHaveBeenCalledOnce();
  expect(fetchMock.mock.calls.some(([url]) => url === '/api/reconciliation/auto')).toBe(false);
});