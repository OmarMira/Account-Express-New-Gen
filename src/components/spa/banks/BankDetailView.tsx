'use client';
import { CompanyDate } from '@/components/ui/company-date';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';

import { Fragment, useState } from 'react';
import { ArrowLeft, Landmark, Pencil, CheckCircle2, XCircle, CircleDot, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useLanguageStore } from '@/store/language-store';
import { maskAccountNo, fmtCurrency } from './bank-utils';
import { EconomicMovementPanel, useEconomicMovementCopy } from './EconomicMovementPanel';

interface GlAccountInfo {
  id: string;
  code: string;
  name: string;
  accountType: string;
}

interface BankAccountData {
  id: string;
  companyId: string;
  accountName: string;
  bankName: string;
  accountNo: string | null;
  routingNo: string | null;
  glAccountId: string;
  balance: number;
  initialBalance: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  glAccount: GlAccountInfo;
  _count: { statements: number };
}

interface BankTransactionData {
  id: string;
  date: string;
  description: string;
  amount: number;
  reference: string | null;
  isReconciled: boolean;
  glAccountId: string | null;
  glAccount: GlAccountInfo | null;
}

interface BankDetailViewProps {
  account: BankAccountData;
  transactions: BankTransactionData[];
  onBack: () => void;
  onEdit: (account: BankAccountData) => void;
  onReclassify?: (transaction: BankTransactionData) => void;
  economicCompanyId?: string;
}

export function BankDetailView(props: BankDetailViewProps) {
  return <BankAccountDetail key={JSON.stringify([props.account.companyId, props.account.id, props.economicCompanyId])} {...props} />;
}

