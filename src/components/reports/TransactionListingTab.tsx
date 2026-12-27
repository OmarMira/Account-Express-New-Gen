'use client';
import { SortableTableHead, useListSort } from '@/components/ui/sortable-table-head';
import { CompanyDateInput } from '@/components/ui/company-date-input';
import { CompanyDate } from '@/components/ui/company-date';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Download, FileText, RefreshCw } from 'lucide-react';
import { useLanguageStore } from '@/store/language-store';
import { formatCurrency } from '@/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { itemVariants, type TransactionResponse, type GlAccount } from '@/lib/types/reports';

export function TransactionListingTab({ companyId }: { companyId?: string }) {
  const t = useLanguageStore((s) => s.t);
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(thirtyDaysAgo);
  const [endDate, setEndDate] = useState(today);
  const [glAccountId, setGlAccountId] = useState('');
  const [includeDescriptions, setIncludeDescriptions] = useState(false);
  const [page, setPage] = useState(1);
  const entrySort = useListSort<'date' | 'reference' | 'description'>({ column: 'date', order: 'desc' });
  const toggleEntrySort: typeof entrySort.toggle = (column, first) => { setPage(1); entrySort.toggle(column, first); };
  const [data, setData] = useState<TransactionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch GL accounts for filter
  useEffect(() => {
    if (!companyId) return;
    fetch(`/api/journal/accounts?companyId=${companyId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((json) => {
        const list = Array.isArray(json) ? json : (json.data ?? []);
        setGlAccounts(list);
      })
      .catch(() => {});
  }, [companyId]);

  useEffect(() => {
    if (!companyId || !startDate || !endDate) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const params = new URLSearchParams({ companyId, startDate, endDate, page: String(page), limit: '25' });
        if (glAccountId) params.set('glAccountId', glAccountId);
        if (entrySort.sort) { params.set('sortBy', entrySort.sort.column); params.set('sortOrder', entrySort.sort.order); }
        const res = await fetch(`/api/reports/transactions?${params}`);
        if (res.ok && !cancelled) setData(await res.json());
      } catch { /* ignore */ }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [companyId, startDate, endDate, glAccountId, page, refreshKey, entrySort.sort]);

  function handleExport(format: 'csv' | 'pdf', type: 'transactions' | 'accountant_handoff' = 'transactions') {
    if (!companyId || !startDate || !endDate) return;
    const base = format === 'csv' ? '/api/export/csv' : '/api/export/pdf';
    const params = new URLSearchParams({ type, companyId, startDate, endDate });
    if (type === 'transactions' && glAccountId) params.set('glAccountId', glAccountId);
    if (type === 'accountant_handoff' && includeDescriptions) params.set('includeDescriptions', '1');
    window.open(`${base}?${params}`, '_blank');
  }

  const flatRows = (data?.data ?? []).flatMap((entry) =>
    entry.lines.map((line) => ({
      entryId: entry.id, entryDate: entry.date, entryRef: entry.reference, entryDesc: entry.description,
      ...line,
    })),
  );

  return (
    <motion.div variants={itemVariants} className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle data-context-help="reports.transactions">{t('reports.transactionListing')}</CardTitle>
              <CardDescription><CompanyDate value={startDate} /> — <CompanyDate value={endDate} /></CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" data-context-help="reports.csv" onClick={() => handleExport('csv')}>
                <Download className="size-4 mr-1" /> CSV
              </Button>
              <Button variant="outline" size="sm" data-context-help="reports.pdf" onClick={() => handleExport('pdf')}>
                <Download className="size-4 mr-1" /> PDF
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div data-context-help="reports.handoff" className="space-y-2 rounded-md border p-3">
            <p className="text-sm font-medium">{t('reports.accountantHandoff')}</p>
            <p className="text-xs text-muted-foreground">{t('reports.accountantScope')}</p>
            <label data-context-help="reports.descriptions" className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={includeDescriptions} onChange={event => setIncludeDescriptions(event.target.checked)} />
              {t('reports.accountantDescriptions')}
            </label>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={!companyId || !startDate || !endDate}
                data-context-help="reports.handoffCsv" onClick={() => handleExport('csv', 'accountant_handoff')}>{t('reports.accountantCsv')}</Button>
              <Button variant="outline" size="sm" disabled={!companyId || !startDate || !endDate}
                data-context-help="reports.handoffPdf" onClick={() => handleExport('pdf', 'accountant_handoff')}>{t('reports.accountantPrint')}</Button>
            </div>
          </div>
          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div data-context-help="journal.from" className="flex items-center gap-2">
              <Label className="text-sm">{t('reports.from')}</Label>
              <CompanyDateInput value={startDate} onValueChange={dateValue => { setStartDate(dateValue); setPage(1); }} className="w-36" />
            </div>
            <div data-context-help="journal.to" className="flex items-center gap-2">
              <Label className="text-sm">{t('reports.to')}</Label>
              <CompanyDateInput value={endDate} onValueChange={dateValue => { setEndDate(dateValue); setPage(1); }} className="w-36" />
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-sm">{t('reports.glAccountFilter')}</Label>
              <Select value={glAccountId} onValueChange={(v) => { setGlAccountId(v === '__all__' ? '' : v); setPage(1); }}>
                <SelectTrigger data-context-help="movements.account" className="w-48">
                  <SelectValue placeholder={t('reports.allAccounts')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">{t('reports.allAccounts')}</SelectItem>
                  {glAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      <span className="font-mono text-primary-text">{a.code}</span> — {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" data-context-help="reports.refresh" onClick={() => setRefreshKey((k) => k + 1)} disabled={loading}>
              <RefreshCw className={`size-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </Button>
          </div>

          {/* Table */}
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (<Skeleton key={i} className="h-8 w-full" />))}
            </div>
          ) : flatRows.length > 0 ? (
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableTableHead className="w-[100px]" helpKey="journal.date" column="date" first="desc" sort={entrySort.sort} toggle={toggleEntrySort} label={t('common.date')} />
                    <SortableTableHead className="w-[100px]" helpKey="journal.reference" column="reference" first="asc" sort={entrySort.sort} toggle={toggleEntrySort} label={t('common.reference')} />
                    <SortableTableHead helpKey="journal.description" column="description" first="asc" sort={entrySort.sort} toggle={toggleEntrySort} label={t('common.description')} />
                    <TableHead data-context-help="accounts.code" className="w-[100px]">{t('accounts.accountCode')}</TableHead>
                    <TableHead data-context-help="accounts.name" className="hidden lg:table-cell">{t('accounts.accountName')}</TableHead>
                    <TableHead data-context-help="journal.debit" className="text-right w-[110px]">{t('accounts.debit')}</TableHead>
                    <TableHead data-context-help="journal.credit" className="text-right w-[110px]">{t('accounts.credit')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {flatRows.map((row) => (
                    <TableRow data-context-help="reports.transactions" key={row.id}>
                      <TableCell data-context-help="journal.date" className="whitespace-nowrap"><CompanyDate value={row.entryDate} /></TableCell>
                      <TableCell data-context-help="journal.reference" className="font-mono text-muted-foreground">{row.entryRef || '—'}</TableCell>
                      <TableCell data-context-help="journal.description" data-context-help-detail={row.entryDesc} className="max-w-[200px] truncate">{row.entryDesc}</TableCell>
                      <TableCell data-context-help="accounts.code" className="font-mono text-primary-text">{row.accountCode}</TableCell>
                      <TableCell data-context-help="accounts.name" className="hidden lg:table-cell max-w-[180px] truncate">{row.accountName}</TableCell>
                      <TableCell data-context-help="journal.debit" className="text-right font-mono">{row.debit > 0 ? formatCurrency(row.debit) : ''}</TableCell>
                      <TableCell data-context-help="journal.credit" className="text-right font-mono">{row.credit > 0 ? formatCurrency(row.credit) : ''}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="size-12 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">{t('reports.noData')}</p>
            </div>
          )}

          {/* Pagination */}
          {data && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {t('reports.showing')} {(data.pagination.page - 1) * data.pagination.limit + 1}–
                {Math.min(data.pagination.page * data.pagination.limit, data.pagination.totalCount)} {t('reports.of')} {data.pagination.totalCount}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} data-context-help="reports.prev" onClick={() => setPage((p) => p - 1)}>
                  {t('common.previous')}
                </Button>
                <span className="px-3 py-1">{t('reports.page')} {page} {t('reports.of')} {data.pagination.totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= data.pagination.totalPages} data-context-help="reports.next" onClick={() => setPage((p) => p + 1)}>
                  {t('common.next')}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
