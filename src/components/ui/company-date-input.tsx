'use client';

import { useState, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { CalendarDays } from 'lucide-react';
import { useCompanyDates } from '@/hooks/use-company-dates';
import { formatAccountingDate as formatCivil } from '@/lib/format';
import { civilDateFromParts } from '@/lib/accounting/civil-date';
import type { CompanyDateFormat } from '@/lib/company-date-format';
import { useLanguageStore } from '@/store/language-store';
import { useAuthStore } from '@/store/auth-store';

export function parseCompanyDateInput(text: string, format: CompanyDateFormat): string | null {
  const match = format === 'ISO'
    ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim())
    : /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [a,b,c] = match.slice(1).map(Number);
  const [year, month, day] = format === 'ISO' ? [a,b,c] : format === 'MDY' ? [c,a,b] : [c,b,a];
  return civilDateFromParts(year!, month!, day!)?.toISOString().slice(0,10) ?? null;
}

type Props = {
  value: string; onValueChange: (value: string) => void; id?: string; className?: string;
  disabled?: boolean; required?: boolean; min?: string; max?: string; formatOverride?: CompanyDateFormat;
  onValidityChange?: (valid: boolean) => void;
  retainOnInvalid?: boolean;
  'aria-label'?: string; 'data-testid'?: string;
};

/** A visible, company-formatted text field plus the existing browser calendar.
 * Parent state and APIs receive only canonical dates, never ambiguous text.
 */
export function CompanyDateInput({ value, onValueChange, id, className, disabled, required, min, max, formatOverride, onValidityChange, retainOnInvalid = false, ...props }: Props) {
  const { dateFormat: currentFormat, formatAccountingDate } = useCompanyDates();
  const dateFormat = formatOverride ?? currentFormat;
  const es = useLanguageStore(s => s.language) !== 'en';
  const companyId = useAuthStore(s => s.activeCompany?.id);
  const picker = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ text: string; canonical: string; format: CompanyDateFormat; companyId?: string } | null>(null);
  const display = draft?.canonical === value && draft.format === dateFormat && draft.companyId === companyId ? draft.text : value ? (formatOverride ? formatCivil(value, dateFormat) : formatAccountingDate(value)) : '';
  const valid = (text: string) => {
    const iso = parseCompanyDateInput(text, dateFormat);
    return iso && (!min || iso >= min) && (!max || iso <= max) ? iso : null;
  };
  const invalid = Boolean(display && !valid(display));
  const placeholder = dateFormat === 'ISO' ? (es ? 'AAAA-MM-DD' : 'YYYY-MM-DD') : dateFormat === 'MDY' ? (es ? 'MM/DD/AAAA' : 'MM/DD/YYYY') : (es ? 'DD/MM/AAAA' : 'DD/MM/YYYY');
  return <div className={className}>
    <div className="relative">
      <Input {...props} id={id} type="text" autoComplete="off" inputMode="text" placeholder={placeholder}
        value={display} disabled={disabled} required={required} aria-invalid={invalid || undefined}
        className="pr-9" onChange={(e) => {
          const text = e.target.value;
          const accepted = valid(text);
          const canonical = accepted ?? (text && retainOnInvalid ? value : '');
          setDraft({ text, canonical, format: dateFormat, companyId });
          onValidityChange?.(!text || Boolean(accepted));
          if (canonical !== value) onValueChange(canonical);
        }} />
      <div className="absolute right-0 top-0 flex h-full w-9 items-center justify-center">
        <button type="button" className="z-10 flex size-8 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={es ? 'Elegir en calendario' : 'Choose from calendar'} disabled={disabled}
          onClick={() => { try { picker.current?.showPicker(); } catch { picker.current?.focus(); } }}>
          <CalendarDays size={15} aria-hidden="true" />
        </button>
        <input ref={picker} type="date" tabIndex={-1} aria-hidden="true"
          className="absolute inset-0 h-full w-full opacity-0 pointer-events-none" value={value} min={min} max={max}
          disabled={disabled} onChange={(e) => {
            const iso = e.target.value;
            if (iso && ((!parseCompanyDateInput(iso, 'ISO')) || (min && iso < min) || (max && iso > max))) return;
            setDraft(null); onValidityChange?.(true); onValueChange(iso);
          }} />
      </div>
    </div>
    {invalid && <p role="alert" className="text-xs text-destructive">{es ? 'Fecha inválida' : 'Invalid date'} · {placeholder}</p>}
  </div>;
}
