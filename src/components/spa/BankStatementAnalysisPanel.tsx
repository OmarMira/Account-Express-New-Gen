'use client';
import { useCompanyDates } from '@/hooks/use-company-dates';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AccountSelector, type GlAccountOption } from '@/components/spa/journal/AccountSelector';
import { EntityAccountGuidance } from '@/components/learning/EntityAccountGuidance';
import type { AccountGuidance, GuidanceAccount } from '@/lib/services/entity-account-guidance';
import { transactionIntentSchema, type TransactionIntent } from '@/lib/constants/transaction-intent';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import AiConfigTab from './settings/AiConfigTab';
import { useLanguageStore } from '@/store/language-store';
import { rankPublicBusinesses } from '@/lib/services/public-business-ranking';
import { observedPublicBusinessDomain, publicBusinessLabel, conciseBusinessActivity, formatConfirmedBusinessIdentity, parseConfirmedBusinessIdentity } from '@/lib/services/public-business-domain';

import { inspectBankMovementVariants, matchesReviewedVariants } from '@/lib/services/bank-movement-variants';
import { readRecurringRentMemo, matchesRecurringRentCondition } from '@/lib/services/recurring-rent-memo';
import { ENTITY_ROLES, ROLE_LABELS } from '@/lib/constants/entity-roles';

type Statement = { id: string; accountName: string; startDate: string; endDate: string };
type State = 'categorized' | 'suggested' | 'pending' | 'conflict' | 'ignored';
type StatementParticipant = { kind: 'merchant' | 'transfer' | 'indn'; name: string; relationship: string | null; roles: string[]; ruleCount: number; accounts: { code: string; name: string }[] };
type Result = { participants?: StatementParticipant[]; id: string; date: string; description: string; amount: number; currency: string; bankAccount: string; bankAccountId: string; state: State; entity?: { id: string; name: string; confirmedRole?: string | null; rememberedRelationship?: string | null; confirmedIdentity?: string | null } | null; account?: string; accountCode?: string; rule?: string; draftRule?: { id: string; name: string; account: string; accountCode: string } };
const accountLabel = (row: Result) => [row.accountCode, row.account].filter(Boolean).join(' · ');
const ruleAccountLabel = (row: Result) => row.draftRule ? [row.draftRule.accountCode, row.draftRule.account].filter(Boolean).join(' · ') : accountLabel(row);

type BalanceSummary = { bankAccountId: string; accountName: string; currency: string; openingDate: string; closingDate: string; openingBalance: number; closingBalance: number };

function submitTextOnEnter(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>, enabled: boolean, submit: () => void) {
  if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
  event.preventDefault();
  if (enabled && !event.repeat) submit();
}

type PublicBusinessMatch = { name: string; summary: string; url: string; sourceSummary?: string; identityOnly?: boolean };


// Public source evidence only, scoped to this company and entity. This cache
// neither assigns a ledger account nor confirms or writes a relationship.
function readPublicEvidence(key: string): PublicBusinessMatch | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as PublicBusinessMatch | null;
    if (!value || typeof value.name !== 'string' || !value.name.trim() || value.name.length > 160 ||
        typeof value.summary !== 'string' || value.summary.length > 600 ||
        typeof value.url !== 'string' || value.url.length > 2000 ||
        (value.sourceSummary !== undefined && (typeof value.sourceSummary !== 'string' || value.sourceSummary.length > 600))) return null;
    const url = new URL(value.url);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return value;
  } catch { return null; }
}
function rememberPublicEvidence(key: string, value: PublicBusinessMatch) {
  try {
    // Store only the bounded, already-public source fields; never bank rows,
    // balances, transaction IDs, user answers or rule/relationship decisions.
    window.localStorage.setItem(key, JSON.stringify({
      name: value.name.slice(0, 160), summary: value.summary.slice(0, 600), url: value.url.slice(0, 2000), ...(value.identityOnly && { identityOnly: true }),
      ...(value.sourceSummary && { sourceSummary: value.sourceSummary.slice(0, 600) }),
    }));
  } catch { /* Private browsing, quota or blocked storage: continue online. */ }
}

function ConfigureAiLink() {
  const t = useLanguageStore(s => s.t);
  return <Dialog>
    <DialogTrigger asChild>
      <Button type="button" variant="link" className="h-auto p-0 align-baseline underline">
        {t('bankRules.statementAnalysis.relationshipConfigureAi')}
      </Button>
    </DialogTrigger>
    <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{t('settings.aiConfigTab')}</DialogTitle>
        <DialogDescription>{t('bankRules.statementAnalysis.relationshipConfigureAiDescription')}</DialogDescription>
      </DialogHeader>
      <AiConfigTab />
    </DialogContent>
  </Dialog>;
}

function isPublicBusinessMatch(value: unknown): value is PublicBusinessMatch {
  const match = value as PublicBusinessMatch | null;
  if (!match || typeof match.name !== 'string' || !match.name.trim() || match.name.length > 160 ||
      typeof match.summary !== 'string' || match.summary.length > 600 || typeof match.url !== 'string' ||
      match.url.length > 2000 || (match.sourceSummary !== undefined && (typeof match.sourceSummary !== 'string' || match.sourceSummary.length > 600))) return false;
  try { const url = new URL(match.url); return url.protocol === 'https:' && !url.username && !url.password && !url.port; }
  catch { return false; }
}

