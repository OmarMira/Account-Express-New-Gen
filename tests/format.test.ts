import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate, formatAccountingDate, formatNumber, cn } from '@/lib/format';

describe('formatCurrency', () => {
  it('formats positive amount', () => {
    expect(formatCurrency(1234.56)).toBe('$1,234.56');
  });

  it('formats negative amount with minus before dollar sign', () => {
    expect(formatCurrency(-1234.56)).toBe('-$1,234.56');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('$0.00');
  });

  it('formats whole number with two decimal places', () => {
    expect(formatCurrency(100)).toBe('$100.00');
  });

  it('formats large numbers with thousands separators', () => {
    expect(formatCurrency(1_000_000.5)).toBe('$1,000,000.50');
  });

  it('formats small decimal', () => {
    expect(formatCurrency(0.1)).toBe('$0.10');
  });

  it('formats negative whole number', () => {
    expect(formatCurrency(-500)).toBe('-$500.00');
  });
});

describe('formatDate', () => {
  it('formats a date string (midday to avoid timezone offset)', () => {
    expect(formatDate('2026-01-15T12:00:00Z')).toBe('Jan 15, 2026');
  });

  it('formats a Date object', () => {
    expect(formatDate(new Date(2026, 0, 15))).toBe('Jan 15, 2026');
  });

  it('formats end of year', () => {
    expect(formatDate('2026-12-31T12:00:00Z')).toBe('Dec 31, 2026');
  });

  it('formats first day of year', () => {
    expect(formatDate('2026-01-01T12:00:00Z')).toBe('Jan 1, 2026');
  });

  it('handles Date with time component', () => {
    expect(formatDate(new Date(2026, 5, 18, 14, 30, 0))).toBe('Jun 18, 2026');
  });

  it('returns Invalid Date for unparseable string', () => {
    expect(formatDate('not-a-date')).toBe('Invalid Date');
  });
});

describe('formatNumber', () => {
  it('formats integer with thousands separator', () => {
    expect(formatNumber(1234)).toBe('1,234');
  });

  it('formats large number', () => {
    expect(formatNumber(987654321)).toBe('987,654,321');
  });

  it('formats decimal number', () => {
    expect(formatNumber(1234.56)).toBe('1,234.56');
  });

  it('formats zero', () => {
    expect(formatNumber(0)).toBe('0');
  });

  it('formats negative number', () => {
    expect(formatNumber(-5000)).toBe('-5,000');
  });

  it('formats small number', () => {
    expect(formatNumber(42)).toBe('42');
  });
});

describe('cn', () => {
  it('joins multiple class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('filters out null values', () => {
    expect(cn('foo', null, 'bar')).toBe('foo bar');
  });

  it('filters out undefined values', () => {
    expect(cn('foo', undefined, 'bar')).toBe('foo bar');
  });

  it('filters out false values', () => {
    expect(cn('foo', false, 'bar')).toBe('foo bar');
  });

  it('returns empty string for all falsy values', () => {
    expect(cn(null, undefined, false)).toBe('');
  });

  it('returns empty string for no arguments', () => {
    expect(cn()).toBe('');
  });

  it('handles mixed falsy values', () => {
    expect(cn('a', null, undefined, false, 'b')).toBe('a b');
  });

  it('handles single argument', () => {
    expect(cn('only')).toBe('only');
  });
});

describe('formatAccountingDate', () => {
  it('preserves date-only input and midnight UTC on the first and last day of a period', () => {
    expect(formatAccountingDate('2025-03-31')).toBe('Mar 31, 2025');
    expect(formatAccountingDate('2025-03-15T00:00:00.000Z')).toBe('Mar 15, 2025');
    expect(formatAccountingDate('2025-03-20T00:00:00.000Z')).toBe('Mar 20, 2025');
    expect(formatAccountingDate(new Date('2025-01-01T00:00:00Z'))).toBe('Jan 1, 2025');
  });
  it('uses calendar date semantics without changing local event timestamp formatting', () => {
    const instant = new Date('2025-03-31T00:00:00Z');
    expect(formatAccountingDate(instant)).toBe('Mar 31, 2025');
    expect(formatDate(instant)).toBe(instant.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
  });
});

describe('explicit company date presentation', () => {
  it.each([
    ['MDY', '04/05/2026'],
    ['DMY', '05/04/2026'],
    ['ISO', '2026-04-05'],
  ] as const)('formats the same accounting date in %s without changing it', (format, expected) => {
    const instant = new Date('2026-04-05T00:00:00.000Z');
    expect(formatAccountingDate(instant, format)).toBe(expected);
    expect(formatAccountingDate('2026-04-05', format)).toBe(expected);
    expect(formatAccountingDate('2026-04-05T00:00:00.000Z', format)).toBe(expected);
    expect(instant.toISOString()).toBe('2026-04-05T00:00:00.000Z');
  });
  it('preserves accounting UTC day independently of event timezone', () => {
    const instant = new Date('2026-01-01T00:00:00Z');
    expect(formatAccountingDate(instant, 'DMY')).toBe('01/01/2026');
    expect(formatDate(instant, 'MDY', 'America/New_York')).toBe('12/31/2025');
    expect(formatDate(instant, 'DMY', 'Pacific/Kiritimati')).toBe('01/01/2026');
    expect(formatDate('2026-01-01', 'ISO', 'America/New_York')).toBe('2026-01-01');
    expect(instant.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });
  it('normalizes a declared-offset instant to its UTC accounting date', () => {
    expect(formatAccountingDate('2025-12-31T23:00:00-05:00', 'ISO')).toBe('2026-01-01');
  });
  it.each(['2026-02-30', '2025-02-29T00:00:00Z', '2026-04-31', '04/05/2026', 'not-a-date',
    '2026-01-01T24:00:00Z', '2026-01-01T00:00:00'])('rejects invalid or ambiguous input %s', value => {
    expect(formatAccountingDate(value, 'MDY')).toBe('—');
    expect(formatDate(value, 'DMY')).toBe('—');
  });
  it('preserves leap and boundary days', () => {
    expect(formatAccountingDate('2024-02-29', 'DMY')).toBe('29/02/2024');
    expect(formatAccountingDate('2026-12-31', 'MDY')).toBe('12/31/2026');
    expect(formatAccountingDate(new Date(NaN), 'ISO')).toBe('—');
  });
});
