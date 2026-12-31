'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { firstFreeChildCode } from '@/lib/accounting/first-free-child-code';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { resolveScopedAccount, type AccountGuidance, type GuidanceAccount } from '@/lib/services/entity-account-guidance';

const nameKey = (name: string) => name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
const tokens = (name: string) => name.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';
const containsName = (name: string, query: string) => Boolean(query && name && (' ' + name + ' ').includes(' ' + query + ' '));

type Translate = (key: string, params?: Record<string, string | number>) => string;

interface Props {
  companyId: string;
  guidance?: AccountGuidance;
  accounts: GuidanceAccount[];
  comparisonAccounts?: GuidanceAccount[];
  suggestedEntityName?: string;
  scopeEvidence?: readonly string[];
  selectedCode: string;
  locale: string;
  rentReceipt: boolean;
  clarification: string;
  suggestedSubaccountName?: string;
  proposedParentCode?: string;
  hideIntentLabel?: boolean;
  onClarify: (value: string) => void;
  onSelect: (code: string) => void;
  onCreated: (account: GuidanceAccount) => void;
  onBusyChange: (busy: boolean) => void;
  t: Translate;
  confirmCreateInChart?: boolean;
  restrictToSuggestion?: boolean;
  allowSuggestedBreakdown?: boolean;
  onAccountChanged?: (id: string, account: GuidanceAccount | null) => void;
  isAccountAssigned?: (id: string) => boolean;
}