function EntityRelationship({ companyId, name, rows, confirmedIdentity, remembered, activeRelationship, onConfirm }: { companyId: string; name: string; rows: readonly Result[]; confirmedIdentity?: string | null; remembered: string; activeRelationship: string; onConfirm: (relationship: string) => void }) {
  const { t, language } = useLanguageStore();
  const label = (key: string) => t('bankRules.statementAnalysis.' + key);
  const normalizeRole = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase().replace(/[.!]$/, '');
  const existing = activeRelationship || remembered;
  const explicitLabel = normalizeRole(existing).replace(/^(?:tu empresa tiene (?:un|una) |your (?:company|business) has (?:a|an) )/, '');
  const exactRole = ENTITY_ROLES.find(role => [role, ROLE_LABELS[role], t('bankRules.statementAnalysis.savedRole.' + role)]
    .some(value => normalizeRole(value) === explicitLabel));
  const translatedLabel = exactRole ? t('bankRules.statementAnalysis.savedRole.' + exactRole) : '';
  const sharedOwners = /^(?:tu empresa comparte los mismos socios con la entidad|your company shares the same owners with the entity|your company shares the same partners with the entity)$/.test(normalizeRole(existing));
  const confirmedBusiness = parseConfirmedBusinessIdentity(existing);
  const relationshipSummary = confirmedBusiness?.name ?? (sharedOwners ? label('relationshipSharedOwners') : exactRole ? (translatedLabel === 'bankRules.statementAnalysis.savedRole.' + exactRole ? ROLE_LABELS[exactRole] : translatedLabel) : existing);
  type Step = 'kind' | 'searching' | 'candidate' | 'choices' | 'company-details' | 'refine' | 'person' | 'edit' | 'saved';
  const [step, setStep] = useState<Step>(existing ? 'saved' : 'kind');
  const [draft, setDraft] = useState(existing);
  const [commercialName, setCommercialName] = useState('');
  const [matches, setMatches] = useState<PublicBusinessMatch[]>([]);
  const [candidate, setCandidate] = useState<PublicBusinessMatch | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const lookup = useRef<AbortController | null>(null);
  const saving = useRef(false);
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const domain = observedPublicBusinessDomain(name, rows.filter(row => row.state !== 'ignored'));
  const evidenceCacheKey = 'aeng-public-evidence-v2:' + JSON.stringify([companyId, rows[0]?.entity?.id ?? '', name.trim().toLowerCase(), domain]);
  useEffect(() => () => lookup.current?.abort(), []);

  const chooseType = (kind: 'person' | 'company') => {
    setMessage('');
    setDraft('');
    if (kind === 'person') { setStep('person'); return; }
    // The explicit company choice permits querying only a public name/domain.
    // Never send the bank description, holder, transaction IDs or amounts.
    void search(domain || publicBusinessLabel(confirmedIdentity || name), true);
  };
  async function search(query: string, useCache = false) {
    const safeQuery = publicBusinessLabel(query.trim());
    if (lookup.current || saving.current) return;
    setCandidate(null);
    setMatches([]);
    setMessage('');
    if (!safeQuery || safeQuery.length > 80) {
      setStep('company-details');
      setMessage('publicLookupNotFound');
      return;
    }
    const cached = useCache ? readPublicEvidence(evidenceCacheKey) : null;
    if (cached) {
      setCandidate(cached);
      setStep('candidate');
      return;
    }
    const request = new AbortController();
    lookup.current = request;
    setStep('searching');
    try {
      const res = await fetch('/api/company-knowledge/public-business?source=entity&companyId=' + encodeURIComponent(companyId), {
        method: 'POST', signal: request.signal, headers: { 'Content-Type': 'application/json', 'x-locale': language },
        body: JSON.stringify({ publicName: safeQuery, manual: true }),
      });
      if (request.signal.aborted) return;
      const result = await res.json();
      if (request.signal.aborted) return;
      if (!res.ok) {
        setMessage('publicLookupUnavailable');
        setStep('company-details');
        return;
      }
      const options = Array.isArray(result.candidates) ? result.candidates.filter(isPublicBusinessMatch) : [];
      if (options.length === 1) { setCandidate(options[0]); setStep('candidate'); }
      else if (options.length > 1) { setMatches(options); setStep('choices'); }
      else {
        setMessage(result.openSourcesAvailable === false ? 'publicLookupUnavailable' : 'publicLookupNotFound');
        setStep('company-details');
      }
    } catch {
      if (!request.signal.aborted) { setMessage('publicLookupUnavailable'); setStep('company-details'); }
    } finally { if (lookup.current === request) lookup.current = null; }
  }
  function reset() {
    lookup.current?.abort();
    lookup.current = null;
    setCandidate(null);
    setMatches([]);
    setDraft('');
    setMessage('');
    setStep(existing ? 'saved' : 'kind');
  }
  async function confirm(value: string, publicMatch?: PublicBusinessMatch) {
    const relationship = value.trim().replace(/\s+/g, ' ').slice(0, 400);
    if (relationship.length < 2 || saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage('');
    try {
      const keywords = [...new Set(name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]{2,}/g) ?? [])].slice(0, 30);
      const title = name.slice(0, 200);
      const res = await fetch('/api/ai-assistant/memory?companyId=' + encodeURIComponent(companyId), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId, decision: 'approve', scope: 'bank_relationship', proposal: {
          type: 'fact', title, content: title + ': ' + relationship, keywords,
        } }),
      });
      if (!res.ok) { setMessage('identitySaveFailed'); return; }
      if (publicMatch) rememberPublicEvidence(evidenceCacheKey, publicMatch);
      setDraft(relationship);
      setStep('saved');
      onConfirm(relationship);
      if (details.current) details.current.open = false;
      trigger.current?.focus();
    } catch { setMessage('identitySaveFailed'); }
    finally { saving.current = false; setBusy(false); }
  }
  function confirmCompany(match: PublicBusinessMatch) {
    // Identity/activity is descriptive context, never a confirmed transaction purpose.
    const activity = match.identityOnly ? '' : conciseBusinessActivity(match.summary || match.sourceSummary || '');
    void confirm(formatConfirmedBusinessIdentity(match.name, activity, language === 'es' ? 'es' : 'en'), match);
  }
  const source = (match: PublicBusinessMatch) => <a href={match.url} target="_blank" rel="noopener noreferrer" className="underline">{label('publicLookupSource')}</a>;
  const activityLabel = (match: PublicBusinessMatch) => !match.identityOnly && (conciseBusinessActivity(match.summary || match.sourceSummary || '') || match.summary);
  const textStep = step === 'person' || step === 'company-details' || step === 'edit';
  return <details data-context-help="rules.relation" ref={details} className="group min-w-0">
    <summary ref={trigger} className="flex w-fit min-w-0 max-w-full cursor-pointer list-none items-center gap-2 rounded-md border border-neutral-950/40 bg-white/90 px-3 py-1.5 text-sm font-semibold text-neutral-950 shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
      {existing && <span aria-hidden="true" className="shrink-0 text-emerald-800">{'\u2713'}</span>}
      <span className="min-w-0 truncate" title={existing || undefined}>{relationshipSummary || label('relationshipTitle')}</span>
      <span aria-hidden="true" className="ml-0.5 inline-flex shrink-0 group-open:rotate-180 motion-safe:transition-transform">⌄</span>
    </summary>
    <div className="mt-2 w-full space-y-3 rounded-md border bg-card p-3 text-card-foreground sm:w-96" data-context-help="rules.relation" data-testid="entity-identification">
      {step === 'kind' && <>
        <p className="font-medium">{t('bankRules.statementAnalysis.identityKindQuestion', { name })}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => chooseType('person')}>{label('identityPerson')}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => chooseType('company')}>{label('identityCompany')}</Button>
        </div>
      </>}
      {step === 'searching' && <p role="status">{label('publicLookupWorking')}</p>}
      {step === 'candidate' && candidate && <>
        <p className="font-medium">{t('bankRules.statementAnalysis.identityCandidateQuestion', { name: candidate.name })}</p>
        {activityLabel(candidate) && <p>{activityLabel(candidate)}</p>}
        <p className="text-sm">{source(candidate)}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={busy} onClick={() => confirmCompany(candidate)}>{label('identityYes')}</Button>
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => {
            setCandidate(null); setCommercialName(''); setMessage(''); setStep('refine');
          }}>{label('identityNo')}</Button>
        </div>
      </>}
      {step === 'choices' && <>
        <p className="font-medium">{label('publicLookupChoose')}</p>
        {rankPublicBusinesses(matches, rows, name).map(option => <div key={option.url + option.name} className="space-y-1 rounded border p-2">
          <Button type="button" variant="outline" size="sm" onClick={() => { setCandidate(option); setStep('candidate'); }}>{option.name}</Button>
          {activityLabel(option) && <p className="text-sm">{activityLabel(option)}</p>}
          <p className="text-xs">{source(option)}</p>
        </div>)}
        <Button type="button" size="sm" variant="ghost" onClick={() => { setStep('refine'); setCommercialName(''); }}>{label('publicLookupNone')}</Button>
      </>}
      {step === 'refine' && <>
        <label className="block text-sm font-medium">{label('identityCorrectName')}
          <input className="mt-1 block w-full rounded border bg-background p-2" value={commercialName} maxLength={80}
            onChange={event => setCommercialName(event.target.value)}
            onKeyDown={event => submitTextOnEnter(event, Boolean(commercialName.trim()), () => void search(commercialName))} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={!commercialName.trim()} onClick={() => void search(commercialName)}>{label('identityContinue')}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => { setStep('company-details'); setMessage(''); }}>{label('identityUnknownName')}</Button>
        </div>
      </>}
      {step === 'saved' && <>
        <p className="font-medium">{label('identityConfirmed')} {confirmedBusiness?.name ?? existing ?? draft}</p>
        {confirmedBusiness?.activity && <p className="text-sm">{confirmedBusiness.activity}</p>}
        <Button type="button" size="sm" variant="outline" onClick={() => { setDraft(existing); setStep('edit'); }}>{label('identityEdit')}</Button>
      </>}
      {textStep && <>
        {message && message !== 'identitySaveFailed' && <p role="status" className="text-sm text-muted-foreground">{label(message)}</p>}
        <label className="block text-sm font-medium">
          {step === 'person' ? t('bankRules.statementAnalysis.identityPersonQuestion', { name }) : step === 'company-details' ? t('bankRules.statementAnalysis.identityCompanyQuestion', { name }) : label('identityEdit')}
          <textarea className="mt-1 block w-full rounded border bg-background p-2" rows={2} maxLength={300} value={draft} disabled={busy}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => submitTextOnEnter(event, !busy && draft.trim().length >= 2, () => void confirm(draft))} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={busy || draft.trim().length < 2} onClick={() => void confirm(draft)}>{label('relationshipConfirm')}</Button>
          {step === 'company-details' && <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => { setCommercialName(''); setStep('refine'); setMessage(''); }}>{label('identityCorrectName')}</Button>}
        </div>
      </>}
      {message === 'identitySaveFailed' && <p role="alert">{label(message)}</p>}
      {step !== 'kind' && step !== 'saved' && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={reset}>{label('identityBack')}</Button>}
    </div>
  </details>;
}


