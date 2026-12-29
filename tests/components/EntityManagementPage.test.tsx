// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EntityManagementPage } from '@/components/spa/EntityManagementPage';

afterEach(() => cleanup());

const tFn = (key: string, params?: Record<string, unknown>) => key + (params && key.includes('pendingGroupsBreakdown') ? ':' + [params.groups,params.count,params.registered,params.ungrouped].join(',') : '');
const mockLangState = { t: tFn, language: 'en' };
vi.mock('@/store/language-store', () => ({
  useLanguageStore: (selector: (s: any) => any) => selector(mockLangState),
}));

const mockAuthState = {
  user: { id: 'test-user', name: 'Test User' },
  activeCompany: { id: 'test-company', legalName: 'Test Co' },
  activeCompanyId: 'test-company',
  setCurrentView: vi.fn(),
};
vi.mock('@/store/auth-store', () => ({
  useAuthStore: (selector: (s: any) => any) => selector(mockAuthState),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockFetch = vi.fn();

function setupFetchStub() { vi.stubGlobal('fetch', mockFetch); }

const mockEntities = [
  {
    id: '1',
    pattern: 'WALMART*',
    role: 'PROVEEDOR',
    source: 'auto',
    createdAt: '2026-01-15T00:00:00Z',
  },
  {
    id: '2',
    pattern: 'TRANSFER TO SAVINGS',
    role: 'OTRO',
    source: 'manual',
    createdAt: '2026-02-10T00:00:00Z',
  },
];

function setupFetchSuccess(data = mockEntities, totalPages = 1) {
  mockFetch.mockImplementation((url: string) => {
    if (url.includes('/api/entity-context')) {
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            data,
            pagination: { page: 1, limit: 20, total: data.length, totalPages },
          }),
      });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });
}

describe('EntityManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupFetchStub();
  });

  it('renders page title and search input', async () => {
    setupFetchSuccess();
    render(<EntityManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('entityManagement.title')).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText('entityManagement.search.placeholder')).toBeInTheDocument();
  });

  it('displays entity table with expected columns', async () => {
    setupFetchSuccess();
    render(<EntityManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('WALMART*')).toBeInTheDocument();
    });

    expect(screen.getByText('entityManagement.columns.pattern')).toBeInTheDocument();
    expect(screen.getByText('entityManagement.columns.role')).toBeInTheDocument();
    expect(screen.getByText('entityManagement.columns.actions')).toBeInTheDocument();
  });

  it('search filtering updates the fetch call', async () => {
    setupFetchSuccess();
    const user = userEvent.setup();
    render(<EntityManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('WALMART*')).toBeInTheDocument();
    });

    const callCountBefore = mockFetch.mock.calls.length;
    const searchInput = screen.getByPlaceholderText('entityManagement.search.placeholder');
    await user.type(searchInput, 'test');

    await waitFor(() => {
      expect(mockFetch.mock.calls.length).toBeGreaterThan(callCountBefore);
      const newCalls = mockFetch.mock.calls.slice(callCountBefore).map((c: any) => c[0]);
      expect(newCalls.some((url: string) => url.includes('search='))).toBe(true);
    });
  });

  it('shows empty state when no entities returned', async () => {
    setupFetchSuccess([]);
    render(<EntityManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('entityManagement.emptyState')).toBeInTheDocument();
    });
  });

  it('shows loading skeleton initially', () => {
    mockFetch.mockImplementation(() => new Promise(() => {}));
    render(<EntityManagementPage />);

    const skeletons = document.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });
});

it('lists remembered relationships when no registered entities exist with explicit edit and deletion controls', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('/api/entity-context')
    ? { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }, remembered: [{ id: 'memory', name: 'Remembered supplier', relationship: 'Supplier of the business' }] }
    : {} })));
  render(<EntityManagementPage />);
  expect(await screen.findByText('Remembered supplier')).toBeVisible();
  expect(screen.getByText('Supplier of the business')).toBeVisible();
  expect(screen.queryByText('entityManagement.emptyState')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'entityManagement.edit.title' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'common.delete' })).toBeVisible();
  expect(screen.getByText('entityManagement.rememberedTitleOne')).toBeVisible();
  await userEvent.setup().dblClick(screen.getByText('Remembered supplier'));
  expect(await screen.findByRole('dialog')).toBeVisible();
  expect(screen.getByDisplayValue('Supplier of the business')).toBeVisible();
});


