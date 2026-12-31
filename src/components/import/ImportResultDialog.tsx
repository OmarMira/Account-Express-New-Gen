'use client';

import React from 'react';
import {
  CheckCircle2,
  Landmark,
  AlertCircle,
  Sparkles,
  ArrowLeftRight,
  ClipboardList,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useLanguageStore } from '@/store/language-store';
import type { ImportResult } from '@/lib/types/import-page';

interface ImportResultDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: ImportResult | null;
  onClassifyEntities: () => void;
  onGoToReconciliation: () => void;
  onReviewUncategorized: () => void;
  onReviewRule?: (id:string)=>void;
}

export function ImportResultDialog({
  open,
  onOpenChange,
  result,
  onClassifyEntities,
  onGoToReconciliation,
  onReviewUncategorized,
  onReviewRule,
}: ImportResultDialogProps) {
  const t = useLanguageStore((s) => s.t);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle data-context-help="imports.result" className="flex items-center gap-2 leading-normal">
            <div className="flex size-8 items-center justify-center rounded-full bg-success/15">
              <CheckCircle2 className="size-5 text-success-text" />
            </div>
            {t('banks.importSuccess')}
          </DialogTitle>
          <DialogDescription>{t('banks.importSuccessMessage')}</DialogDescription>
        </DialogHeader>

        {result && (
          <div className="space-y-4 py-2">
            {result.suspiciousInstruction && (
              <div role="alert" className="rounded-lg border border-warning/40 bg-warning/15 p-3 text-sm text-warning">
                {t('importPage.suspiciousStatementWarning')}
              </div>
            )}
            {!!result.deferredRuleReviews?.length&&<div role="status" data-context-help="imports.deferredRules" className="rounded-lg border border-amber-500/60 bg-amber-500/10 p-3 text-sm space-y-1">
              <strong>{t('bankRules.postingReview.importPending')}</strong>
              <p>{t('bankRules.postingReview.description')}</p>
              {result.deferredRuleReviews.map(rule=><div key={rule.ruleId} className="flex flex-wrap justify-between gap-2 items-center">
                <span>{rule.ruleName} · {rule.count}</span>{onReviewRule&&<Button type="button" variant="link" data-context-help="rules.reviewRule" onClick={()=>onReviewRule(rule.ruleId)}>{t('bankRules.postingReview.reviewRule')}</Button>}
              </div>)}
            </div>}
            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3 text-center">
                <p className="text-2xl font-bold font-mono text-primary-text">
                  {result.transactionCount}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t('banks.transactionsImported')}
                </p>
              </div>
              <div className="rounded-lg border p-3 text-center">
                <p className="text-2xl font-bold font-mono text-success-text">
                  {result.transactionCount > 0
                    ? Math.round(
                        (result.autoCategorizedCount / result.transactionCount) * 100,
                      )
                    : 0}
                  %
                </p>
                <p className="text-xs text-muted-foreground mt-1">{t('banks.autoCategorized')}</p>
              </div>
            </div>

            {/* Details */}
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t('banks.autoCategorized')}</span>
                <span className="font-medium shrink-0">
                  {result.autoCategorizedCount} / {result.transactionCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm gap-2">
                <span className="text-muted-foreground shrink-0">{t('banks.title')}</span>
                <span className="font-medium truncate text-right max-w-[280px]">
                  {result.bankAccountName}
                </span>
              </div>
              {result.newAccountCreated && (
                <div className="flex items-center gap-2 rounded-md bg-primary/15 p-2 text-sm">
                  <Landmark className="size-4 text-primary-text" />
                  <span className="text-primary-text">
                    {t('banks.newAccountCreated')}
                  </span>
                </div>
              )}
              {result.duplicatesSkipped > 0 && (
                <div className="flex items-center gap-2 rounded-md bg-warning/15 p-2 text-sm">
                  <AlertCircle className="size-4 text-warning" />
                  <span className="text-warning">
                    {result.duplicatesSkipped} {t('reconciliation.duplicatesSkipped')}
                  </span>
                </div>
              )}
              {result.skippedNote && (
                <div className="flex items-center gap-2 rounded-md bg-primary/15 p-2 text-sm">
                  <AlertCircle className="size-4 text-primary-text" />
                  <span className="text-primary-text">
                    {result.skippedNote}
                  </span>
                </div>
              )}
            </div>

            {/* Categorization bar */}
            {result.transactionCount > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">
                  {t('banks.categorizationProgress')}
                </p>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-success transition-all duration-500"
                    style={{
                      width: `${
                        result.transactionCount > 0
                          ? (result.autoCategorizedCount / result.transactionCount) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
                {result.autoCategorizedCount < result.transactionCount && (
                  <div className="space-y-2">
                    <p className="text-xs text-warning">
                      {result.transactionCount - result.autoCategorizedCount}{' '}
                      {t('banks.transactions').toLowerCase()} {t('banks.uncategorizedNote')}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      data-testid="review-uncategorized-btn"
                      data-context-help="imports.review" onClick={onReviewUncategorized}
                      className="w-full"
                    >
                      <ClipboardList className="size-4 mr-1 shrink-0" />
                      <span className="truncate">{t('banks.importReview.reviewAction')}</span>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:flex-1"
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="outline"
            data-context-help="imports.classify" onClick={onClassifyEntities}
            className="w-full sm:flex-1"
          >
            <Sparkles className="size-4 mr-1 shrink-0" />
            <span className="truncate">{t('learning.classifyEntities')}</span>
          </Button>
          <Button
            data-context-help="imports.reconcile" onClick={onGoToReconciliation}
            className="w-full sm:w-auto"
          >
            <ArrowLeftRight className="size-4 mr-1" />
            {t('banks.goToReconciliation')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