export function EntityAccountGuidance({
  companyId,
  guidance,
  accounts,
  comparisonAccounts = accounts,
  suggestedEntityName,
  scopeEvidence,
  selectedCode,
  locale,
  rentReceipt,
  clarification,
  suggestedSubaccountName,
  proposedParentCode,
  hideIntentLabel = false,
  onClarify,
  onSelect,
  onCreated,
  onBusyChange,
  t,
  confirmCreateInChart = false,
  restrictToSuggestion = false,
  allowSuggestedBreakdown = false,
  onAccountChanged,
  isAccountAssigned,
}: Props) {
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [creating, setCreating] = useState(false);
  const [chosenParentId, setChosenParentId] = useState('');
  const [choosingOtherRoot, setChoosingOtherRoot] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [accountAction, setAccountAction] = useState<{ account: GuidanceAccount; mode: 'edit' | 'delete' } | null>(null);
  const [accountName, setAccountName] = useState('');
  const [accountActionError, setAccountActionError] = useState('');
  const [category, setCategory] = useState('');
  const [declined, setDeclined] = useState('');
  const [reused, setReused] = useState(false);
  const categories = ['revenue', 'expense', 'asset', 'liability', 'equity'];
  const selected = accounts.find(a => a.code === selectedCode);
  const parents = accounts.filter(a => a.id && categories.includes(a.accountType) && ['debit', 'credit'].includes(a.normalBalance)
    && accounts.some(child => child.id !== a.id && child.parentId === a.id && child.accountType === a.accountType));
  const selectedIsSubaccount = Boolean(selected?.parentId && selected.code.includes('-'));
  const selectedDirectParent = selected && selected.id && categories.includes(selected.accountType) && ['debit', 'credit'].includes(selected.normalBalance)
    ? selectedIsSubaccount
      ? accounts.find(a => a.id === selected.parentId && a.accountType === selected.accountType)
      : (parents.find(a => a.id === selected.id)
          ?? (selected.parentId && accounts.some(a => a.id === selected.parentId) ? selected : undefined))
    : undefined;
  const breakdownParent = allowSuggestedBreakdown && selected && categories.includes(selected.accountType) && ['debit', 'credit'].includes(selected.normalBalance) ? selected : undefined;
  const related = breakdownParent ?? (proposedParentCode && !selected ? accounts.find(a => a.code === proposedParentCode) : undefined)
    ?? selectedDirectParent
    ?? parents.find(a => a.id === selected?.parentId && selected.accountType === a.accountType)
    ?? (confirmCreateInChart && selected && !selectedIsSubaccount && categories.includes(selected.accountType) ? selected : undefined);
  const matches = parents.filter(a => a.accountType === category);
  const suggestedParent = related ?? (matches.length === 1 ? matches[0] : undefined);
  const parentOptions = allowSuggestedBreakdown && suggestedParent ? accounts.filter(a =>
    a.accountType === suggestedParent.accountType && a.normalBalance === suggestedParent.normalBalance && a.isActive !== false) : [];
  const parent = creating ? (parentOptions.find(a => a.id === chosenParentId) ?? suggestedParent) : undefined;
  const parentChildren = parentOptions.filter(option => option.parentId === parent?.id).sort((a, b) => a.code.localeCompare(b.code));
  const previousParent = parentOptions.find(option => option.id === parent?.parentId);
  const parentPath: GuidanceAccount[] = [];
  const visitedParents = new Set<string>();
  for (let node = parent; node && !visitedParents.has(node.id); node = parentOptions.find(option => option.id === node!.parentId)) {
    visitedParents.add(node.id);
    parentPath.unshift(node);
  }
  const rootOptions = parentOptions.filter(option => !parentOptions.some(other => other.id === option.parentId)).sort((a, b) => a.code.localeCompare(b.code));
  const validScope = (account: GuidanceAccount | undefined) => !scopeEvidence?.length || !resolveScopedAccount(account, accounts, scopeEvidence).scopeMismatch;
  const chooseParent = (id: string) => {
    if (!validScope(accounts.find(account => account.id === id))) {
      setError(t('learning.accountGuidance.foreignParent'));
      return;
    }
    setChosenParentId(id);
    setChoosingOtherRoot(false);
    setDeclined('');
    setError('');
  };
  const chart = comparisonAccounts.filter(a => a.companyId == null || a.companyId === companyId);
  const query = tokens(name);
  const entity = nameKey(name) === nameKey(suggestedSubaccountName ?? '') ? tokens(suggestedEntityName ?? '') : '';
  const duplicate = Boolean(parent && name.trim() && chart.some(a => a.parentId === parent.id && nameKey(a.name) === nameKey(name)));
  // Selecting an existing entity account as the mother of a distinct concept
  // is not a duplicate of that mother. Exact names are still reviewed.
  const candidates = !parent || !query ? [] : chart.filter(a => a.isActive !== false
    && (!parentPath.some(ancestor => ancestor.id === a.id) || nameKey(a.name) === nameKey(name))
    && [query, entity].some(q => containsName(tokens(a.name), q)))
    .map(a => ({
      account: a,
      accountParent: chart.find(p => p.id === a.parentId),
      compatible: a.accountType === parent.accountType && a.normalBalance === parent.normalBalance && accounts.some(option => option.id === a.id) && validScope(a),
    }))
    .sort((a, b) => Number(nameKey(b.account.name) === nameKey(name)) - Number(nameKey(a.account.name) === nameKey(name))
      || Number(b.compatible) - Number(a.compatible) || a.account.code.localeCompare(b.account.code));
  const reviewKey = JSON.stringify([parent?.id, nameKey(name), candidates.map(c => [c.account.id, c.compatible])]);
  const reviewRequired = candidates.length > 0 && declined !== reviewKey;
  const childCode = parent ? firstFreeChildCode(parent.code, accounts) : '';
  const canCreate = parent && ['debit', 'credit'].includes(parent.normalBalance) && !!parent.accountType && validScope(parent);

  function renderExistingSubaccounts(accountParent: GuidanceAccount) {
    const children = accounts.filter(a => a.id !== accountParent.id && a.parentId === accountParent.id && a.accountType === accountParent.accountType);
    if (children.length === 0) return null;
    return <div className="space-y-1.5" data-testid="existing-subaccounts-list">
      <p className="text-xs text-muted-foreground">
        {t('bankRules.statementAnalysis.existingSubaccountsUnder', { parent: accountParent.name })}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {children.map(sub => <Button key={sub.id} type="button" size="sm"
          variant={selectedCode === sub.code ? 'default' : 'outline'}
          aria-pressed={selectedCode === sub.code}
          className="h-auto min-h-7 whitespace-normal text-left text-xs"
          data-context-help="rules.subaccountChoice" data-testid="existing-subaccount-option"
          disabled={saving}
          onClick={() => { onSelect(sub.code); setCreating(false); setName(''); setError(''); }}>
          {t('bankRules.statementAnalysis.useExistingSubaccount', { code: sub.code, name: sub.name })}
        </Button>)}
      </div>
    </div>;
  }

  function openAccountAction(account: GuidanceAccount, mode: 'edit' | 'delete') {
    setAccountAction({ account, mode });
    setAccountName(account.name);
    setAccountActionError(isAccountAssigned?.(account.id) ? (locale === 'es' ? 'Quitá la asignación de la vista previa antes de modificar o eliminar esta subcuenta.' : 'Clear the preview assignment before changing or deleting this subaccount.') : '');
  }

  async function saveAccountAction() {
    if (!accountAction || !onAccountChanged || saving || isAccountAssigned?.(accountAction.account.id) || (accountAction.mode === 'edit' && !accountName.trim())) return;
    const { account, mode } = accountAction;
    setSaving(true); onBusyChange(true); setAccountActionError('');
    try {
      const response = await fetch(`/api/accounts/${encodeURIComponent(account.id)}?companyId=${encodeURIComponent(companyId)}&unusedOnly=1`, {
        method: mode === 'edit' ? 'PUT' : 'DELETE',
        headers: { 'Content-Type': 'application/json', 'x-locale': locale },
        ...(mode === 'edit' ? { body: JSON.stringify({ name: accountName.trim() }) } : {}),
      });
      const data = await response.json();
      if (!mounted.current) return;
      if (!response.ok) { setAccountActionError(typeof data.error === 'string' ? data.error : t('common.error')); return; }
      if (mode === 'edit' && data.account?.id !== account.id) { setAccountActionError(t('common.error')); return; }
      if (mode === 'delete' && parent?.id === account.id) setChosenParentId(account.parentId ?? '');
      onAccountChanged(account.id, mode === 'edit' ? data.account : null);
      setAccountAction(null); setDeclined('');
    } catch { if (mounted.current) setAccountActionError(t('common.error')); }
    finally { onBusyChange(false); if (mounted.current) setSaving(false); }
  }

  function renderAccountActions(option: GuidanceAccount) {
    return onAccountChanged && <div className="ml-auto flex shrink-0 items-center gap-1">
                      <Button type="button" variant="ghost" size="icon" className="size-7" disabled={saving || Boolean(accountAction)} aria-label={(locale === 'es' ? 'Editar ' : 'Edit ') + option.code} title={t('common.edit')} onClick={() => openAccountAction(option, 'edit')}><Pencil className="size-3.5" /></Button>
                      <Button type="button" variant="ghost" size="icon" className="size-7 text-destructive" disabled={saving || Boolean(accountAction)} aria-label={(locale === 'es' ? 'Eliminar ' : 'Delete ') + option.code} title={t('common.delete')} onClick={() => openAccountAction(option, 'delete')}><Trash2 className="size-3.5" /></Button>
                    </div>;
  }

  function renderAccountActionForm(option: GuidanceAccount) {
    return accountAction?.account.id === option.id && <div className="space-y-2 rounded border p-2 text-sm" data-testid="subaccount-existing-action">
                    <p className="font-medium">{accountAction.mode === 'edit' ? (locale === 'es' ? 'Editar nombre de ' : 'Rename ') + option.code : (locale === 'es' ? '¿Eliminar ' : 'Delete ') + option.code + ' · ' + option.name + '?'}</p>
                    {accountAction.mode === 'edit' && <Input aria-label={locale === 'es' ? 'Nombre de la cuenta existente' : 'Existing account name'} value={accountName} onChange={event => setAccountName(event.target.value)} disabled={saving} />}
                    {accountActionError && <p role="alert" className="text-destructive">{accountActionError}</p>}
                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant={accountAction.mode === 'delete' ? 'destructive' : 'default'} disabled={saving || isAccountAssigned?.(option.id) || (accountAction.mode === 'edit' && !accountName.trim())} onClick={() => void saveAccountAction()}>{accountAction.mode === 'edit' ? t('common.save') : t('common.delete')}</Button>
                      <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={() => { setAccountAction(null); setAccountActionError(''); }}>{t('common.cancel')}</Button>
                    </div>
                  </div>;
  }

  async function createChild() {
    if (!parent || !canCreate || !name.trim() || duplicate || saving || reviewRequired || reused) return;
    setSaving(true);
    onBusyChange(true);
    setError('');
    try {
      const response = await fetch(`/api/accounts?companyId=${encodeURIComponent(companyId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-locale': locale },
        body: JSON.stringify({
          code: childCode, name: name.trim(), accountType: parent.accountType,
          normalBalance: parent.normalBalance, parentId: parent.id,
        }),
      });
      if (!mounted.current) return;
      if (!response.ok) {
        setError(t(response.status === 409 ? 'learning.accountGuidance.codeConflict' : 'learning.accountGuidance.createError'));
        return;
      }
      const { account } = await response.json();
      if (!mounted.current) return;
      onCreated(account);
      onSelect(account.code);
      setCreating(false);
      setName('');
    } catch {
      if (mounted.current) setError(t('learning.accountGuidance.createError'));
    } finally {
      onBusyChange(false);
      if (mounted.current) setSaving(false);
    }
  }

  return (
    <div className="border-t mt-3 pt-3 space-y-3">
      {guidance?.needsClarification && (
        <div className="space-y-2">
          <p className="text-sm font-medium">{guidance.question || t('learning.accountGuidance.clarification')}</p>
          {/* When the only blocker is picking an account, the message explains it and
              the selector below replaces the free-text clarification input. */}
          {!guidance.requiresManualAccountPick && (
            <Input
              aria-label={t('learning.accountGuidance.clarification')}
              placeholder={t('learning.accountGuidance.clarificationPlaceholder')}
              value={clarification}
              onChange={(event) => onClarify(event.target.value)}
              data-testid="guidance-clarification"
            />
          )}
        </div>
      )}
      {guidance?.account && (
        <div className="space-y-2">
          {guidance.reason && <p className="text-sm text-muted-foreground">{guidance.reason}</p>}
          {guidance.intent && !hideIntentLabel && <p className="text-sm">{t(rentReceipt && guidance.intent === 'RENT_PAYMENT' ? 'learning.rentReceipt' : `transactionIntent.${guidance.intent}`)}</p>}
        </div>
      )}
      {selected && <p className="text-sm font-medium">{locale === 'es' ? 'Cuenta seleccionada' : 'Selected account'}: {selected.name} ({selected.code})</p>}
      {!restrictToSuggestion && <details open={!selected}>
        <summary>{locale === 'es' ? 'Ver detalles / Cambiar cuenta' : 'View details / Change account'}</summary>
      <label className="block text-xs text-muted-foreground">{t('learning.accountGuidance.chooseExisting')}
        <Select value={selectedCode} onValueChange={(code) => {
          setReused(false);
          onSelect(code);
          // Simple flow: picking a parent-capable account implies its category,
          // so the separate "¿Qué representa este concepto?" question disappears.
          const chosen = accounts.find((account) => account.code === code);
          if (chosen && categories.includes(chosen.accountType)) {
            setCategory(chosen.accountType);
            setName(suggestedSubaccountName?.trim() ?? '');
          }
        }} disabled={saving}>
          <SelectTrigger data-context-help="rules.subaccountChoice" data-testid="guidance-account-select" className="mt-1"><SelectValue placeholder={t('learning.accountPlaceholder')} /></SelectTrigger>
          <SelectContent>{accounts.map((account) => <SelectItem key={account.id} value={account.code}>{account.code} — {account.name}</SelectItem>)}</SelectContent>
        </Select>
      </label>
      </details>}
      {!restrictToSuggestion && confirmCreateInChart && !creating && related && renderExistingSubaccounts(related)}
      {!creating && !reused && (!restrictToSuggestion || breakdownParent || (proposedParentCode && !selected)) && (
        <Button
          type="button"
          variant={restrictToSuggestion ? "default" : "outline"}
          size="sm"
          data-context-help="rules.subaccountCreate" data-testid="create-subaccount-btn"
          onClick={() => {
            setChosenParentId('');
            setChoosingOtherRoot(false);
            setCreating(true);
            setDeclined('');
            setCategory('');
            setName(suggestedSubaccountName?.trim() ?? '');
            setError('');
          }}
        >
          {breakdownParent ? (locale === 'es' ? '¿Querés crear una subcuenta?' : 'Create a subaccount?') : restrictToSuggestion
            ? (locale === 'es' ? 'Crear la subcuenta propuesta' : 'Create the proposed subaccount')
            : (locale === 'es' ? 'Separarlo en una subcuenta' : 'Separate into a subaccount')}
        </Button>
      )}
      {creating && !related && <label className="block text-sm">{t('learning.accountGuidance.category')}
        <select value={category} disabled={saving} onChange={e => { setCategory(e.target.value); setName(suggestedSubaccountName?.trim() ?? ''); setError(''); }}>
          <option value="">—</option>
          {categories.map(key => <option key={key} value={key}>{t(`learning.accountGuidance.${key}`)}</option>)}
        </select>
      </label>}
      {creating && !parent && <>
        {category && <p role="status">{t('learning.accountGuidance.noParent')}</p>}
        <Button type="button" variant="ghost" data-testid="cancel-subaccount-btn" onClick={() => setCreating(false)}>{t('learning.accountGuidance.cancel')}</Button>
      </>}
      {creating && parent && (
        <div className="space-y-2 rounded border border-border p-3" data-testid="subaccount-panel">
          {allowSuggestedBreakdown && <div className="space-y-1 rounded-md border bg-muted/20 p-2 text-sm" data-context-help="rules.subaccountParent" data-testid="subaccount-parent-tree">
            <p className="text-xs font-medium text-muted-foreground">{locale === 'es' ? 'Elegir cuenta madre' : 'Choose parent account'}</p>
            {rootOptions.length > 1 && <button type="button" className="block text-xs text-primary underline" disabled={saving} onClick={() => setChoosingOtherRoot(value => !value)}>
              {locale === 'es' ? 'Elegir otra cuenta madre' : 'Choose another parent account'}
            </button>}
            {choosingOtherRoot && <div className="space-y-1">{rootOptions.map(option => <button type="button" key={option.id} disabled={saving} className="block w-full rounded border p-1 text-left text-xs" onClick={() => chooseParent(option.id)}>{option.code} - {option.name}</button>)}</div>}
            <div className="overflow-x-auto py-1">
              {parentPath.map((node, depth) => (
                <div key={node.id} className="relative min-w-max" style={{ marginLeft: depth * 22 }}>
                  {depth > 0 && <span aria-hidden="true" className="absolute -left-3 top-0 h-4 w-3 border-b border-l border-muted-foreground/60" />}
                  <div className="flex items-center gap-1">
                    {node.id === parent.id ? <div className="flex-1 rounded bg-primary/10 px-2 py-1 font-medium text-primary" data-context-help="rules.subaccountParent" data-testid="subaccount-current-parent">{node.code} · {node.name}</div>
                      : <button type="button" className="flex-1 rounded px-2 py-1 text-left text-sm hover:bg-muted" disabled={saving || Boolean(accountAction)} onClick={() => chooseParent(node.id)}
                        data-testid={node.id === previousParent?.id ? 'subaccount-parent-back' : 'subaccount-parent-ancestor'}>{node.code} · {node.name}</button>}
                    {renderAccountActions(node)}
                  </div>
                  {renderAccountActionForm(node)}
                </div>
              ))}
              {parentChildren.length > 0 && <div className="min-w-max" style={{ marginLeft: parentPath.length * 22 }} data-testid="subaccount-direct-children">
                {parentChildren.map((option, index) => <div key={option.id} className="relative">
                  <span aria-hidden="true" className="absolute -left-3 top-0 h-4 w-3 border-b border-l border-muted-foreground/60" />
                  {index < parentChildren.length - 1 && <span aria-hidden="true" className="absolute -left-3 bottom-0 top-4 border-l border-muted-foreground/60" />}
                  <div className="flex items-center gap-1">
                    <button type="button" disabled={saving || Boolean(accountAction)} onClick={() => chooseParent(option.id)} className="flex min-w-0 flex-1 items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-muted" data-context-help="rules.subaccountParent" data-testid="subaccount-child-option">
                      <span>{option.code} · {option.name}</span>{parentOptions.some(child => child.parentId === option.id) && <span aria-hidden="true" className="text-muted-foreground">›</span>}
                    </button>
                    {renderAccountActions(option)}
                  </div>
                  {renderAccountActionForm(option)}
                </div>)}
              </div>}
            </div>
          </div>}
          <p className="text-sm font-medium" data-testid="subaccount-parent-label">
            {locale === 'es'
              ? `Subcuenta bajo: ${parent.name}`
              : `Subaccount under: ${parent.name}`}
          </p>
          {!restrictToSuggestion && renderExistingSubaccounts(parent)}
          <details><summary className="text-xs text-muted-foreground cursor-pointer">{locale === 'es' ? 'Detalles técnicos' : 'Technical details'}</summary><span className="text-xs text-muted-foreground">{parent.name} → {childCode}</span></details>
          <label className="block text-sm">{t('learning.accountGuidance.childName')}
          <Input aria-label={t('learning.accountGuidance.childName')} data-testid="subaccount-name" value={name} onChange={(event) => { setName(event.target.value); setDeclined(''); }} disabled={saving} /></label>
          {reviewRequired && <div className="space-y-2" data-testid="subaccount-match-review">
            <p className="text-sm font-medium">{t('learning.accountGuidance.matchQuestion')}</p>
            <ul className="space-y-2">
              {candidates.map(({ account, accountParent, compatible }) => <li key={account.id} className="space-y-1">
                <p className="text-sm">{account.code} - {account.name}</p>
                <p className="text-xs text-muted-foreground">{accountParent
                  ? t('learning.accountGuidance.matchParent', { code: accountParent.code, name: accountParent.name })
                  : t('learning.accountGuidance.matchNoParent')}</p>
                {compatible ? <Button type="button" size="sm" variant="outline" disabled={saving}
                  onClick={() => {
                    setReused(true);
                    setCreating(false);
                    setName('');
                    setError('');
                    onSelect(account.code);
                  }}>{t('learning.accountGuidance.matchReuse', { code: account.code })}</Button>
                  : <p className="text-xs text-warning">{t('learning.accountGuidance.matchIncompatible', { category: t('learning.accountGuidance.' + account.accountType) })}</p>}
              </li>)}
            </ul>
            {!duplicate && <Button type="button" size="sm" variant="ghost" onClick={() => setDeclined(reviewKey)}>
              {t('learning.accountGuidance.matchDifferent')}
            </Button>}
          </div>}
          {duplicate && <p role="status" className="text-xs text-warning">{t('learning.accountGuidance.duplicateName')}</p>}
          {confirmCreateInChart && <p className="text-xs text-muted-foreground"><strong className="font-semibold text-foreground">{t('bankRules.statementAnalysis.createSubaccountNote', { code: childCode, name: name.trim() })}</strong>{' '}{t('bankRules.statementAnalysis.createSubaccountMovementNote')}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" data-context-help="rules.subaccountCreate" data-testid="confirm-subaccount-btn" onClick={createChild} disabled={saving || Boolean(accountAction) || !name.trim() || duplicate || reviewRequired || reused}>{t(confirmCreateInChart ? 'bankRules.statementAnalysis.createSubaccountInChart' : 'learning.accountGuidance.confirmCreate')}</Button>
            <Button type="button" size="sm" variant="ghost" data-testid="cancel-subaccount-btn" disabled={saving} onClick={() => { setCreating(false); setError(''); }}>{t('learning.accountGuidance.cancel')}</Button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">{t('learning.accountGuidance.caution')}</p>
    </div>
  );
}