it('shows actually detected pending names and does not include already known or assigned entities', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok:true, json: async () => url.includes('/analyze-statement') ? { results: [
    { state:'pending',entity:{ name:'Fixture unknown' },participants:[{name:'Known associated partner',roles:['SOCIO']},{name:'Unknown associated name'},{name:'Fixture'},{name:'Conf'}] }, { state:'pending',entity:{ name:'Fixture unknown' } },
    { state:'pending',entity:{ name:'Known partner',confirmedRole:'SOCIO' } }, { state:'categorized',entity:{ name:'Already assigned' } },
    { state:'pending',entity:{ name:'Already assigned' } }, { state:'pending',entity:null },
  ] } : url.includes('/classify-entity') ? { data:[] } : { data:[],pagination:{page:1,limit:20,total:0,totalPages:1} } })));
  const user = userEvent.setup();
  render(<EntityManagementPage />);
  await user.click(await screen.findByRole('tab', { name: 'entityManagement.otrosReview' }));
  expect(await screen.findByText('Fixture unknown')).toBeVisible();
  expect(screen.getByText('2')).toBeVisible();
  expect(screen.getByText('entityManagement.pendingTitleOne')).toBeVisible();
  expect(screen.getByText('entityManagement.pendingGroupsBreakdown:4,1,2,1')).toBeVisible();
  expect(screen.queryByText('Known partner')).not.toBeInTheDocument();
  expect(screen.queryByText('Known associated partner')).not.toBeInTheDocument();
  expect(screen.queryByText('Unknown associated name')).not.toBeInTheDocument();
  expect(screen.queryByText('Fixture')).not.toBeInTheDocument();
  expect(screen.queryByText('Conf')).not.toBeInTheDocument();
  expect(screen.queryByText('Already assigned')).not.toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'entityManagement.otrosReview' })).toHaveAttribute('aria-selected','true');
  expect(screen.queryByText('entityManagement.pendingEmpty')).not.toBeInTheDocument();
});

it('opens pending entity via pencil or double click; consults internal evidence before public search', async () => {
  const calls = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('/analyze-statement') ? { results: [
    { state: 'pending', entity: { name: 'Fixture business', evidence: { relationship: null, roles: [], ruleCount: 0, accounts: [{ code: '1000', name: 'Fixture account' }] } } },
  ] } : url.includes('/classify-entity') ? { data: [] } : { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } } }));
  vi.stubGlobal('fetch', calls);
  const user = userEvent.setup();
  render(<EntityManagementPage />);
  await user.click(await screen.findByRole('tab', { name: 'entityManagement.otrosReview' }));
  await user.click(await screen.findByRole('button', { name: 'entityManagement.edit.title: Fixture business' }));
  expect(await screen.findByRole('dialog')).toBeVisible();
  expect(screen.getByRole('textbox', { name: 'entityManagement.edit.roleLabel' }).tagName).toBe('TEXTAREA');
  await user.click(screen.getByRole('button', { name: 'entityManagement.pendingAnalyze' }));
  expect(await screen.findByText('entityManagement.pendingInternalFound')).toBeVisible();
  expect(screen.getByText('1000 · Fixture account')).toBeVisible();
  expect(calls.mock.calls.some(([url]) => url.includes('public-business'))).toBe(false);
  await user.click(screen.getByRole('button', { name: 'common.cancel' }));
  await user.dblClick(screen.getByText('Fixture business'));
  expect(await screen.findByRole('dialog')).toBeVisible();
});

