// @vitest-environment jsdom
import { renderHook, act, cleanup } from '@testing-library/react';
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { useAuthStore, type Company, type User } from '@/store/auth-store';
import { useCompanyDates } from '@/hooks/use-company-dates';

const company = (id: string, dateFormat?: Company['dateFormat']): Company => ({
  id, dateFormat, legalName: id, taxId: null, isOnboardingComplete: true, role: 'company_admin',
});
const user: User = { id: 'test', email: 'test@example.com', firstName: 'Test', lastName: 'Only', role: 'user' };
const response = (companies: Company[]) => ({ ok: true, json: async () => ({ user, companies }) });

beforeEach(() => useAuthStore.getState().logout());
afterEach(() => { cleanup(); useAuthStore.getState().logout(); vi.unstubAllGlobals(); });

describe('reactive company date presentation', () => {
  it('uses the selected company and no tenant preference outside company scope', () => {
    const { result } = renderHook(() => useCompanyDates());
    const value = '2026-04-05T00:00:00Z';
    expect(result.current.formatAccountingDate(value)).toBe('2026-04-05');
    act(() => useAuthStore.getState().setActiveCompany(company('a', 'DMY')));
    expect(result.current.formatAccountingDate(value)).toBe('05/04/2026');
    act(() => useAuthStore.getState().setActiveCompany(company('b', 'MDY')));
    expect(result.current.formatAccountingDate(value)).toBe('04/05/2026');
    act(() => useAuthStore.getState().setActiveCompany(company('legacy')));
    expect(result.current.dateFormat).toBe('MDY');
    act(() => useAuthStore.getState().logout());
    expect(result.current.dateFormat).toBe('ISO');
  });

  it('applies a confirmed settings change only for matching company', () => {
    const { result } = renderHook(() => useCompanyDates());
    act(() => useAuthStore.getState().setActiveCompany(company('a', 'MDY')));
    act(() => useAuthStore.getState().setActiveCompanyDateFormat('a', 'DMY'));
    expect(result.current.dateFormat).toBe('DMY');
    act(() => useAuthStore.getState().setActiveCompany(company('b', 'MDY')));
    act(() => useAuthStore.getState().setActiveCompanyDateFormat('a', 'ISO'));
    expect(result.current.dateFormat).toBe('MDY');
  });

  it('refreshes a selected company with authoritative session preference', async () => {
    const { result } = renderHook(() => useCompanyDates());
    act(() => useAuthStore.getState().setActiveCompany(company('a', 'MDY')));
    act(() => useAuthStore.getState().setCurrentView('dashboard'));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([company('a', 'DMY')])));
    await act(async () => useAuthStore.getState().hydrate());
    expect(result.current.dateFormat).toBe('DMY');
  });

  it('does not replace a confirmed setting or a switched tenant with an older hydration result', async () => {
    const { result } = renderHook(() => useCompanyDates());
    act(() => useAuthStore.getState().setActiveCompany(company('a', 'MDY')));
    act(() => useAuthStore.getState().setCurrentView('dashboard'));
    let resolve!: (value: unknown) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise(r => { resolve = r; })));
    const pending = useAuthStore.getState().hydrate();
    act(() => useAuthStore.getState().setActiveCompany(company('b', 'DMY')));
    act(() => useAuthStore.getState().setActiveCompanyDateFormat('b', 'ISO'));
    await act(async () => { resolve(response([company('a', 'MDY'),company('b','DMY')])); await pending; });
    expect(useAuthStore.getState().activeCompany?.id).toBe('b');
    expect(result.current.dateFormat).toBe('ISO');
  });
});