function BankAccountDetail({
  account,
  transactions,
  onBack,
  onEdit,
  onReclassify,
  economicCompanyId,
}: BankDetailViewProps) {
  const t = useLanguageStore((s) => s.t);
  const labels = useEconomicMovementCopy();
  const [selection, setSelection] = useState<{ movementId: string; retryKey: string }>();
  const canUnderstand = !!economicCompanyId && economicCompanyId === account.companyId;
  const { sort, toggle } = useListSort<'date' | 'description' | 'amount' | 'status'>();
  const sortedTransactions = sortListRows(transactions, sort, { date: tx => tx.date, description: tx => tx.description, amount: tx => tx.amount, status: tx => tx.isReconciled });

  return (
    <div className="space-y-4">
      {/* Back button */}
      <Button variant="ghost" size="sm" data-context-help="banks.back" onClick={onBack}>
        <ArrowLeft className="size-4 mr-1" />
        {t('common.back')}
      </Button>

      {/* Account Detail Card */}
      <div className="rounded-lg border bg-card p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/15">
              <Landmark className="size-6 text-primary-text" />
            </div>
            <div>
              <h2 data-context-help="banks.heading" className="text-xl font-bold text-foreground">
                {account.accountName}
              </h2>
              <p className="text-sm text-muted-foreground">
                {account.bankName} · {maskAccountNo(account.accountNo)}
              </p>
            </div>
          </div>
          <Badge data-context-help="banks.currency" variant="outline" className="text-xs">
            {account.currency}
          </Badge>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          <div className="space-y-1">
            <p data-context-help="banks.balance" data-context-help-detail={fmtCurrency(account.balance)} className="text-xs text-muted-foreground">{t('banks.currentBalance')}</p>
            <p className={`text-lg font-bold font-mono ${account.balance >= 0 ? 'text-success-text' : 'text-red-600'}`}>
              {fmtCurrency(account.balance)}
            </p>
          </div>
          <div className="space-y-1">
            <p data-context-help="banks.linked" data-context-help-detail={`${account.glAccount.code} · ${account.glAccount.name}`} className="text-xs text-muted-foreground">{t('banks.linkedAccount')}</p>
            <p className="text-sm font-medium">
              <span className="font-mono text-xs text-primary-text mr-1">
                {account.glAccount.code}
              </span>
              {account.glAccount.name}
            </p>
          </div>
          <div className="space-y-1">
            <p data-context-help="banks.statements" data-context-help-detail={String(account._count.statements)} className="text-xs text-muted-foreground">{t('banks.statements')}</p>
            <p className="text-sm font-medium">{account._count.statements}</p>
          </div>
          <div className="space-y-1 flex flex-col items-end">
            <Button variant="outline" size="sm" data-context-help="banks.edit" onClick={() => onEdit(account)}>
              <Pencil className="size-3.5 mr-1" />
              {t('common.edit')}
            </Button>
          </div>
        </div>
      </div>

      {/* Transactions Card */}
      <div className="rounded-lg border bg-card p-6">
        <h3 data-context-help="banks.recent" className="text-base font-semibold mb-4">{t('banks.recentTransactions')}</h3>
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CircleDot className="size-8 text-muted-foreground/40 mb-2" />
            <p className="text-sm text-muted-foreground">{t('banks.noTransactions')}</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                    <SortableTableHead helpKey="banks.date" column='date' sort={sort} toggle={toggle} first='desc' label={t('common.date')} />
                    <SortableTableHead helpKey="banks.description" column='description' sort={sort} toggle={toggle} label={t('common.description')} />
                    <SortableTableHead className='text-right' helpKey="banks.amount" column='amount' first='desc' sort={sort} toggle={toggle} label={t('common.amount')} />
                    <SortableTableHead className='text-center' helpKey="banks.status" column='status' sort={sort} toggle={toggle} label={t('common.status')} />
                    {onReclassify && <TableHead className="text-center" />}
                    {canUnderstand && <TableHead className="text-center" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedTransactions.map((tx) => (
                <Fragment key={tx.id}>
                <TableRow>
                  <TableCell data-context-help="banks.date" className="text-sm"><CompanyDate value={tx.date} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span data-context-help="banks.description" data-context-help-detail={tx.description} className="font-medium">{tx.description}</span>
                      {tx.glAccount && (
                        <span className="text-[10px] font-mono text-muted-foreground px-1.5 py-0.5 bg-muted rounded">
                          {tx.glAccount.code}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell data-context-help="banks.amount" data-context-help-detail={fmtCurrency(tx.amount)} className={`text-right font-mono text-sm font-medium ${tx.amount < 0 ? 'text-red-600' : 'text-success-text'}`}>
                    {fmtCurrency(tx.amount)}
                  </TableCell>
                  <TableCell className="text-center">
                    {tx.isReconciled ? (
                      <CheckCircle2 data-context-help="banks.status" className="size-4 text-success-text mx-auto" />
                    ) : (
                      <XCircle data-context-help="banks.status" className="size-4 text-muted-foreground/50 mx-auto" />
                    )}
                  </TableCell>
                  {onReclassify && (
                    <TableCell className="text-center">
                      {tx.glAccountId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          data-context-help="banks.reclassify" data-testid={`reclassify-btn-${tx.id}`}
                          onClick={() => onReclassify(tx)}
                        >
                          <RefreshCcw className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  )}
                  {canUnderstand && <TableCell className="text-center">
                    <Button type="button" variant="outline" size="sm" data-context-help="banks.understand" aria-expanded={selection?.movementId === tx.id}
                      onClick={() => setSelection(selection?.movementId === tx.id ? undefined : {
                        movementId: tx.id, retryKey: crypto.randomUUID(),
                      })}>
                      {labels.open}
                    </Button>
                  </TableCell>}
                </TableRow>
                {canUnderstand && selection?.movementId === tx.id && <TableRow>
                  <TableCell colSpan={onReclassify ? 6 : 5}>
                    <EconomicMovementPanel key={selection.retryKey} companyId={economicCompanyId} accountId={account.id}
                      movementId={tx.id} transactions={transactions} retryKey={selection.retryKey} onClose={() => setSelection(undefined)} />
                  </TableCell>
                </TableRow>}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
