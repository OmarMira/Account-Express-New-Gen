// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { QueryProvider } from '@/components/providers/query-provider';
import { useAuthStore, type Company, type User } from '@/store/auth-store';

const user = (id: string): User => ({ id, email: id + '@example.test', firstName: 'Synthetic', lastName: 'User', role: 'user' });
const company = (id: string): Company => ({ id, legalName: 'Synthetic ' + id, taxId: null, isOnboardingComplete: true, role: 'employee' });
let client: QueryClient;
const key = ['synthetic-company-data'];

function Capture() { client = useQueryClient(); return null; }

beforeEach(() => { useAuthStore.getState().logout(); });
afterEach(() => { cleanup(); useAuthStore.getState().logout(); });

describe('query cache session isolation', () => {
  it('discards cached values on logout, new user in same company and direct company switch, but not same-company profile edits', () => {
    useAuthStore.getState().login(user('first'));
    useAuthStore.getState().setActiveCompany(company('a'));
    render(<QueryProvider><Capture /></QueryProvider>);
    client.setQueryData(key, 'old company data');
    act(() => useAuthStore.getState().setActiveCompany({ ...company('a'), legalName: 'Updated name' }));
    expect(client.getQueryData(key)).toBe('old company data');
    act(() => useAuthStore.getState().setActiveCompany(company('b')));
    expect(client.getQueryData(key)).toBeUndefined();
    client.setQueryData(key, 'b only');
    act(() => useAuthStore.getState().setActiveCompany(company('a')));
    expect(client.getQueryData(key)).toBeUndefined();
    client.setQueryData(key, 'first user');
    act(() => useAuthStore.getState().login(user('second')));
    expect(client.getQueryData(key)).toBeUndefined();
    act(() => useAuthStore.getState().setActiveCompany(company('a')));
    client.setQueryData(key, 'second user');
    act(() => useAuthStore.getState().logout());
    expect(client.getQueryData(key)).toBeUndefined();
  });

  it('discards cache if company permission changes without changing ID', () => {
    useAuthStore.getState().login(user('first'));
    useAuthStore.getState().setActiveCompany(company('a'));
    render(<QueryProvider><Capture /></QueryProvider>);
    client.setQueryData(key, 'employee data');
    act(() => useAuthStore.getState().setActiveCompany({ ...company('a'), role: 'viewer' }));
    expect(client.getQueryData(key)).toBeUndefined();
  });

  it('cannot restore an old query result released after leaving its company', async () => {
    let finish!: (value: string) => void;
    const pending = new Promise<string>(resolve => { finish = resolve; });
    useAuthStore.getState().login(user('first'));
    useAuthStore.getState().setActiveCompany(company('a'));
    function Pending() { useQuery({ queryKey: key, queryFn: () => pending }); return null; }
    const view = render(<QueryProvider><Capture /><Pending /></QueryProvider>);
    await waitFor(() => expect(client.isFetching()).toBe(1));
    act(() => useAuthStore.getState().setActiveCompany(company('b')));
    view.rerender(<QueryProvider><Capture /></QueryProvider>);
    await act(async () => { finish('old company late response'); await pending; });
    expect(client.getQueryData(key)).toBeUndefined();
  });
});
