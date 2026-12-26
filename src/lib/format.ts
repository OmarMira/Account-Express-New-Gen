import { civilDateFromString } from '@/lib/accounting/civil-date';
import type { CompanyDateFormat } from '@/lib/company-date-format';

/**
 * Format a number as USD currency.
 * Examples: 1234.56 → "$1,234.56" | -1234.56 → "-$1,234.56"
 */
export function formatCurrency(amount: number): string {
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}

/** Canonical date-only values must never use locale-dependent parsing. */
function canonicalDate(value: string | Date): Date | null {
  if (typeof value !== 'string') return Number.isFinite(value.getTime()) ? value : null;
  const day = civilDateFromString(value.slice(0, 10));
  if (!day) return null;
  if (value.length === 10) return day;
  // Timestamp inputs must declare their offset. Reject invalid calendar days
  // and time components instead of relying on Date's silent normalization.
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)) return null;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

function numericDate(year: string, month: string, day: string, format: CompanyDateFormat): string {
  const y = year.padStart(4, '0');
  const m = month.padStart(2, '0');
  const d = day.padStart(2, '0');
  switch (format) {
    case 'MDY': return m + '/' + d + '/' + y;
    case 'DMY': return d + '/' + m + '/' + y;
    case 'ISO': return y + '-' + m + '-' + d;
  }
}

/** Format an accounting day by explicit preference; never shift its UTC day. */
function formatCivilDate(date: string | Date, format: CompanyDateFormat): string {
  const parsed = canonicalDate(date);
  if (!parsed || parsed.getUTCFullYear() < 0 || parsed.getUTCFullYear() > 9999) return '—';
  return numericDate(String(parsed.getUTCFullYear()), String(parsed.getUTCMonth() + 1), String(parsed.getUTCDate()), format);
}

/** Format an event date in its usual local/explicit timezone, not as a civil day. */
function formatEventDate(date: string | Date, format: CompanyDateFormat, timeZone?: string): string {
  const parsed = canonicalDate(date);
  if (!parsed) return '—';
  if (typeof date === 'string' && date.length === 10) return formatCivilDate(date, format);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: '2-digit', day: '2-digit',
      ...(timeZone !== undefined && { timeZone }),
    }).formatToParts(parsed);
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value;
    const year = get('year'), month = get('month'), day = get('day');
    return year && month && day ? numericDate(year, month, day, format) : '—';
  } catch {
    return '—';
  }
}

/**
 * Format a date/timestamp for display. Omitted preference retains the existing
 * presentation until individual screens are migrated; explicit format is pure.
 */
export function formatDate(date: string | Date, format?: CompanyDateFormat, timeZone?: string): string {
  if (format !== undefined) return formatEventDate(date, format, timeZone);
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format an accounting calendar date, as stored and filtered in UTC.
 * Unlike event timestamps, this date must not shift with the viewer's timezone.
 */
export function formatAccountingDate(date: string | Date, format?: CompanyDateFormat): string {
  if (format !== undefined) return formatCivilDate(date, format);
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format a number with thousands separator.
 * Example: 1234 → "1,234"
 */
export function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

/**
 * Simple classname merger – filters out falsy values and joins with space.
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}
