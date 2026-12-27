'use client';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';
import { CompanyDateInput } from '@/components/ui/company-date-input';
import { CompanyDate } from '@/components/ui/company-date';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, Download, Printer, RefreshCw,
} from 'lucide-react';
import { useLanguageStore } from '@/store/language-store';
import { formatCurrency } from '@/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter,
} from '@/components/ui/table';
import { itemVariants, type TrialBalanceResponse, accountTypeColor } from '@/lib/types/reports';

export function TrialBalanceTab({ companyId }: { companyId?: string }) {
  const t = useLanguageStore((s) => s.t);
  const tableSort = useListSort<'code' | 'name' | 'type' | 'debit' | 'credit' | 'balance'>();
  const [asOfDate, setAsOfDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<TrialBalanceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!companyId || !asOfDate) return;
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const params = new URLSearchParams({ companyId, asOfDate });
        const res = await fetch(`/api/reports/trial-balance?${params}`);
        if (res.ok && !cancelled) setData(await res.json());
      } catch { /* ignore */ }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [companyId, asOfDate, refreshKey]);

  function handleExport(format: 'csv' | 'pdf') {
    if (!companyId || !asOfDate) return;
    const url =
      format === 'csv'
        ? `/api/export/csv?type=trial_balance&companyId=${companyId}&asOfDate=${asOfDate}`
        : `/api/export/pdf?type=trial_balance&companyId=${companyId}&asOfDate=${asOfDate}`;
    window.open(url, '_blank');
  }

  function handlePrint() { window.print(); }

  return (
    <motion.div variants={itemVariants} className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle data-context-help="reports.trial">{t('reports.trialBalance')}</CardTitle>
              <CardDescription>{t('reports.asOf')}: <CompanyDate value={asOfDate} /></CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <div data-context-help="reports.asOf" className="flex items-center gap-2">
                <Label htmlFor="asOfDate" className="whitespace-nowrap text-sm">{t('reports.asOfDate')}</Label>
                <CompanyDateInput id="asOfDate" value={asOfDate} onValueChange={dateValue => setAsOfDate(dateValue)} className="w-40" />
              </div>
              <Button variant="outline" size="sm" data-context-help="reports.refresh" onClick={() => setRefreshKey((k) => k + 1)} disabled={loading || !asOfDate}>
                <RefreshCw className={`size-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                {t('common.refresh')}
              </Button>
              <Button variant="outline" size="sm" data-context-help="reports.csv" onClick={() => handleExport('csv')} disabled={!asOfDate}>
                <Download className="size-4 mr-1" /> CSV
              </Button>
              <Button variant="outline" size="sm" data-context-help="reports.pdf" onClick={() => handleExport('pdf')} disabled={!asOfDate}>
                <Download className="size-4 mr-1" /> PDF
              </Button>
              <Button variant="outline" size="sm" data-context-help="reports.print" onClick={handlePrint} disabled={!asOfDate}>
                <Printer className="size-4 mr-1" /> {t('reports.print')}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (<Skeleton key={i} className="h-8 w-full" />))}
            </div>
          ) : data && data.accounts.length > 0 ? (
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableTableHead className="w-[120px]" helpKey="accounts.code" column="code" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('reports.accountCode')} />
                    <SortableTableHead helpKey="accounts.name" column="name" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('reports.accountName')} />
                    <SortableTableHead helpKey="accounts.accountType" column="type" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('reports.accountType')} />
                    <SortableTableHead className="text-right" helpKey="journal.debit" column="debit" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('reports.debit')} />
                    <SortableTableHead className="text-right" helpKey="journal.credit" column="credit" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('reports.credit')} />
                    <SortableTableHead className="text-right" helpKey="reports.balance" column="balance" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('reports.netBalance')} />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortListRows(data.accounts, tableSort.sort, {code: a => a.code, name: a => a.name, type: a => a.accountType, debit: a => a.debit, credit: a => a.credit, balance: a => a.balance}).map((acc) => (
                    <TableRow data-context-help="reports.trial" data-context-help-detail={`${acc.code} · ${acc.name}`} key={acc.code}>
                      <TableCell data-context-help="accounts.code" data-context-help-detail={acc.code} className="font-mono text-primary-text">{acc.code}</TableCell>
                      <TableCell data-context-help="accounts.name" data-context-help-detail={acc.name} className="font-medium">{acc.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={accountTypeColor(acc.accountType)}>
                          {t(`accounts.${acc.accountType}`)}
                        </Badge>
                      </TableCell>
                      <TableCell data-context-help="journal.debit" className="text-right font-mono">{acc.debit > 0 ? formatCurrency(acc.debit) : '—'}</TableCell>
                      <TableCell data-context-help="journal.credit" className="text-right font-mono">{acc.credit > 0 ? formatCurrency(acc.credit) : '—'}</TableCell>
                      <TableCell data-context-help="reports.balance" data-context-help-detail={formatCurrency(acc.balance)} className={`text-right font-mono font-semibold ${acc.balance >= 0 ? 'text-success-text' : 'text-rose-600 dark:text-rose-400'}`}>
                        {formatCurrency(acc.balance)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="bg-primary/15">
                    <TableCell colSpan={3} className="font-bold">{t('common.total')}</TableCell>
                    <TableCell className="text-right font-mono font-bold">{formatCurrency(data.totalDebits)}</TableCell>
                    <TableCell className="text-right font-mono font-bold">{formatCurrency(data.totalCredits)}</TableCell>
                    <TableCell className="text-right font-mono font-bold">{formatCurrency(data.totalDebits - data.totalCredits)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <BarChart3 className="size-12 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">{t('reports.noData')}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
