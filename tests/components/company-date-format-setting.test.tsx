// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { ContextualHelpProvider, HelpNavButton } from '@/components/app/ContextualHelp';
import en from '@/i18n/locales/en';
import { CompanyDateFormatSetting } from '@/components/spa/settings/CompanyDateFormatSetting';

const tFn = (key:string) => key.startsWith('contextHelp.') ? key.split('.').reduce<unknown>((v,p) => (v as Record<string,unknown>)?.[p], en) as string ?? key : key;
vi.mock('@/store/language-store', () => ({ useLanguageStore: (select: (s: { t: (key: string) => string }) => unknown) => select({ t: tFn }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('CompanyDateFormatSetting', () => {
  it('does not save date format while F1 help is active', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ok:true,json:async()=>({company:{id:'a',dateFormat:'DMY'}})});
    vi.stubGlobal('fetch',fetchMock);
    const rect = vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,100,32));
    try {
      render(<ContextualHelpProvider available scope="settings"><HelpNavButton/><CompanyDateFormatSetting companyId="a" initialValue="MDY" canEdit /></ContextualHelpProvider>);
      const select = screen.getByRole('combobox');
      fireEvent.change(select,{target:{value:'DMY'}});
      fireEvent.keyDown(window,{key:'F1'});
      fireEvent.click(screen.getByRole('button',{name:'common.save'}));
      expect(screen.getByTestId('context-help-popover')).toHaveTextContent('Date format');
      expect(fetchMock).not.toHaveBeenCalled();
      fireEvent.keyDown(window,{key:'Escape'});
      fireEvent.click(screen.getByRole('button',{name:'common.save'}));
      await waitFor(()=>expect(fetchMock).toHaveBeenCalledOnce());
    } finally {cleanup();rect.mockRestore();}
  });
  it('saves selected format for the exact company independently of address', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ company: { id: 'a', dateFormat: 'DMY' } }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<CompanyDateFormatSetting companyId="a" initialValue="MDY" canEdit />);
    const select = screen.getByRole('combobox', { name: 'settings.dateFormat' });
    expect(select).toHaveValue('MDY');
    expect(screen.getAllByRole('option')).toHaveLength(3);
    fireEvent.change(select, { target: { value: 'DMY' } });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'common.save' })).toBeDisabled());
    expect(fetchMock).toHaveBeenCalledWith('/api/settings?companyId=a', {
      method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-company-id': 'a' },
      body: JSON.stringify({ dateFormat: 'DMY' }),
    });
  });
  it('renders read-only for users without permission', () => {
    render(<CompanyDateFormatSetting companyId="b" initialValue="ISO" canEdit={false} />);
    expect(screen.getByRole('combobox')).toHaveValue('ISO');
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
  it('does not report saved when request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(<CompanyDateFormatSetting companyId="a" initialValue="MDY" canEdit />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'ISO' } });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'common.save' })).toBeEnabled());
  });
});