const bankReferenceMarker = /\b(?:conf(?:irmation)?|ref(?:erence)?|txn|trace|auth(?:orization)?)\s*[#:]|\b(?:conf|ref|trace)\s+(?=[a-z0-9]{5,})/i;

function accountMovementText(description: string, party?: string) {
  // Remove reference values, not the text that follows them. A memo after a
  // confirmation number may distinguish a payment from every other payment.
  let text = description.replace(new RegExp('(?:' + bankReferenceMarker.source + ')' + '\\s*[a-z0-9][a-z0-9-]*', 'gi'), ' ')
    .replace(/\b(?:co\s+)?id\s*:\s*[a-z0-9][a-z0-9-]*/gi, ' ');
  if (party) {
    const target = party.trim();
    if (target) {
      const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'giu'), ' [counterparty] ');
    }
  }
  // Numeric identifiers/amounts remain excluded; ordinary memo words remain.
  return text.replace(/\b(?=[a-z0-9-]*\d)[a-z0-9-]+\b/gi, '').replace(/\s+/g, ' ').trim().slice(0, 1000);
}
function readEdiCredit(row: Result) {
  if (!(row.amount > 0)) return null;
  // EDI credits keep the originator/payment prefix and the complete named
  // recipient field. Only the single ID token is allowed to vary.
  const fields = row.description.trim().match(/^(\S.+?\s+DES:\s*EDI PAYMNT\s+ID:)\s*[a-z0-9-]+\s+(INDN:\s*[\p{L}\p{M}][\p{L}\p{M}\s&'’.,-]+)$/iu);
  return fields ? { prefix: fields[1], suffix: fields[2] } : null;
}

const normalizeRuleText = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

// An incomplete trailing CO ID marker is bank metadata, not a different
// participant. A date at the end of a DES field is a settlement date, not a
// different payment purpose. Keep the other fields and the full named party.
function readNamedBankPayment(description: string) {
  const fields = description.trim().match(/^(\S.+?\s+DES:\s*)([^:]+?)\s+ID:\s*[a-z0-9-]+\s+(INDN:\s*[\p{L}\p{M}][\p{L}\p{M}\s&'’.,-]*?\s+CO)(?:\s+ID)?$/iu);
  if (!fields) return null;
  const dated = fields[2].match(/^(.+?)(?:\s+)(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])$/);
  return { prefix: fields[1] + (dated ? dated[1] + ' ' : fields[2] + ' ID:'), suffix: fields[3], dated: Boolean(dated) };
}


function previewPattern(row: Result, allowBlank: boolean, relationship = '') {
  if (row.state !== 'pending' || !Number.isFinite(row.amount) || row.amount === 0) return null;
  const edi = readEdiCredit(row);
  const named = !edi ? readNamedBankPayment(row.description) : null;
  const description = edi ? JSON.stringify(['edi', normalizeRuleText(edi.prefix), normalizeRuleText(edi.suffix)])
    : named ? JSON.stringify(['named', named.dated, normalizeRuleText(named.prefix), normalizeRuleText(named.suffix)])
    : (() => {
      const rent = readRecurringRentMemo(row.description, relationship || row.entity?.rememberedRelationship || '');
      return rent ? JSON.stringify(['recurring-rent', rent.payer, rent.beneficiary]) : accountMovementText(row.description, row.entity?.name).toLowerCase();
    })();
  return description || allowBlank ? JSON.stringify([row.bankAccountId, row.currency, Math.sign(row.amount), description]) : null;
}

function matchingPreviewRows(rows: Result[], relationship = '') {
  const first = rows[0];
  if (!first) return false;
  const allowBlank = rows.length === 1;
  const pattern = previewPattern(first, allowBlank, relationship);
  if (pattern !== null && rows.every(row => previewPattern(row, allowBlank, relationship) === pattern)) return true;
  if (!rows.every(row => row.state === 'pending' && row.bankAccountId === first.bankAccountId && row.currency === first.currency && Math.sign(row.amount) === Math.sign(first.amount))) return false;
  // Known recurring-rent concepts retain their stricter beneficiary/purpose comparison.
  if (rows.some(row => readRecurringRentMemo(row.description, relationship || row.entity?.rememberedRelationship || ''))) return false;
  return Boolean(inspectBankMovementVariants(rows));
}

function selectionConflictIds(rows: Result[], relationship = '') {
  if (!rows.length || matchingPreviewRows(rows, relationship)) return new Set<string>();
  const patterns = new Map<string, string[]>();
  for (const row of rows) {
    const pattern = previewPattern(row, false, relationship);
    if (pattern === null) continue;
    const ids = patterns.get(pattern) ?? [];
    ids.push(row.id);
    patterns.set(pattern, ids);
  }
  // Join only clusters whose entire selection passes the same comparison.
  // This prevents a shorter alias from linking two contradictory full names.
  const byId = new Map(rows.map(row => [row.id, row]));
  const clusters = [...patterns.values()];
  for (let i = 0; i < clusters.length; i++) {
    for (let j = i + 1; j < clusters.length;) {
      const joined = [...clusters[i], ...clusters[j]];
      if (matchingPreviewRows(joined.map(id => byId.get(id)!), relationship)) {
        clusters[i] = joined; clusters.splice(j, 1);
      } else j++;
    }
  }
  const [largest, next] = clusters.sort((a, b) => b.length - a.length);
  const baseline = largest && largest.length > (next?.length ?? 0) ? new Set(largest) : null;
  return new Set(rows.filter(row => !baseline?.has(row.id)).map(row => row.id));
}

export type StatementRuleSuggestion = {
  companyId: string;
  name: string;
  role: string;
  bankAccountId: string;
  bankAccount: string;
  exampleCount: number;
  sourceMovementIds?:string[];
  direction: 'debit' | 'credit';
  account: GlAccountOption;
  conditionType: 'starts_with' | 'equals' | 'recurring_rent' | 'reviewed_variants';
  conditionValue: string;
  requiredDescription?: string;
  requiredDescriptionOperator?: 'ends_with';
  intent?: TransactionIntent;
};

function selectedRuleSuggestion(rows: Result[], companyId: string, entityName: string, role: string, account: GlAccountOption, language: string): StatementRuleSuggestion | null {
  const first = rows[0];
  if (!first?.bankAccountId || !matchingPreviewRows(rows, role)) return null;
  const recurring = readRecurringRentMemo(first.description, role);
  if (recurring) {
    const value = recurring.payer + ' | ' + recurring.beneficiary;
    if (rows.every(row => matchesRecurringRentCondition(row.description, value, row.amount))) return {
      companyId, name: contextualRuleName(entityName, rows, account, language), role, account,
      bankAccountId: first.bankAccountId, bankAccount: first.bankAccount,
      exampleCount: rows.length, sourceMovementIds:rows.map(row=>row.id), direction: first.amount < 0 ? 'debit' : 'credit',
      conditionType: 'recurring_rent', conditionValue: value,
    };
  }
  const variants = inspectBankMovementVariants(rows);
  if (variants && rows.every(row => matchesReviewedVariants(row.description, variants.value, row.amount))) return {
    companyId, name: contextualRuleName(entityName, rows, account, language), role, account,
    bankAccountId: first.bankAccountId, bankAccount: first.bankAccount, exampleCount: rows.length, sourceMovementIds:rows.map(row=>row.id),
    direction: first.amount < 0 ? 'debit' : 'credit', conditionType: 'reviewed_variants', conditionValue: variants.value,
  };
  const raw = first.description.trim();
  const edi = readEdiCredit(first);
  const normalize = normalizeRuleText;
  // Keep both the payment type and the bank's complete named-party field.
  // Matching just the prefix before the ACH reference would include other people.
  const achFields = /^(\S.+?\s+DES:\s*ACH PMT\s+ID:)\s*\S+\s+(INDN:\s*[^:]+?\s+CO\s+ID:)/i;
  const ach = raw.match(achFields);
  if (ach && !rows.every(row => {
    const fields = row.description.trim().match(achFields);
    return fields && normalize(fields[1]) === normalize(ach[1]) && normalize(fields[2]) === normalize(ach[2]);
  })) return null;
  const named = !edi && !ach ? readNamedBankPayment(raw) : null;
  if (named && !rows.every(row => {
    const fields = readNamedBankPayment(row.description);
    return fields && fields.dated === named.dated && normalize(fields.prefix) === normalize(named.prefix) && normalize(fields.suffix) === normalize(named.suffix);
  })) return null;
  const mixedNamedSuffix = named && rows.some(row => !normalize(row.description).endsWith(normalize(named.suffix)));
  const marker = raw.match(bankReferenceMarker);
  const prefix = edi?.prefix ?? ach?.[1] ?? named?.prefix ?? (marker && marker.index !== undefined && /[#:]$/.test(marker[0])
    ? raw.slice(0, marker.index + marker[0].length) : '');
  const value = prefix || raw;
  // If the bank places an economic memo after the reference, a prefix alone
  // would also match other purposes for the same party. Preserve its suffix.
  const referenceSuffix = !edi && !ach && !named && marker?.index !== undefined
    ? raw.slice(marker.index + marker[0].length).trim().replace(/^[^\s;,]+/, '').trim()
    : '';
  if (referenceSuffix && !rows.every(row => normalize(row.description).endsWith(normalize(referenceSuffix)))) return null;
  // A single movement may propose a narrowly scoped rule for the operator to review.
  if (!value || (!edi && !ach && !named && !rows.every(row => {
    const description = row.description.trim().toLowerCase();
    return prefix ? description.startsWith(value.toLowerCase()) : description === value.toLowerCase();
  }))) return null;
  return {
    companyId, name: contextualRuleName(entityName, rows, account, language), role, account,
    bankAccountId: first.bankAccountId, bankAccount: first.bankAccount,
    exampleCount: rows.length, sourceMovementIds:rows.map(row=>row.id), direction: first.amount < 0 ? 'debit' : 'credit',
    conditionType: prefix ? 'starts_with' : 'equals', conditionValue: value,
    ...(edi ? { requiredDescription: edi.suffix, requiredDescriptionOperator: 'ends_with' as const }
      : ach ? { requiredDescription: ach[2] } : named ? { requiredDescription: named.suffix, ...(!mixedNamedSuffix ? { requiredDescriptionOperator: 'ends_with' as const } : {}) } : referenceSuffix ? { requiredDescription: referenceSuffix, requiredDescriptionOperator: 'ends_with' as const } : {}),
  };
}

function contextualRuleName(entity: string, rows: Result[], account: GlAccountOption, language: string) {
  const components = account.name.split(' \u00b7 ').map(part => part.trim()).filter(Boolean);
  // Account captions may be bilingual. Keep the actual selected leaf and its
  // purpose, not just the parent, while making each participant distinct.
  const localized = components.map(part => {
    const labels = part.split(' / ').map(label => label.trim()).filter(Boolean);
    return language === 'es' ? labels.at(-1) : labels[0];
  });
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const value of [entity, account.accountType === 'revenue' ? undefined : sharedAssociatedName(rows), ...localized]) {
    if (!value?.trim()) continue;
    const key = normalizeRuleText(value.normalize('NFKC'));
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(value.trim());
  }
  return parts.join(' \u00b7 ');
}

function contextualMemo(rows: Result[]) {
  const memos = rows.map(row => {
    const description = accountMovementText(row.description, row.entity?.name);
    const fields = description.split(/\b(?:for|para|memo|concepto|concept|purpose)\s*[:=]?\s+|;\s*/i).slice(1);
    const memo = fields.find(field => /\p{L}{3,}/u.test(field))?.replace(/\[counterparty\]/gi, '').replace(/^["'“\s]+|["'”\s.,;]+$/g, '').trim() ?? '';
    return memo.length <= 65 ? memo : '';
  });
  const first = memos[0];
  return first && memos.every(memo => normalizeRuleText(memo) === normalizeRuleText(first)) ? first : '';
}

// A bank's INDN field is an observed associated name, not proof of ownership.
// Use it only when every selected movement identifies the same participant.
function sharedAssociatedName(rows: Result[]) {
  const names = rows.map(row => {
    const people = (row.participants ?? []).filter(participant => participant.kind === 'indn');
    return people.length === 1 ? people[0].name.trim() : '';
  });
  const first = names[0];
  return first && names.every(name => normalizeRuleText(name.normalize('NFKC')) === normalizeRuleText(first.normalize('NFKC'))) ? first : inspectBankMovementVariants(rows)?.associatedName ?? '';
}

function contextualProposedSubaccountName(base: string | undefined, entity: string | undefined, rows: Result[], accountType?: string) {
  // Service income belongs to the entity; INDN is evidence of the associated
  // person, not a reason to add that person to every revenue account name.
  if (accountType === 'revenue' && entity?.trim()) return entity.trim();
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const parts = [base?.trim() ?? ''].filter(Boolean);
  for (const value of [entity?.trim(), sharedAssociatedName(rows), contextualMemo(rows)]) {
    if (value && !(' ' + normalize(parts.join(' ')) + ' ').includes(' ' + normalize(value) + ' ')) parts.push(value);
  }
  return parts.join(' · ');
}

function PreviewAccountHelp({ companyId, rows, role, accounts, bulk, onCreated, onAccountChanged, isAccountAssigned, onResult }: { companyId: string; rows: Result[]; role: string; accounts: GlAccountOption[]; onCreated: (account: GuidanceAccount, intent?: TransactionIntent) => void; onAccountChanged: (id: string, account: GuidanceAccount | null) => void; isAccountAssigned: (id: string) => boolean; bulk: { count: number; code: string; apply: () => void } | null; onResult: (id: string | null, alternatives?: string[], chosen?: boolean, intent?: TransactionIntent) => void }) {
  const { t, language } = useLanguageStore();
  const label = (key: string) => t('bankRules.statementAnalysis.' + key);
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [guidance, setGuidance] = useState<AccountGuidance>();
  const [interpretation, setInterpretation] = useState('');
  const [proposal, setProposal] = useState<{ parent: GuidanceAccount; name: string } | null>(null);
  const [selectedCode, setSelectedCode] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [createdSubaccount, setCreatedSubaccount] = useState<GuidanceAccount | null>(null);
  const [creatingSubaccount, setCreatingSubaccount] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const previousRole = useRef(role);
  const resetClarification = useRef(false);
  const localOnlyPreview = useRef(false);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (previousRole.current === role) return;
    previousRole.current = role;
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setQuestion('');
    setGuidance(undefined);
    setInterpretation('');
    setProposal(null);
    setSelectedCode('');
    setCreatedSubaccount(null);
    setMessage('');
    setCollapsed(false);
  }, [role]);
  const compatibleSelection = matchingPreviewRows(rows, role);
  const mixedSelection = rows.length > 0 && !compatibleSelection;
  const associatedName = sharedAssociatedName(rows);
  const selectedEntityName = rows[0]?.entity?.name;
  const identifiedEntityName = parseConfirmedBusinessIdentity(role)?.name ?? selectedEntityName;
  const getAccount = async (resume = false) => {
    // Prefer the explicit concept over a bare beneficiary when the selected
    // rows have already passed the compatibility check.
    const variant = inspectBankMovementVariants(rows);
    const row = rows.find(movement => readRecurringRentMemo(movement.description, role)?.explicit) ?? rows[variant?.representativeIndex ?? 0];
    const answer = resume ? '' : reply.trim();
    setCollapsed(false);
    if (pending.current || (!resume && question && !answer)) return;
    if (!row || !compatibleSelection) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setMessage('');
    onResult(null);
    setGuidance(undefined);
    setInterpretation('');
    setProposal(null);
    setSelectedCode('');
    setCreatedSubaccount(null);
    const next = answer ? [...history, answer] : history;
    try {
      const response = await fetch('/api/learning/suggest-role?companyId=' + encodeURIComponent(companyId), {
        method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'x-locale': language },
        body: JSON.stringify({
          previewAccountOnly: true,
          previewSelection: { bankAccountId: row.bankAccountId, ids: rows.map(movement => movement.id) },
          previewReviewVariants: Boolean(variant && !rows.some(movement => readRecurringRentMemo(movement.description, role))),
          resetClarification: resetClarification.current,
          previewRole: role,
          previewCounterparty: row.entity?.name,
          previewAnswer: answer,
          previewQuestion: answer ? question : undefined,
          description: accountMovementText(row.description, row.entity?.name) || label('accountUnknownMovement'),
          directionProfile: { creditPct: Number(row.amount > 0), debitPct: Number(row.amount < 0) },
          movementClarification: next.slice(-3).map(part => part.slice(0, 150)).join(' '),
        }),
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        // The server saved this exact answer before the provider failed. Do not
        // reset the persisted conversation on retry; keep the draft visible.
        if (data.clarificationSaved === true) resetClarification.current = false;
        setMessage(data.code === 'AI_NOT_CONFIGURED' ? 'relationshipUnavailable' : data.code === 'AI_PROVIDER_RATE_LIMITED' ? 'relationshipRateLimited' : data.code === 'AI_PREVIEW_INVALID' ? 'accountPreviewInvalid' : 'relationshipFailed');
        return;
      }
      setInterpretation(typeof data.interpretation === 'string' ? data.interpretation : '');
      const proposedParent = accounts.find(account => account.id === data.subaccountProposal?.parent?.id);
      if (proposedParent && typeof data.subaccountProposal.name === 'string') {
        setProposal({ parent: { ...proposedParent, parentId: proposedParent.parentId ?? null }, name: data.subaccountProposal.name });
      }
      resetClarification.current = false;
      setHistory(next.slice(-3));
      if (answer) setReply('');
      setQuestion(typeof data.question === 'string' ? data.question : '');
      const id = typeof data.accountId === 'string' && !data.question ? data.accountId : null;
      const candidates = Array.isArray(data.candidateIds) ? data.candidateIds.filter((key: unknown): key is string => typeof key === 'string') : undefined;
      const parsedIntent = transactionIntentSchema.safeParse(data.accountGuidance?.intent);
      onResult(id, candidates, false, id && data.accountGuidance?.account?.id === id && data.accountGuidance?.needsClarification === false && parsedIntent.success ? parsedIntent.data : undefined);
      if (id) {
        setGuidance(data.accountGuidance as AccountGuidance | undefined);
        setSelectedCode(accounts.find(account => account.id === id)?.code ?? '');
        setMessage('accountGroupSuggested');
      }
      else if (!data.question) setMessage(data.understood === 'ownerWithdrawal' ? (candidates?.length ? 'accountWithdrawalChoices' : 'accountWithdrawalMissing') : data.understood === 'ownerAdvance' ? 'accountOwnerAdvanceChoices' : data.accountIssue === 'rejected' ? 'accountPreviewRejected' : data.accountIssue === 'missing' ? 'accountPreviewMissing' : data.accountIssue === 'unresolved' ? 'accountPreviewUnresolved' : 'accountNoMatch');
    } catch { if (!controller.signal.aborted) setMessage('relationshipFailed'); }
    finally { if (pending.current === controller) { pending.current = null; setBusy(false); } }
  };
  const startOver = () => {
    if (pending.current || !compatibleSelection) return;
    setCollapsed(false);
    setReply('');
    setHistory([]);
    resetClarification.current = true;
    setGuidance(undefined);
    setInterpretation('');
    setProposal(null);
    setSelectedCode('');
    setCreatedSubaccount(null);
    setMessage('');
    onResult(null, []);
    setQuestion(label('accountPurposeQuestion'));
  };
  const canReply = !busy && Boolean(reply.trim());
  return <>
    <Button type="button" size="sm" variant="secondary" disabled={!compatibleSelection || busy || creatingSubaccount}
      className="lg:col-start-3 lg:justify-self-end" title={label('accountPreviewPrivacy')}
      data-context-help="rules.suggestAccount" onClick={() => void getAccount(true)}>
      {label(busy ? 'relationshipWorking' : 'accountLookUp')}
    </Button>
    {mixedSelection && <div role="status" className="order-last col-span-full w-full rounded-md border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-950 dark:border-red-500 dark:bg-red-950 dark:text-red-100">
      <strong className="block text-base"><span aria-hidden="true">⚠ </span>{label('accountMixedTitle')}</strong>
      <p>{label('accountMixedSelection')}</p>
    </div>}
    {!collapsed && (busy || question || message || bulk || interpretation) && <div className="order-last col-span-full grid w-full gap-2 rounded-md border bg-card p-3 text-card-foreground sm:grid-cols-[1fr_auto]">
    <div>
      <p className="text-xs text-muted-foreground">{label('accountPreviewPrivacy')}</p>
      {interpretation && <p className="text-sm">{t('bankRules.statementAnalysis.accountInterpretation', { interpretation })}</p>}
      {question && <label className="block pt-1 text-sm">{question}
        <input className="mt-1 block w-full rounded border bg-background px-2 py-1" maxLength={110}
          value={reply} disabled={busy} onChange={event => setReply(event.target.value)}
          onKeyDown={event => submitTextOnEnter(event, canReply, getAccount)} />
      </label>}
      {!busy && (question || message) && <Button type="button" variant="ghost" size="sm" onClick={startOver}>{label('accountStartOver')}</Button>}
      {message && <p role="status">{label(message === 'accountPreviewMissing' && !proposal ? 'accountPreviewNoParent' : message)}{message === 'relationshipUnavailable' && <> <ConfigureAiLink /></>}</p>}
      {proposal && <p className="text-sm">{t('bankRules.statementAnalysis.accountSubaccountProposal', { name: proposal.name, parent: proposal.parent.name, code: proposal.parent.code })}</p>}
      {associatedName && selectedEntityName && (guidance?.account || proposal || selectedCode) && <p className="text-sm" data-context-help="rules.suggestAccount" data-testid="account-participant-context">
        {language === 'es' ? 'Entidad' : 'Entity'}: <strong>{selectedEntityName}</strong> · {t('bankRules.statementAnalysis.participantKind.indn')}: <strong>{associatedName}</strong>
      </p>}
      {(guidance?.account || proposal || selectedCode) && <EntityAccountGuidance companyId={companyId} guidance={guidance}
        accounts={accounts.filter(account => account.accountType === (guidance?.account?.accountType ?? proposal?.parent.accountType ?? accounts.find(selected => selected.code === selectedCode)?.accountType)).map(account => ({ ...account, parentId: account.parentId ?? null }) as GuidanceAccount)}
        locale={language} rentReceipt={Boolean(rows[0] && rows[0].amount > 0)} clarification="" selectedCode={selectedCode}
        comparisonAccounts={accounts.map(account => ({ ...account, parentId: account.parentId ?? null }))}
        suggestedEntityName={[identifiedEntityName, associatedName].filter(Boolean).join(' ')}
        scopeEvidence={[selectedEntityName ?? '', identifiedEntityName ?? '', associatedName, ...rows.map(row => row.description), ...history]}
        proposedParentCode={proposal?.parent.code}
        suggestedSubaccountName={contextualProposedSubaccountName(proposal?.name ?? accounts.find(account => account.code === selectedCode)?.name.split(' / ').at(language === 'es' ? -1 : 0), proposal && !associatedName && proposal.parent.accountType !== 'revenue' ? undefined : identifiedEntityName, rows, proposal?.parent.accountType ?? accounts.find(account => account.code === selectedCode)?.accountType)} onClarify={() => {}} onBusyChange={setCreatingSubaccount} t={t}
        confirmCreateInChart restrictToSuggestion allowSuggestedBreakdown onAccountChanged={(id, account) => {
          if (createdSubaccount?.id === id) setCreatedSubaccount(account);
          if (guidance?.account?.id === id) setGuidance(previous => previous ? { ...previous, account } : previous);
          if (!account && accounts.find(item => item.id === id)?.code === selectedCode) setSelectedCode('');
          onAccountChanged(id, account);
        }} isAccountAssigned={isAccountAssigned} onCreated={account => { setCreatedSubaccount(account); setProposal(null); onCreated(account, guidance?.account?.id === account.parentId && guidance?.needsClarification === false ? guidance.intent ?? undefined : undefined); }}
        onSelect={code => {
          setSelectedCode(code);
          const existing = accounts.find(account => account.code === code);
          if (existing) { setProposal(null); onResult(existing.id, undefined, true, guidance?.account?.id === existing.id && guidance?.needsClarification === false ? guidance.intent ?? undefined : undefined); }
        }} />}
      {createdSubaccount && <p role="status">{t('bankRules.statementAnalysis.subaccountCreated', { code: createdSubaccount.code, name: createdSubaccount.name })}</p>}
      {bulk && <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
        <Button type="button" size="sm" disabled={busy || creatingSubaccount} onClick={() => { bulk.apply(); setCollapsed(true); setMessage(''); }}>
          {t(bulk.count === 1 ? 'bankRules.statementAnalysis.assignBatchOne' : 'bankRules.statementAnalysis.assignBatchMany', { count: bulk.count, code: bulk.code })}
        </Button>
        <span className="text-xs text-muted-foreground">{label('assignBatchPreview')}</span>
      </div>}
    </div>
    {question && <Button type="button" size="sm" variant="outline" disabled={!canReply} onClick={() => void getAccount()}>
      {label(busy ? 'relationshipWorking' : 'accountAnswer')}
    </Button>}
  </div>}
  </>;
}

export function BankStatementAnalysisPanel({ companyId, accounts: baseAccounts, onClose, onSuggestRule, onAccountChanged }: { companyId: string; accounts: GlAccountOption[]; onClose: () => void; onSuggestRule: (draft: StatementRuleSuggestion, onSaved: () => void) => void; onAccountChanged?: (id: string, account: GuidanceAccount | null) => void }) {
  const { formatAccountingDate } = useCompanyDates();
  const { t, language } = useLanguageStore();
  const [createdAccounts, setCreatedAccounts] = useState<GuidanceAccount[]>([]);
  const [deletedAccountIds, setDeletedAccountIds] = useState<string[]>([]);
  const accounts = [...baseAccounts.filter(base => !createdAccounts.some(account => account.id === base.id)), ...createdAccounts].filter(account => !deletedAccountIds.includes(account.id));
  const [statements, setStatements] = useState<Statement[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(() => new Set());
  const [savedRuleGroups, setSavedRuleGroups] = useState<Record<string, boolean>>({});
  const [choices, setChoices] = useState<Record<string, string | null>>({});
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const [roles, setRoles] = useState<Record<string, string>>({});
  const [rulePatternWarning, setRulePatternWarning] = useState<string | null>(null);
  const [guided, setGuided] = useState<Record<string, string | null>>({});
  const [guidedIntents, setGuidedIntents] = useState<Record<string, { accountId: string; intent: TransactionIntent }>>({});
  const [guidanceOptions, setGuidanceOptions] = useState<Record<string, string[]>>({});
  const clearLocalAssignments = (rows: Result[]) => {
    const clear = <T,>(previous: Record<string, T>) => {
      const next = { ...previous };
      for (const row of rows) delete next[row.id];
      return next;
    };
    setChoices(clear);
    setAssigned(clear);
  };
  const effectiveAccountId = (id: string) => choices[id] === undefined ? guided[id] ?? null : choices[id];
  const optionsFor = (row: Result) => accounts.filter(account => row.amount !== 0 &&
    (account.id === guided[row.id] || (guidanceOptions[row.id]?.length ? guidanceOptions[row.id].includes(account.id) : account.normalBalance === (row.amount < 0 ? 'debit' : 'credit'))));
  const [job, setJob] = useState<string[] | null>(null);
  const [report, setReport] = useState<{ results: Result[]; balances: BalanceSummary[]; statementCount: number; bankNames?: string[]; summary?: { rulesCreated: number; pendingGroups: number; totalGroups: number } } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const selectorRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setError(true);
      setLoading(false);
    }, 30_000);
    const params = new URLSearchParams({ companyId });
    for (const id of job ?? []) params.append('statementId', id);
    fetch('/api/bank-rules/analyze-statement?' + params, { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Statement preview failed');
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (job) setReport(data);
        else {
          setStatements(data.statements);
          setSelected(data.statements.length === 1 ? [data.statements[0].id] : []);
        }
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => {
        clearTimeout(timeout);
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [companyId, job]);
  const locale = language === 'es' ? 'es-AR' : 'en-US';
  const date = formatAccountingDate;
  const money = (value: number, currency: string) => new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
  const renderSavedRows = (rows: Result[]) => (
      <ul className="divide-y">
        {rows.map(row => (
          <li key={row.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)_8.5rem] items-center gap-3 px-4 py-2 text-sm lg:grid-cols-[4.5rem_minmax(0,1fr)_8.5rem_minmax(14rem,24rem)]">
            <span className="whitespace-nowrap">{date(row.date)}</span>
            <span className="min-w-0" title={row.description}>{row.description}</span>
            <span className="whitespace-nowrap text-right tabular-nums">{money(row.amount, row.currency)}</span>
            <span className="col-start-2 min-w-0 font-medium lg:col-start-auto">{accountLabel(row)}</span>
          </li>
        ))}
      </ul>
  );
  const [totalBeforeBanks, totalAfterBanks] = report
    ? t(report.bankNames?.length
      ? (report.statementCount > 1 ? 'bankRules.statementAnalysis.totalMultipleBanks' : 'bankRules.statementAnalysis.totalOneBank')
      : (report.statementCount > 1 ? 'bankRules.statementAnalysis.totalMultiple' : 'bankRules.statementAnalysis.total'), {
      count: report.results.length, statements: report.statementCount, banks: '{banks}',
    }).split('{banks}')
    : [];
  const setRowsChecked = (ids: string[], checked: boolean) => {
    setSelectedRows(previous => {
      const next = new Set(previous);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  };
  const byEntity = new Map<string | null, { name?: string; rows: Result[] }>();
  for (const row of report?.results ?? []) {
    const key = row.entity?.id ?? null;
    const group = byEntity.get(key) ?? { name: row.entity?.name, rows: [] };
    group.rows.push(row);
    byEntity.set(key, group);
  }
  const entityGroups = [...byEntity].sort(([keyA, a], [keyB, b]) =>
    Number(keyA === null) - Number(keyB === null) || b.rows.length - a.rows.length ||
    (a.name ?? '').localeCompare(b.name ?? '', locale));
  return <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6" aria-labelledby="statement-analysis-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 data-context-help="rules.analysis" id="statement-analysis-title" className="text-lg font-semibold">{t('bankRules.analyzeStatement')}</h3>
          <p data-context-help="rules.analysis" className="text-sm text-muted-foreground">{t('bankRules.statementAnalysis.description')}</p>
        </div>
        <Button type="button" variant="outline" data-context-help="rules.analysisBack" onClick={onClose}>{t('bankRules.statementAnalysis.back')}</Button>
      </div>
      {loading && <p role="status">{t('bankRules.statementAnalysis.loading')}</p>}
      {error && <p role="alert" className="text-destructive">{t('bankRules.statementAnalysis.error')}</p>}
      {!loading && !error && statements.length === 0 && <p>{t('bankRules.statementAnalysis.empty')}</p>}
      {statements.length > 0 && <div className="flex flex-wrap items-start gap-2">
        <details data-context-help="rules.scope" ref={selectorRef} className="min-w-64 rounded border bg-background px-2 py-2 text-sm">
          <summary className="cursor-pointer">
            {t(selected.length === 0 ? 'bankRules.statementAnalysis.choose'
              : selected.length === statements.length && statements.length > 1 ? 'bankRules.statementAnalysis.all'
              : selected.length === 1 ? 'bankRules.statementAnalysis.selectedOne' : 'bankRules.statementAnalysis.selectedMany',
            { count: selected.length })}
          </summary>
          <fieldset disabled={loading} className="mt-2 max-h-56 divide-y overflow-y-auto border-t">
            <legend className="sr-only">{t('bankRules.statementAnalysis.choose')}</legend>
            {statements.length > 1 && <label className="flex items-center gap-2 py-2 font-medium">
              <input type="checkbox" data-context-help="rules.selectMovement" className="size-4 accent-primary" checked={selected.length === statements.length}
                onChange={e => { setSelected(e.target.checked ? statements.map(s => s.id) : []); setReport(null); setError(false); }} />
              {t('bankRules.statementAnalysis.all')}
            </label>}
            {statements.map(s => <label key={s.id} className="flex cursor-pointer items-center gap-2 py-2">
              <input type="checkbox" data-context-help="rules.selectGroupMovements" className="size-4 shrink-0 accent-primary" checked={selected.includes(s.id)}
                onChange={e => {
                  const checked = e.target.checked;
                  setSelected(ids => checked ? [...ids, s.id] : ids.filter(id => id !== s.id));
                  setReport(null);
                  setError(false);
                }} />
              <span>{s.accountName} · {date(s.startDate)} – {date(s.endDate)}</span>
            </label>)}
          </fieldset>
        </details>
        <Button type="button" data-context-help="rules.analyze" disabled={loading || selected.length === 0} onClick={() => {
          if (selectorRef.current) selectorRef.current.open = false;
          setReport(null);
          setLoading(true);
          setError(false);
          setSelectedRows(new Set());
          setSavedRuleGroups({});
          setChoices({});
          setRoles({});
          setGuided({});
          setGuidedIntents({});
          setGuidanceOptions({});
          setAssigned({});
          setRulePatternWarning(null);
          setJob([...selected]);
        }}>
          {t('bankRules.analyzeStatement')}
        </Button>
      </div>}
      {report && <div className="space-y-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
          <p className="font-medium">
            {totalBeforeBanks}
            {report.bankNames?.length ? <span className="text-orange-700 dark:text-orange-400">{report.bankNames.join(' · ')}</span> : null}
            {totalAfterBanks}
          </p>
          {(['opening', 'closing'] as const).map(kind => (
            <div key={kind} className={kind === 'opening' ? 'col-start-2 row-start-1 space-y-1' : 'col-start-2 row-start-2 space-y-1'}>
              {report.balances.map(balance => (
                <dl data-context-help="rules.bankBalances" key={balance.bankAccountId} className="flex flex-wrap items-baseline justify-end gap-x-2 rounded-lg border bg-muted/30 px-3 py-2 sm:flex-nowrap sm:whitespace-nowrap">
                  <dt className="text-xs font-medium text-muted-foreground">
                    {report.balances.length > 1 && <>{balance.accountName} · </>}
                    {t(kind === 'opening' ? 'bankRules.statementAnalysis.openingBalance' : 'bankRules.statementAnalysis.closingBalance')}
                  </dt>
                  <dd className="whitespace-nowrap font-semibold tabular-nums">{money(kind === 'opening' ? balance.openingBalance : balance.closingBalance, balance.currency)}</dd>
                  <dd className="text-xs text-muted-foreground">{date(kind === 'opening' ? balance.openingDate : balance.closingDate)}</dd>
                </dl>
              ))}
            </div>
          ))}
          <p data-context-help="rules.pendingReview" id="statement-analysis-pending" className="col-start-1 row-start-2 font-semibold">
            {t('bankRules.statementAnalysis.pending')} ({report.results.filter(row => row.state === 'pending').length})
          </p>
        </div>
        {report.summary && <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-muted/30 px-4 py-3 text-sm" data-context-help="rules.groupSummary" data-testid="statement-group-summary">
          <span data-context-help="rules.rulesSaved" className="font-semibold">{t('workflow.rulesCount').replace('{count}', String(report.summary.rulesCreated))}</span>
          <span data-context-help="rules.groupCoverage">{t('workflow.groupsProgress').replace('{count}', String(report.summary.totalGroups - report.summary.pendingGroups)).replace('{total}', String(report.summary.totalGroups))}</span>
          <span data-context-help="rules.groupsPending" className="font-semibold text-warning">{t('workflow.groupsPending').replace('{count}', String(report.summary.pendingGroups))}</span>
          <span data-context-help="rules.assigned">{t('workflow.rulesProgress').replace('{count}', String(report.results.filter(row => row.state === 'categorized').length)).replace('{total}', String(report.results.filter(row => row.state !== 'ignored').length))}</span>
        </div>}
        {entityGroups.map(([entity, { name, rows }]) => {
          const groupName = name ?? t('bankRules.statementAnalysis.ungrouped');
          const savedRows = rows.filter(row => row.state === 'categorized' && Boolean(row.account));
          const reviewRows = rows.filter(row => row.state !== 'categorized' || !row.account);
          if (reviewRows.length === 0) {
            const destinations = new Map<string, number>();
            for (const row of savedRows) {
              const label = accountLabel(row);
              destinations.set(label, (destinations.get(label) ?? 0) + 1);
            }
            const confirmedRole = rows[0]?.entity?.confirmedRole;
            return (
              <details data-context-help="rules.entity" key={entity ?? 'ungrouped'} className="group rounded border">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-t bg-orange-400 px-4 py-2 text-neutral-950 focus-visible:outline focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 items-center gap-2 font-medium">
                    <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">▸</span>
                    {groupName} ({rows.length})
                    {confirmedRole && <span className="font-normal">· {t('bankRules.statementAnalysis.savedRole.' + confirmedRole)}</span>}
                  </span>
                  {destinations.size === 1 ? (
                    <span className="min-w-0">
                      {t('bankRules.statementAnalysis.savedAssignment')}: <strong>{destinations.keys().next().value}</strong>
                    </span>
                  ) : (
                    <span className="ml-auto grid min-w-0 max-w-full grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 gap-y-0.5" aria-label={t('bankRules.statementAnalysis.savedByAccount')}>
                      {[...destinations].map(([label, count]) => (
                        <span key={label} className="col-span-2 grid grid-cols-subgrid items-baseline">
                          <span className="text-right tabular-nums">
                            {t(count === 1 ? 'bankRules.statementAnalysis.savedMovementOne' : 'bankRules.statementAnalysis.savedMovementCount', { count })}
                          </span>
                          <strong className="[overflow-wrap:anywhere]">{label}</strong>
                        </span>
                      ))}
                    </span>
                  )}
                </summary>
                {renderSavedRows(savedRows)}
              </details>
            );
          }
          // A saved rule is not a saved accounting entry. Only the current,
          // read-only analysis establishes which rows actually match a rule.
          const ruleRows = entity === null ? [] : reviewRows.filter(row => Boolean(row.draftRule) || (row.state === 'suggested' && row.rule && row.account));
          const ruleIds = new Set(ruleRows.map(row => row.id));
          const unresolvedRows = reviewRows.filter(row => !ruleIds.has(row.id));
          const pendingCount = unresolvedRows.filter(row => row.state === 'pending' || row.state === 'conflict').length;
          const draftCount = ruleRows.filter(row => Boolean(row.draftRule)).length;
          const activeCount = ruleRows.length - draftCount;
          const ruleDestinations = new Map<string, number>();
          for (const row of ruleRows) {
            const label = ruleAccountLabel(row);
            if (label) ruleDestinations.set(label, (ruleDestinations.get(label) ?? 0) + 1);
          }
          const hasRuleSummary = entity !== null && (savedRuleGroups[entity] !== undefined || ruleRows.length > 0);
          const collapsed = entity !== null && (savedRuleGroups[entity] ?? ruleRows.length > 0);
          const visibleReviewRows = collapsed ? unresolvedRows : [...unresolvedRows, ...ruleRows];
          const checked = visibleReviewRows.filter(row => selectedRows.has(row.id));
          const checkedCount = checked.length;
          const eligible = checked.filter(row => row.state === 'pending' && row.amount !== 0 && !assigned[row.id] && guided[row.id] && guided[row.id] === effectiveAccountId(row.id));
          const candidateIds = new Set(eligible.map(row => guided[row.id]));
          const batchAccount = candidateIds.size === 1 ? accounts.find(account => candidateIds.has(account.id)) : undefined;
          const bulk = batchAccount ? { count: eligible.length, code: batchAccount.code, apply: () => {
            setAssigned(previous => {
              const next = { ...previous };
              for (const row of eligible) if (!next[row.id]) next[row.id] = batchAccount.id;
              return next;
            });
          } } : null;
          const savedRole = rows[0]?.entity?.confirmedRole;
          const remembered = rows[0]?.entity?.rememberedRelationship ?? (savedRole ? t('bankRules.statementAnalysis.savedRole.' + savedRole) : '');
          const selectedRole = entity ? roles[entity] ?? remembered : '';
          const conflicts = selectionConflictIds(checked, selectedRole);
          const helpKey = JSON.stringify(checked.map(row => row.id));
          const examples = checked.filter(row => assigned[row.id]);
          const first = examples[0];
          const sameScope = (row: Result) => first && row.bankAccountId === first.bankAccountId &&
            row.currency === first.currency && Math.sign(row.amount) === Math.sign(first.amount);
          const destination = first && accounts.find(account => account.id === assigned[first.id]);
          const ready = Boolean(entity && destination && first?.amount && examples.length >= 1 &&
            examples.length === checkedCount && examples.every(row => sameScope(row) && assigned[row.id] === destination?.id));
          const suggestedDraft = ready && destination
            ? selectedRuleSuggestion(examples, companyId, groupName, selectedRole, destination, language)
            : null;
          const firstIntent = first && guidedIntents[first.id]?.intent;
          const confirmedIntent = firstIntent && examples.every(row => guidedIntents[row.id]?.accountId === destination?.id && guidedIntents[row.id]?.intent === firstIntent) ? firstIntent : undefined;
          const draft = suggestedDraft && confirmedIntent ? { ...suggestedDraft, intent: confirmedIntent } : suggestedDraft;
          const relationshipControl = entity && <EntityRelationship key={JSON.stringify([companyId, entity, remembered, rows.filter(row => row.state !== 'ignored' && Number.isFinite(row.amount)).map(row => row.id).sort()])} companyId={companyId} name={groupName} rows={rows} confirmedIdentity={rows[0]?.entity?.confirmedIdentity} remembered={remembered} activeRelationship={selectedRole} onConfirm={role => {
              setRoles(previous => ({ ...previous, [entity]: role }));
              const scoped = (data: Record<string, string | null>) => {
                const next = { ...data }; rows.forEach(row => delete next[row.id]); return next;
              };
              setChoices(scoped);
              setGuided(scoped);
              setGuidedIntents(previous => { const next = { ...previous }; rows.forEach(row => delete next[row.id]); return next; });
              setGuidanceOptions(previous => {
                const next = { ...previous }; rows.forEach(row => delete next[row.id]); return next;
              });
              setAssigned(previous => {
                const next = { ...previous }; rows.forEach(row => delete next[row.id]); return next;
              });
            }} />;
          const showWorkBar = !collapsed || visibleReviewRows.length > 0;
          const ruleSummary = entity && hasRuleSummary && <>
            {ruleDestinations.size > 0 && <span className="min-w-0 flex-1 text-sm font-semibold" data-testid="rule-destination-summary">
              {[...ruleDestinations].map(([label, count]) => <span className="block truncate" key={label} title={label}>{ruleDestinations.size > 1 ? `${count} × ` : ''}{label}</span>)}
            </span>}
            <button type="button" className="ml-auto flex shrink-0 items-center gap-2 text-right focus-visible:outline focus-visible:outline-2" aria-expanded={!collapsed} data-context-help="rules.entity" data-testid="rule-summary-toggle"
              onClick={() => setSavedRuleGroups(previous => ({ ...previous, [entity]: !collapsed }))}>
              <span data-testid="rule-matched-count" className="flex gap-2 text-sm">
                {activeCount > 0 && <span>{t(activeCount === 1 ? 'bankRules.statementAnalysis.ruleMatchedOne' : 'bankRules.statementAnalysis.ruleMatchedCount', { count: activeCount })}</span>}
                {draftCount > 0 && <span>{t(draftCount === 1 ? 'bankRules.statementAnalysis.ruleDraftMatchedOne' : 'bankRules.statementAnalysis.ruleDraftMatchedCount', { count: draftCount })}</span>}
                {ruleRows.length === 0 && t('bankRules.statementAnalysis.ruleSavedGroup')}
              </span>
              {savedRows.length > 0 && <span>{t('bankRules.statementAnalysis.savedAssignmentDetail', { count: savedRows.length })}</span>}
              <span aria-hidden="true">{collapsed ? '▸' : '▾'}</span>
            </button>
          </>;
          return <section data-context-help="rules.entity" data-help-region key={entity ?? 'ungrouped'} className="rounded border">
            {!showWorkBar && hasRuleSummary && <div className="flex min-w-0 items-center gap-3 rounded-t bg-orange-400 px-4 py-2 text-neutral-950" data-testid="rule-entity-header">
              <span className="min-w-0 max-w-[25%] truncate font-medium" title={groupName}>{groupName}</span>
              <div className="min-w-0 max-w-[30%]">{relationshipControl}</div>
              {ruleSummary}
            </div>}
            <div hidden={!showWorkBar}>
            <div className="grid grid-cols-2 items-center gap-2 rounded-t border-b bg-orange-400 px-4 py-2 text-neutral-950 dark:bg-orange-400 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]" data-testid={hasRuleSummary && showWorkBar ? 'rule-entity-header' : undefined}>
            <h4 className="flex min-w-0 items-center gap-2 font-medium">
              {(!hasRuleSummary || visibleReviewRows.length > 1) && <input
                type="checkbox" data-context-help="rules.selectGroupMovements" className="size-4 shrink-0 accent-primary"
                aria-label={hasRuleSummary ? t('bankRules.statementAnalysis.selectVisibleMovements') : t('bankRules.statementAnalysis.selectGroup', { group: groupName })}
                checked={checkedCount === visibleReviewRows.length && visibleReviewRows.length > 0}
                ref={input => { if (input) input.indeterminate = checkedCount > 0 && checkedCount < visibleReviewRows.length; }}
                onChange={e => setRowsChecked(visibleReviewRows.map(row => row.id), e.target.checked)} />}
              <span className="min-w-0 truncate" title={groupName}>{groupName}{!hasRuleSummary && ` (${rows.length})`}</span>
              {hasRuleSummary && pendingCount > 0 && <strong className="shrink-0 rounded bg-background px-2 py-0.5 text-xs text-foreground" data-context-help="rules.pendingReview" data-testid="rule-pending-count">{t(pendingCount === 1 ? 'bankRules.statementAnalysis.rulePendingOne' : 'bankRules.statementAnalysis.rulePendingCount', { count: pendingCount })}</strong>}
            </h4>
            {showWorkBar && relationshipControl}
            <PreviewAccountHelp key={helpKey} companyId={companyId} rows={checked} role={selectedRole} accounts={accounts} bulk={bulk} isAccountAssigned={id => Object.values(assigned).includes(id)} onAccountChanged={(id, account) => {
              setCreatedAccounts(previous => [...previous.filter(item => item.id !== id), ...(account ? [account] : [])]);
              if (!account) {
                setDeletedAccountIds(previous => [...previous, id]);
                setChoices(previous => Object.fromEntries(Object.entries(previous).map(([key, value]) => [key, value === id ? null : value])));
                setGuided(previous => Object.fromEntries(Object.entries(previous).map(([key, value]) => [key, value === id ? null : value])));
                setGuidanceOptions(previous => Object.fromEntries(Object.entries(previous).map(([key, value]) => [key, value.filter(option => option !== id)])));
              }
              onAccountChanged?.(id, account);
            }} onCreated={(account, intent) => {
              setCreatedAccounts(previous => [...previous.filter(item => item.id !== account.id), account]);
              onAccountChanged?.(account.id, account);
              clearLocalAssignments(checked);
              setGuidedIntents(previous => { const next = { ...previous }; checked.forEach(row => { if (intent) next[row.id] = { accountId: account.id, intent }; else delete next[row.id]; }); return next; });
              setGuided(previous => {
                const next = { ...previous }; checked.forEach(row => { next[row.id] = account.id; }); return next;
              });
            }} onResult={(id, alternatives, chosen, intent) => {
              if (chosen) clearLocalAssignments(checked);
              const accountId = id && accounts.some(account => account.id === id) ? id : null;
              setGuidedIntents(previous => { const next = { ...previous }; checked.forEach(row => { if (accountId && intent) next[row.id] = { accountId, intent }; else delete next[row.id]; }); return next; });
              if (alternatives) setGuidanceOptions(previous => {
                const next = { ...previous };
                checked.forEach(row => { next[row.id] = alternatives; });
                return next;
              });
              setGuided(previous => {
                const next = { ...previous };
                checked.forEach(row => { next[row.id] = accountId; });
                return next;
              });
            }} />
            <Button type="button" size="sm" variant="secondary" disabled={!ready}
              data-context-help="rules.suggestRule" className="col-start-2 lg:col-start-4" onClick={() => {
                if (draft && entity) onSuggestRule(draft, () => {
                  setSavedRuleGroups(previous => ({ ...previous, [entity]: true }));
                  setRowsChecked(examples.map(row => row.id), false);
                  // Re-evaluate the persisted rule, including any edits made in
                  // its dialog, without assigning or applying historical rows.
                  if (job) setJob([...job]);
                });
                else setRulePatternWarning(entity);
              }}>
              {t('bankRules.statementAnalysis.suggestRule')}
            </Button>
            </div>
            {hasRuleSummary && showWorkBar && <div className="flex min-w-0 items-center gap-3 border-b bg-muted/30 px-4 py-2 text-sm">{ruleSummary}</div>}
            {hasRuleSummary && collapsed && pendingCount > 0 && checkedCount === 0 && <p className="px-4 py-2 text-xs text-muted-foreground">{t('bankRules.statementAnalysis.selectPendingHint')}</p>}
            {ready && !draft && rulePatternWarning === entity && <p role="status" className="px-4 py-2 text-sm text-muted-foreground">{t('bankRules.statementAnalysis.ruleSelectSimilar')}</p>}
              <ul className="divide-y">{visibleReviewRows.map(row => <li data-context-help="rules.transaction" key={row.id} data-selection-conflict={conflicts.has(row.id) || undefined} className={`grid grid-cols-[1rem_4rem_minmax(0,1fr)_7.5rem] items-center gap-3 px-4 py-2 text-sm lg:grid-cols-[1rem_4.5rem_minmax(0,1fr)_8.5rem_minmax(15rem,24rem)_10rem] ${conflicts.has(row.id) ? 'relative bg-red-500/10 before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-red-500' : ''}`}>
                <input
                  type="checkbox"
                  data-context-help="rules.selectMovement" className="size-4 accent-primary"
                  aria-label={t('bankRules.statementAnalysis.selectMovement', { date: date(row.date), description: row.description })}
                  checked={selectedRows.has(row.id)}
                  onChange={e => setRowsChecked([row.id], e.target.checked)}
                />
                <span className="whitespace-nowrap">{date(row.date)}</span>
                <span className="min-w-0" title={row.description}>
                  {conflicts.has(row.id) && <span className="block font-semibold text-red-700 dark:text-red-300">{t('bankRules.statementAnalysis.accountMixedRow')}</span>}
                  <span className="block lg:truncate">{row.description}</span>
                  {ruleIds.has(row.id) ? <span className="block text-xs text-muted-foreground">{t(row.draftRule ? 'bankRules.statementAnalysis.ruleInactiveName' : 'bankRules.statementAnalysis.ruleActiveName', { rule: row.draftRule?.name ?? row.rule ?? '' })}</span>
                    : row.state !== 'pending' && <span className="block text-muted-foreground">{t('bankRules.statementAnalysis.' + row.state)}{row.account && <> · {row.account}</>}{row.rule && <> · {row.rule}</>}</span>}
                </span>
                <span className="whitespace-nowrap text-right tabular-nums">{money(row.amount, row.currency)}</span>
                <div data-context-help="rules.formAccount" className="col-start-3 min-w-0 lg:col-start-auto">
                  {ruleIds.has(row.id) && <div className="min-w-0 text-sm" data-testid="rule-row-account">
                    <strong className="block break-words">{ruleAccountLabel(row)}</strong>
                    <span className="text-xs text-muted-foreground">{t('bankRules.statementAnalysis.ruleAccountNotApplied')}</span>
                  </div>}
                  {(!ruleIds.has(row.id) || (row.state === 'pending' && selectedRows.has(row.id))) && <AccountSelector
                    showFullName
                    accounts={optionsFor(row)}
                    value={choices[row.id] ?? assigned[row.id] ?? null}
                    onChange={accountId => {
                      setChoices(previous => ({ ...previous, [row.id]: accountId }));
                      setAssigned(previous => {
                        const next = { ...previous };
                        delete next[row.id];
                        return next;
                      });
                    }}
                    placeholder={guided[row.id] && choices[row.id] === undefined
                      ? t('bankRules.statementAnalysis.accountSuggestedLabel', { account: accounts.find(account => account.id === guided[row.id])?.name ?? '' })
                      : t('bankRules.statementAnalysis.chooseAccount')}
                    disabled={optionsFor(row).length === 0 || row.state !== 'pending'}
                  />}

                </div>
                <Button type="button" size="sm" variant="outline" className="w-full min-w-0"
                  data-context-help="rules.assign" title={t(assigned[row.id] ? 'bankRules.statementAnalysis.assignedPreview' : 'bankRules.statementAnalysis.assign')}
                  disabled={!optionsFor(row).some(account => account.id === effectiveAccountId(row.id)) || !!assigned[row.id] || row.state !== 'pending'}
                  onClick={() => {
                    const accountId = effectiveAccountId(row.id);
                    if (accountId) setAssigned(previous => ({ ...previous, [row.id]: accountId }));
                  }}>
                  <span className="truncate">{t(assigned[row.id] ? 'bankRules.statementAnalysis.assignedPreview' : 'bankRules.statementAnalysis.assign')}</span>
                </Button>
              </li>)}</ul>
            {savedRows.length > 0 && (
              <details className="border-t">
                <summary data-context-help="rules.savedMovements" className="cursor-pointer bg-muted/40 px-4 py-2 text-sm font-medium hover:bg-muted">
                  {t('bankRules.statementAnalysis.savedAssignmentDetail', { count: savedRows.length })}
                </summary>
                {renderSavedRows(savedRows)}
              </details>
            )}
            </div>
          </section>;
        })}
      </div>}
  </section>;
}
