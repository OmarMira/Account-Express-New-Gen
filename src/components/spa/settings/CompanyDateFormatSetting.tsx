'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useLanguageStore } from '@/store/language-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  COMPANY_DATE_FORMATS, COMPANY_DATE_FORMAT_EXAMPLES, isCompanyDateFormat, type CompanyDateFormat,
} from '@/lib/company-date-format';

type Props = { companyId: string; initialValue: CompanyDateFormat; canEdit: boolean; onSaved?: (value: CompanyDateFormat) => void };

export function CompanyDateFormatSetting({ companyId, initialValue, canEdit, onSaved }: Props) {
  const t = useLanguageStore((s) => s.t);
  const [saved, setSaved] = useState(initialValue);
  const [draft, setDraft] = useState(initialValue);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!canEdit || saving || draft === saved) return;
    setSaving(true);
    try {
      const response = await fetch('/api/settings?companyId=' + encodeURIComponent(companyId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-company-id': companyId },
        body: JSON.stringify({ dateFormat: draft }),
      });
      if (!response.ok) throw new Error('Date format not saved');
      const data = await response.json();
      if (data.company?.id !== companyId || data.company.dateFormat !== draft) {
        throw new Error('Date format response mismatch');
      }
      setSaved(draft);
      onSaved?.(draft);
      toast.success(t('settings.dateFormatSaved'));
    } catch {
      toast.error(t('settings.saveError'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('settings.dateFormat')}</CardTitle>
        <CardDescription>{t('settings.dateFormatDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label data-context-help="settings.dateFormat" htmlFor="company-date-format">{t('settings.dateFormat')}</Label>
          <select data-context-help="settings.dateFormat" id="company-date-format" className="h-9 rounded-md border bg-background px-3 text-sm"
            value={draft} disabled={!canEdit || saving} onChange={(event) => {
              if (isCompanyDateFormat(event.target.value)) setDraft(event.target.value);
            }}>
            {COMPANY_DATE_FORMATS.map((value) => (
              <option key={value} value={value}>{t('settings.dateFormat' + value)} · {COMPANY_DATE_FORMAT_EXAMPLES[value]}</option>
            ))}
          </select>
        </div>
        {canEdit && <Button type="button" data-context-help="settings.dateFormat" onClick={save} disabled={saving || draft === saved}>
          {saving ? t('settings.saving') : t('common.save')}
        </Button>}
      </CardContent>
    </Card>
  );
}
