'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuthStore } from '@/store/auth-store';

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: false,
          },
        },
      }),
  );

  useEffect(() => useAuthStore.subscribe((state, previous) => {
    // Clear synchronously on an identity/tenant/permission boundary. Profile
    // edits to the same authorized scope do not invalidate current data.
    if (state.isAuthenticated !== previous.isAuthenticated ||
        state.user?.id !== previous.user?.id || state.user?.role !== previous.user?.role ||
        state.activeCompany?.id !== previous.activeCompany?.id ||
        state.activeCompany?.role !== previous.activeCompany?.role) {
      queryClient.clear();
    }
  }), [queryClient]);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
