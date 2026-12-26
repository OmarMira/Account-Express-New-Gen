'use client';

import { useMemo } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { resolveCompanyDateFormat } from '@/lib/company-date-format';
import { formatAccountingDate, formatDate } from '@/lib/format';

/** Reactive tenant-scoped presentation; no separate or global format cache. */
export function useCompanyDateFormat() {
  return useAuthStore((state) => resolveCompanyDateFormat(state.activeCompany));
}

export function useCompanyDates() {
  const dateFormat = useCompanyDateFormat();
  return useMemo(() => ({
    dateFormat,
    formatAccountingDate: (date: string | Date) => formatAccountingDate(date, dateFormat),
    formatDate: (date: string | Date, timeZone?: string) => formatDate(date, dateFormat, timeZone),
  }), [dateFormat]);
}
