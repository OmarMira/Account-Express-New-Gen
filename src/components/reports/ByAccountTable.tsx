'use client';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';

import { Filter } from 'lucide-react';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/format';
import { useLanguageStore } from '@/store/language-store';
import {
  accountTypeColor,
  itemVariants,
  type MovementSummaryResponse,
} from '@/lib/types/movement-summary';

interface ByAccountTableProps {
  data: MovementSummaryResponse | null;
  loading: boolean;
}

export function ByAccountTable({ data, loading }: ByAccountTableProps) {
  const t = useLanguageStore((s) => s.t);
  const tableSort = useListSort<'code' | 'name' | 'type' | 'debit' | 'credit' | 'net'>();

  return (
    <motion.div variants={itemVariants}>
      <Card data-context-help="movements.byAccount">
        <CardHeader>
          <CardTitle className="text-base">{t('movementSummary.byAccount')}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : data && data.byAccount.length > 0 ? (
            <div className="rounded-md border overflow-auto max-h-96">
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableTableHead className="w-[100px]" helpKey="movements.code" column="code" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('accounts.accountCode')} />
                    <SortableTableHead helpKey="movements.name" column="name" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('accounts.accountName')} />
                    <SortableTableHead className="w-[110px]" helpKey="movements.type" column="type" first="asc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('accounts.accountType')} />
                    <SortableTableHead className="text-right w-[120px]" helpKey="movements.debit" column="debit" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('movementSummary.debit')} />
                    <SortableTableHead className="text-right w-[120px]" helpKey="movements.credit" column="credit" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('movementSummary.credit')} />
                    <SortableTableHead className="text-right w-[120px]" helpKey="movements.net" column="net" first="desc" sort={tableSort.sort} toggle={tableSort.toggle} label={t('movementSummary.netMovement')} />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortListRows(data.byAccount, tableSort.sort, { code: a => a.accountCode, name: a => a.accountName, type: a => a.accountType, debit: a => a.debits, credit: a => a.credits, net: a => a.net }).map((acc) => (
                    <TableRow key={acc.accountId}>
                      <TableCell data-context-help="movements.code" data-context-help-detail={acc.accountCode} className="font-mono text-primary-text">
                        {acc.accountCode}
                      </TableCell>
                      <TableCell data-context-help="movements.name" data-context-help-detail={acc.accountName} className="font-medium">{acc.accountName}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={accountTypeColor(acc.accountType)}
                        >
                          {t(`accounts.${acc.accountType}`)}
                        </Badge>
                      </TableCell>
                      <TableCell data-context-help="movements.debit" className="text-right font-mono">
                        {acc.debits > 0 ? formatCurrency(acc.debits) : '—'}
                      </TableCell>
                      <TableCell data-context-help="movements.credit" className="text-right font-mono">
                        {acc.credits > 0 ? formatCurrency(acc.credits) : '—'}
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono font-semibold ${
                          acc.net >= 0
                            ? 'text-success-text'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(acc.net)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="bg-primary/15">
                    <TableCell colSpan={3} className="font-bold">
                      {t('common.total')}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {formatCurrency(data?.summary.totalDebits ?? 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {formatCurrency(data?.summary.totalCredits ?? 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {formatCurrency(data?.summary.netMovement ?? 0)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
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
    </motion.div>
  );
}