it('searches only the public business name and saves only after an explicit user action', async () => {
  let saved = false;
  const calls = vi.fn(async (url: string, options?: RequestInit) => {
    if (url.includes('/api/ai-assistant/memory') && options?.method === 'POST') saved = true;
    return { ok: true, json: async () => url.includes('/analyze-statement') ? { results: [
      { state: 'pending', entity: { name: 'Fixture business', ...(saved && { rememberedRelationship: 'Supplier' }) }, description: 'Private bank reference', amount: 935 },
    ] } : url.includes('/public-business') ? { candidates: [{ name: 'Fixture company', summary: 'Equipment rental', url: 'https://example.com/company' }] } : url.includes('/classify-entity') ? { data: [] } : { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } } };
  });
  vi.stubGlobal('fetch', calls);
  const user = userEvent.setup();
  render(<EntityManagementPage />);
  await user.click(await screen.findByRole('tab', { name: 'entityManagement.otrosReview' }));
  await user.dblClick(await screen.findByText('Fixture business'));
  await user.click(screen.getByRole('button', { name: 'entityManagement.pendingAnalyze' }));
  expect(await screen.findByText('Equipment rental')).toBeVisible();
  const request = calls.mock.calls.find(([url]) => url.includes('/public-business'));
  expect(JSON.parse(request![1]!.body as string)).toEqual({ publicName: 'Fixture business', manual: true });
  expect(saved).toBe(false);
  expect(screen.getByRole('textbox', { name: 'entityManagement.edit.roleLabel' })).toHaveValue('');
  await user.click(screen.getByRole('button', { name: 'entityManagement.pendingUseDescription' }));
  expect(screen.getByRole('textbox', { name: 'entityManagement.edit.roleLabel' })).toHaveValue('Equipment rental');
  expect(screen.getByRole('button', { name: 'entityManagement.pendingAnalyze' })).toHaveClass('bg-orange-700', 'text-white');
  await user.clear(screen.getByRole('textbox', { name: 'entityManagement.edit.roleLabel' }));
  await user.type(screen.getByRole('textbox', { name: 'entityManagement.edit.roleLabel' }), 'Supplier');
  expect(saved).toBe(false);
  await user.click(screen.getByRole('button', { name: 'entityManagement.edit.save' }));
  await waitFor(() => expect(screen.queryByText('Fixture business')).not.toBeInTheDocument());
  const confirmation = calls.mock.calls.find(([url, opts]) => url.includes('/api/ai-assistant/memory') && opts?.method === 'POST');
  expect(JSON.parse(confirmation![1]!.body as string)).toMatchObject({ companyId: 'test-company', decision: 'approve', scope: 'bank_relationship', createOnly: true, proposal: { title: 'Fixture business', content: 'Fixture business: Supplier' } });
});
it('when sources cannot identify a pending business, offers a single manual relationship and no more search buttons', async () => {
  const calls = vi.fn(async (url: string, _options?: RequestInit) => ({ok:true,json:async () => url.includes('/analyze-statement') ? {results:[
    {state:'pending',entity:{name:'Fixture 6789/REF'},description:'Private bank information',amount:1123}
  ]} : url.includes('/public-business') ? {candidates:[]} : url.includes('/classify-entity') ? {data:[]} : {data:[],pagination:{page:1,limit:20,total:0,totalPages:1}}}));
  vi.stubGlobal('fetch',calls);
  const user = userEvent.setup();
  render(<EntityManagementPage />);
  await user.click(await screen.findByRole('tab',{name:'entityManagement.otrosReview'}));
  await user.dblClick(await screen.findByText('Fixture 6789/REF'));
  await user.click(screen.getByRole('button',{name:'entityManagement.pendingAnalyze'}));
  expect(await screen.findByText('entityManagement.pendingIdentifyEntity')).toBeVisible();
  expect(screen.queryByRole('link',{name:'entityManagement.pendingSearchGoogle'})).not.toBeInTheDocument();
  expect(screen.getAllByRole('button',{name:'entityManagement.pendingAnalyze'})).toHaveLength(1);
  expect(screen.getByText('entityManagement.pendingManualRelation')).toBeVisible();
  const request = calls.mock.calls.find(([url]) => url.includes('/public-business'));
  expect(request![0]).toContain('source=entity');
  expect(JSON.parse(request![1]!.body as string)).toEqual({publicName:'Fixture',manual:true});
  expect(calls.mock.calls.some(([url]) => url.includes('google.com') || url.includes('/ai-assistant/memory'))).toBe(false);
  expect(screen.getByRole('textbox',{name:'entityManagement.edit.roleLabel'})).toBeVisible();
});
it('shows an open registry identity without offering it as an activity', async () => {
  const calls = vi.fn(async (url: string) => ({ok:true,json:async () => url.includes('/analyze-statement') ? {results:[
    {state:'pending',entity:{name:'Fixture'}}
  ]} : url.includes('/public-business') ? {candidates:[{name:'Fixture LLC',summary:'Legal name registered in GLEIF.',url:'https://api.gleif.org/api/v1/lei-records/12345678901234567890',identityOnly:true}]} : url.includes('/classify-entity') ? {data:[]} : {data:[],pagination:{page:1,limit:20,total:0,totalPages:1}}}));
  vi.stubGlobal('fetch',calls);
  const user = userEvent.setup();
  render(<EntityManagementPage />);
  await user.click(await screen.findByRole('tab',{name:'entityManagement.otrosReview'}));
  await user.dblClick(await screen.findByText('Fixture'));
  await user.click(screen.getByRole('button',{name:'entityManagement.pendingAnalyze'}));
  expect(await screen.findByText('entityManagement.pendingIdentityOnly')).toBeVisible();
  expect(screen.queryByRole('button',{name:'entityManagement.pendingUseDescription'})).not.toBeInTheDocument();
  expect(screen.getByRole('textbox',{name:'entityManagement.edit.roleLabel'})).toHaveValue('');
  expect(calls.mock.calls.some(([url]) => url.includes('/ai-assistant/memory'))).toBe(false);
});
