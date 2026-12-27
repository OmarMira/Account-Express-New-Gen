'use client';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';
import { CompanyDate } from '@/components/ui/company-date';

import { Activity, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/format';
import { useLanguageStore } from '@/store/language-store';
import { type MovementSummaryResponse } from '@/lib/types/movement-summary';

interface RecentMovementsTableProps {
  data: MovementSummaryResponse | null;
  loading: boolean;
}

export function RecentMovementsTable({ data, loading }: RecentMovementsTableProps) {
  const t = useLanguageStore((s) => s.t);
  const tableSort = useListSort<'date' | 'description' | 'account' | 'debit' | 'credit' | 'reference'>();

  return (
    <Card data-context-help="movements.recent" className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="size-4" />
          {t('movementSummary.recentMovements')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : data && data.recentMovements.length > 0 ? (
          <div className="rounded-md border overflow-auto max-h-96">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead className="w-[100px]" helpKey="movements.date" column="date" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('common.date')} />
                  <SortableTableHead helpKey="movements.description" column="description" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('common.description')} />
                  <SortableTableHead className="hidden md:table-cell" helpKey="movements.account" column="account" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('movementSummary.account')} />
                  <SortableTableHead className="text-right w-[110px]" helpKey="movements.debit" column="debit" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('movementSummary.debit')} />
                  <SortableTableHead className="text-right w-[110px]" helpKey="movements.credit" column="credit" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('movementSummary.credit')} />
                  <SortableTableHead className="hidden sm:table-cell w-[100px]" helpKey="movements.reference" column="reference" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('common.reference')} />
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortListRows(data.recentMovements, tableSort.sort, {date: m => m.date, description: m => m.description, account: m => m.account, debit: m => m.debit, credit: m => m.credit, reference: m => m.reference}).map((mv) => (
                  <TableRow key={`${mv.id}-${mv.account}`}>
                    <TableCell data-context-help="movements.date" className="whitespace-nowrap"><CompanyDate value={mv.date} /></TableCell>
                    <TableCell data-context-help="movements.description" data-context-help-detail={mv.description} className="max-w-[200px] truncate">{mv.description}</TableCell>
                    <TableCell data-context-help="movements.account" data-context-help-detail={mv.account} className="hidden md:table-cell font-mono text-primary-text text-xs">
                      {mv.account}
                    </TableCell>
                    <TableCell data-context-help="movements.debit" className="text-right font-mono">
                      {mv.debit > 0 ? formatCurrency(mv.debit) : ''}
                    </TableCell>
                    <TableCell data-context-help="movements.credit" className="text-right font-mono">
                      {mv.credit > 0 ? formatCurrency(mv.credit) : ''}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground text-xs">
                      {mv.reference || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Filter className="size-12 text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">{t('movementSummary.noData')}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
