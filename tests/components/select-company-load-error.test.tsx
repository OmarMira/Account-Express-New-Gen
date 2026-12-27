// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SelectCompanyPage } from '@/components/spa/SelectCompanyPage';
import { useAuthStore } from '@/store/auth-store';
vi.mock('@/components/spa/ThemeToggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/spa/LanguageSelector', () => ({ LanguageSelector: () => null }));
const tFn=(k:string)=>k;
vi.mock('@/store/language-store', () => ({ useLanguageStore: (s: (x: { t: (k: string) => string }) => unknown) => s({ t: tFn }) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); useAuthStore.getState().logout(); });
const company = { id: 'lab', legalName: 'Existing company', taxId: null, isOnboardingComplete: true, dateFormat: 'MDY' };
it('F1 on company selection explains the company and prevents switching or logout', async () => {
    const fetchMock=vi.fn().mockResolvedValue({ok:true,json:async()=>({companies:[company]})});
    vi.stubGlobal('fetch',fetchMock);
    const rect=vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,100,32));
    try{
      render(<SelectCompanyPage/>);
      const choice=await screen.findByRole('button',{name:/Existing company/});
      fireEvent.keyDown(window,{key:'F1'});
      fireEvent.click(choice);
      expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Existing company');
      expect(useAuthStore.getState().activeCompany?.id).not.toBe('lab');
      fireEvent.click(screen.getByRole('button',{name:'auth.logout'}));
      expect(fetchMock.mock.calls.every(([url])=>url!=='/api/auth/logout')).toBe(true);
      fireEvent.keyDown(window,{key:'Escape'});
      fireEvent.click(choice);
      expect(useAuthStore.getState().activeCompany?.id).toBe('lab');
    } finally{cleanup();rect.mockRestore();}
});
describe('company list availability', () => {
  it('does not suggest creating a duplicate on HTTP failure and recovers on retry', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: false, status: 500 }).mockResolvedValueOnce({ ok: true, json: async () => ({ companies: [company] }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<SelectCompanyPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('selectCompany.loadFailed');
    expect(screen.queryByText('selectCompany.noCompanies')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'selectCompany.createCompanyBtn' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'common.retry' }));
    expect(await screen.findByRole('button', { name: 'Existing company' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('allows first company creation only from a confirmed empty list', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ companies: [] }) }));
    render(<SelectCompanyPage />);
    expect(await screen.findByRole('button', { name: 'selectCompany.createCompanyBtn' })).toBeInTheDocument();
  });
  it('treats malformed response as unavailable rather than empty', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ companies: null }) }));
    render(<SelectCompanyPage />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'selectCompany.createCompanyBtn' })).not.toBeInTheDocument();
  });
});
