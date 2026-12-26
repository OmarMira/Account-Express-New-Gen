'use client';

import { useCompanyDates } from '@/hooks/use-company-dates';

type Props = { value: string | Date | null | undefined; kind?: 'civil' | 'event' | 'timestamp'; timeZone?: string };

/** Presentation only. The canonical input is never rewritten. */
export function CompanyDate({ value, kind = 'civil', timeZone }: Props) {
  const { formatAccountingDate, formatDate } = useCompanyDates();
  if (!value) return <>—</>;
  if (kind === 'civil') return <>{formatAccountingDate(value)}</>;
  const day = formatDate(value, timeZone);
  if (kind === 'event' || day === '—') return <>{day}</>;
  const instant = typeof value === 'string' ? new Date(value) : value;
  return <>{day} · {instant.toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit', second:'2-digit', ...(timeZone && {timeZone})})}</>;
}
