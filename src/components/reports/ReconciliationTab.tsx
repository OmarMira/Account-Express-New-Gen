'use client';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';
import { CompanyDate } from '@/components/ui/company-date';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeftRight, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useLanguageStore } from '@/store/language-store';
import { formatCurrency } from '@/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { itemVariants, type ReconciliationResponse, type BankAccount } from '@/lib/types/reports';

export function ReconciliationTab({ companyId }: { companyId?: string }) {
  const t = useLanguageStore((s) => s.t);
  const tableSort = useListSort<'date' | 'description' | 'amount' | 'reference' | 'account'>();
  const [bankAccountId, setBankAccountId] = useState('');
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [data, setData] = useState<ReconciliationResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch bank accounts
  useEffect(() => {
    if (!companyId) return;
    fetch(`/api/dashboard?companyId=${companyId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((dash) => { if (dash?.bankAccounts) setBankAccounts(dash.bankAccounts); })
      .catch(() => {});
  }, [companyId]);

  useEffect(() => {
    if (!companyId || !bankAccountId) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/reports/reconciliation?companyId=${companyId}&bankAccountId=${bankAccountId}`);
        if (res.ok && !cancelled) setData(await res.json());
      } catch { /* ignore */ }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [companyId, bankAccountId]);

  function handleExport(format: 'csv' | 'pdf') {
    if (!companyId || !bankAccountId) return;
    const base = format === 'csv' ? '/api/export/csv' : '/api/export/pdf';
    const params = new URLSearchParams({ type: 'reconciliation', companyId, bankAccountId });
    window.open(`${base}?${params}`, '_blank');
  }

  return (
    <motion.div variants={itemVariants} className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle data-context-help="reports.reconciliation">{t('reports.reconciliationSummary')}</CardTitle>
              <CardDescription>{t('reports.selectBankAccount')}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={bankAccountId} onValueChange={setBankAccountId}>
                <SelectTrigger data-context-help="reconcile.account" className="w-56">
                  <SelectValue placeholder={t('reports.selectBankAccount')} />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((ba) => (
                    <SelectItem key={ba.id} value={ba.id}>{ba.accountName} — {ba.bankName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" data-context-help="reports.csv" onClick={() => handleExport('csv')} disabled={!bankAccountId}>
                <Download className="size-4 mr-1" /> CSV
              </Button>
              <Button variant="outline" size="sm" data-context-help="reports.pdf" onClick={() => handleExport('pdf')} disabled={!bankAccountId}>
                <Download className="size-4 mr-1" /> PDF
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!bankAccountId ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ArrowLeftRight className="size-12 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">{t('reports.selectBankAccount')}</p>
            </div>
          ) : loading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (<Skeleton key={i} className="h-8 w-full" />))}
            </div>
          ) : data ? (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card data-context-help="reports.total" data-context-help-detail={String(data.summary.totalTransactions)} className="border-primary/40">
                  <CardContent className="pt-4 pb-4">
                    <p className="text-xs text-muted-foreground">{t('reports.totalTransactions')}</p>
                    <p className="text-2xl font-bold text-primary-text">{data.summary.totalTransactions}</p>
                  </CardContent>
                </Card>
                <Card data-context-help="reports.reconciled" data-context-help-detail={String(data.summary.reconciledCount)} className="border-success/40">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center gap-1">
                      <CheckCircle2 className="size-4 text-success-text" />
                      <p className="text-xs text-muted-foreground">{t('reports.reconciledCount')}</p>
                    </div>
                    <p className="text-2xl font-bold text-success-text">{data.summary.reconciledCount}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(data.summary.reconciledTotal)}</p>
                  </CardContent>
                </Card>
                <Card data-context-help="reports.pending" data-context-help-detail={String(data.summary.unreconciledCount)} className="border-warning/40">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="size-4 text-warning" />
                      <p className="text-xs text-muted-foreground">{t('reports.unreconciledCount')}</p>
                    </div>
                    <p className="text-2xl font-bold text-warning">{data.summary.unreconciledCount}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(data.summary.unreconciledTotal)}</p>
                  </CardContent>
                </Card>
                <Card data-context-help="reports.percentage" data-context-help-detail={String(data.summary.reconciledPercentage) + "%"}>
                  <CardContent className="pt-4 pb-4">
                    <p className="text-xs text-muted-foreground">{t('reports.reconciledPercentage')}</p>
                    <p className="text-2xl font-bold">{data.summary.reconciledPercentage}%</p>
                  </CardContent>
                </Card>
              </div>

              {/* Unreconciled Transactions */}
              <div>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <AlertTriangle className="size-4 text-warning" />
                  {t('reports.unreconciledCount')} ({data.unreconciledTransactions.length})
                </h3>
                {data.unreconciledTransactions.length > 0 ? (
                  <div className="rounded-md border overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <SortableTableHead className="w-[100px]" helpKey="banks.date" column="date" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('common.date')} />
                          <SortableTableHead helpKey="banks.description" column="description" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('common.description')} />
                          <SortableTableHead className="text-right w-[110px]" helpKey="banks.amount" column="amount" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('common.amount')} />
                          <SortableTableHead className="w-[100px]" helpKey="journal.reference" column="reference" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('common.reference')} />
                          <SortableTableHead className="hidden md:table-cell" helpKey="reconcile.counterpart" column="account" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('journal.account')} />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sortListRows(data.unreconciledTransactions, tableSort.sort, {date: tx => tx.date, description: tx => tx.description, amount: tx => tx.amount, reference: tx => tx.reference, account: tx => tx.glAccount ? `${tx.glAccount.code} ${tx.glAccount.name}` : null}).map((tx) => (
                          <TableRow data-context-help="reports.pending" key={tx.id}>
                            <TableCell className="whitespace-nowrap"><CompanyDate value={tx.date} /></TableCell>
                            <TableCell className="max-w-[250px] truncate">{tx.description}</TableCell>
                            <TableCell className={`text-right font-mono ${tx.amount >= 0 ? 'text-success-text' : 'text-rose-600 dark:text-rose-400'}`}>
                              {formatCurrency(tx.amount)}
                            </TableCell>
                            <TableCell className="text-muted-foreground">{tx.reference || '—'}</TableCell>
                            <TableCell className="hidden md:table-cell text-muted-foreground">
                              {tx.glAccount ? (
                                <span><span className="font-mono text-primary-text">{tx.glAccount.code}</span> — {tx.glAccount.name}</span>
                              ) : '—'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    <CheckCircle2 className="inline size-4 text-success-text mr-1" />
                    All transactions reconciled!
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ArrowLeftRight className="size-12 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">{t('reports.noReconciledData')}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
