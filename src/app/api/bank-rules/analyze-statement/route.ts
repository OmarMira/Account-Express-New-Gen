import { loadCompanyEntityDetectionConfig } from '@/lib/services/entity-detector';
import { readBankRelationships } from '@/lib/services/assistant-conversation-memory';
import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { db } from '@/lib/db';
import { loadConfig, extractStatementParticipants, statementParticipantKey } from '@/lib/services/entity-detector';
import { clusterWithConfirmedIdentities } from '@/lib/services/confirmed-identity-grouping';
import { projectConfirmedRelationship } from '@/lib/services/confirmed-relationship';
import { toCents } from '@/lib/money';
import { evaluateBankRuleDecision, validateBankRuleDefinition } from '@/lib/services/bank-rule-decision';
import { loadEntityFirstContext } from '@/lib/services/rule-matching-engine';
import { requiresMovementBreakdown } from '@/lib/services/movement-breakdown-policy';
import { publicBusinessLabel } from '@/lib/services/public-business-domain';

const dateOnly = (date: Date) => date.toISOString().slice(0, 10);

// Read-only preview. It is deliberately not an apply or rule-creation endpoint.
export const GET = apiHandler(async (request: NextRequest) => {
  const { companyId } = requireCompanyContext();
  await requireModuleEntitlement('banking');
  const statementIds = [...new Set(request.nextUrl.searchParams.getAll('statementId'))];
  const all = request.nextUrl.searchParams.get('all') === '1';
  const summaryOnly = request.nextUrl.searchParams.get('summary') === '1';
  if (all && statementIds.length > 0) return NextResponse.json({ error: 'Select one scope' }, { status: 400 });
  if (!all && statementIds.length === 0) {
    const statements = await db.bankStatement.findMany({
      where: { companyId, bankAccount: { companyId } },
      select: { id: true, startDate: true, endDate: true, bankAccount: { select: { accountName: true } } },
      orderBy: [{ endDate: 'desc' }, { id: 'asc' }],
    });
    return NextResponse.json({ statements: statements.map(s => ({
      id: s.id, startDate: dateOnly(s.startDate), endDate: dateOnly(s.endDate), accountName: s.bankAccount.accountName,
    })) });
  }

  const statementScope = { companyId, bankAccount: { companyId }, ...(statementIds.length > 0 ? { id: { in: statementIds } } : {}) };
  const selectedStatements = await db.bankStatement.findMany({
    where: statementScope,
    orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
    select: {
      id: true, bankAccountId: true, startDate: true, endDate: true, openingBalance: true, closingBalance: true,
      bankAccount: { select: { accountName: true, bankName: true, currency: true } },
    },
  });
  if (!all && selectedStatements.length !== statementIds.length) {
    return NextResponse.json({ error: 'Statement not found' }, { status: 404 });
  }

  // Balances are points in time. Use the first opening and last closing
  // for each bank account, not a sum across statements or across accounts.
  type StatementBalance = (typeof selectedStatements)[number];
  const bounds = new Map<string, { first: StatementBalance; last: StatementBalance }>();
  for (const statement of selectedStatements) {
    const range = bounds.get(statement.bankAccountId);
    if (!range) bounds.set(statement.bankAccountId, { first: statement, last: statement });
    else if (statement.endDate >= range.last.endDate) range.last = statement;
  }
  const balances = [...bounds.entries()].map(([bankAccountId, { first, last }]) => ({
    bankAccountId,
    accountName: first.bankAccount.accountName,
    currency: first.bankAccount.currency,
    openingDate: dateOnly(first.startDate),
    closingDate: dateOnly(last.endDate),
    openingBalance: Number(first.openingBalance),
    closingBalance: Number(last.closingBalance),
  }));

  const [transactions, rules, accounts, identities] = await Promise.all([
    db.bankTransaction.findMany({
      where: { statement: { ...statementScope, id: { in: selectedStatements.map(s => s.id) } } },
      orderBy: [{ date: 'asc' }, { id: 'asc' }],
      select: { id: true, description: true, date: true, amount: true, glAccountId: true, isIgnored: true, isReconciled: true, journalEntryId: true, status: true, statement: { select: { bankAccountId: true, bankAccount: { select: { accountName: true, currency: true } } } } },
    }),
    db.bankRule.findMany({
      where: { companyId },
      select: { id: true, name: true, conditions: true, conditionType: true, conditionValue: true, transactionDirection: true, priority: true, glAccountId: true, debitGlAccountId: true, creditGlAccountId: true, isActive: true },
    }),
    db.glAccount.findMany({ where: { companyId }, select: { id: true, code: true, name: true, isActive: true } }),
    db.companyKnowledge.findMany({
      where: { companyId, status: 'active' },
      select: { id: true, canonicalName: true, aliases: true, source: true, mergedIntoId: true, relationship: true, metadata: true },
    }).catch(() => []),
  ]);
  const entityPolicy = await loadEntityFirstContext(companyId);
  const validRules = rules.filter(rule => {
    try { return validateBankRuleDefinition(rule).length > 0; } catch { return false; }
  });
  // Drafts are evaluated separately only for informational display.
  const readable = rules.filter(rule => rule.isActive);
  const drafts = validRules.filter(rule => !rule.isActive);
  const draftPreview = drafts.map(rule => ({ ...rule, isActive: true }));
  const byDraft = new Map(drafts.map(rule => [rule.id, rule]));
  const byAccount = new Map(accounts.map(account => [account.id, account]));
  const byRule = new Map(readable.map(rule => [rule.id, rule]));
  const identitiesById = new Map(identities.map(identity => [identity.id, identity]));
  const entityByTransaction = new Map<string, { id: string; name: string; confirmedRole: string | null; rememberedRelationship: string | null; confirmedIdentity?: string; evidence?: ReturnType<typeof participantFacts> } | null>();
  const candidates = clusterWithConfirmedIdentities(transactions.map(tx => ({
    id: tx.id,
    bankAccountId: tx.statement.bankAccountId,
    description: tx.description,
    amount: Number(tx.amount),
    amountCents: toCents(tx.amount),
    date: tx.date.toISOString(),
  })), await loadCompanyEntityDetectionConfig(companyId), identities, { includeMatchedTransactionIds: true });
  const participantRows = new Map(summaryOnly ? [] : transactions.map(tx => [tx.id, extractStatementParticipants(tx.description)] as const));
  const participantNames = [...participantRows.values()].flatMap(items => items.map(item => item.name));
  const remembered = summaryOnly ? new Map<string, string>() : await readBankRelationships(companyId, [...new Set([...candidates.flatMap(candidate => [candidate.canonicalName, publicBusinessLabel(candidate.canonicalName)]), ...participantNames])]);
  const contexts = summaryOnly ? [] : await db.entityContext.findMany({ where: { companyId, source: { in: ['user', 'manual', 'user_confirmed', 'correction'] } }, select: { pattern: true, role: true, glAccountId: true } });
  const participantFacts = (name: string, referenceOnly = false) => {
    const key = statementParticipantKey(name);
    const searchName = referenceOnly ? publicBusinessLabel(name) : name;
    const searchKey = statementParticipantKey(searchName);
    const matches = (value: string) => {
      const candidate = statementParticipantKey(value);
      return candidate === key || (searchKey.length >= 3 && candidate === searchKey);
    };
    const localContexts = contexts.filter(ctx => matches(ctx.pattern));
    const matchingIdentities = identities.filter(identity => !identity.mergedIntoId && ['user', 'company_knowledge'].includes(identity.source) &&
      [identity.canonicalName, ...identity.aliases].some(matches));
    const roles = [...new Set([...localContexts.map(ctx => ctx.role), ...matchingIdentities.flatMap(identity => {
      const fact = projectConfirmedRelationship(identity);
      return fact?.validity === 'current' && fact.role ? [fact.role] : [];
    })])];
    const related = (referenceOnly ? validRules : readable).filter(rule => matches(rule.conditionValue) || extractStatementParticipants(rule.conditionValue).some(p => matches(p.name)));
    const chartReferences = referenceOnly ? accounts.filter(account => account.isActive &&
      (matches(account.name) || matches(account.name.split(/\s*(?:·|—|:)\s*|\s+-\s+/).at(-1) ?? ''))) : [];
    const accountIds = [...new Set([...chartReferences.map(account => account.id), ...localContexts.map(ctx => ctx.glAccountId), ...related.flatMap(rule => [rule.glAccountId, rule.debitGlAccountId, rule.creditGlAccountId])])];
    return { relationship: remembered.get(name.toLowerCase()) ?? (referenceOnly ? remembered.get(searchName.toLowerCase()) : null) ?? null, roles, ruleCount: related.length,
      accounts: accountIds.flatMap(id => { const account = id ? byAccount.get(id) : undefined; return account?.isActive ? [{ code: account.code, name: account.name }] : []; }) };
  };
  const factsByName = new Map([...new Set(participantNames)].map(name => [name, participantFacts(name)]));
  for (const candidate of candidates) {
    const ids = candidate.identityStatus === 'KNOWN'
      ? candidate.movementGroups?.flatMap(group => group.members.map(member => member.transactionId))
      : candidate.matchedTransactionIds;
    const identity = candidate.resolvedEntityId ? identitiesById.get(candidate.resolvedEntityId) : undefined;
    const fact = identity ? projectConfirmedRelationship(identity) : null;
    const confirmedRole = fact?.validity === 'current' ? fact.role : null;
    const evidence = summaryOnly ? undefined : participantFacts(candidate.canonicalName, true);
    for (const id of new Set(ids ?? [])) {
      if (!id) continue;
      entityByTransaction.set(id, entityByTransaction.has(id) ? null : { id: candidate.id, name: candidate.canonicalName, confirmedRole, ...(candidate.identityStatus === 'KNOWN' && identity ? { confirmedIdentity: identity.canonicalName } : {}), rememberedRelationship: remembered.get(candidate.canonicalName.toLowerCase()) ?? null, ...(evidence && { evidence }) });
    }
  }
  const results = transactions.map(tx => {
    const amount = Number(tx.amount);
    const row = { id: tx.id, date: dateOnly(tx.date), description: tx.description, amount, currency: tx.statement.bankAccount.currency, bankAccount: tx.statement.bankAccount.accountName, bankAccountId: tx.statement.bankAccountId, entity: entityByTransaction.get(tx.id) ?? null, ...(!summaryOnly && { participants: (participantRows.get(tx.id) ?? []).map(participant => ({ ...participant, ...factsByName.get(participant.name)! })) }) };
    if (tx.isIgnored) return { ...row, state: 'ignored' as const };
    const knownAccount = tx.glAccountId ? byAccount.get(tx.glAccountId) : undefined;
    if (knownAccount) return { ...row, state: 'categorized' as const, account: knownAccount.name, accountCode: knownAccount.code };
    if (amount === 0 || tx.isReconciled || tx.journalEntryId || !['unreviewed', 'posted'].includes(tx.status) || requiresMovementBreakdown(tx.description)) {
      return { ...row, state: 'pending' as const };
    }
    const match = evaluateBankRuleDecision({ ...row, date: tx.date, bankAccountId: tx.statement.bankAccountId, companyId }, readable, entityPolicy);
    if (match.reason==='RULE_DEFINITION_REVIEW') return { ...row, state: 'conflict' as const, definitionReviewRuleIds:match.definitionReviewRuleIds };
    if (match.ambiguous || match.candidates.length > 1) return { ...row, state: 'conflict' as const };
    const rule = match.winner ? byRule.get(match.winner.ruleId) : undefined;
    const destination = rule && (amount < 0 ? rule.debitGlAccountId : rule.creditGlAccountId) || rule?.glAccountId;
    const account = destination ? byAccount.get(destination) : undefined;
    if (account?.isActive) return { ...row, state: 'suggested' as const, account: account.name, accountCode: account.code, rule: rule?.name };
    const draftMatch = evaluateBankRuleDecision({ ...row, date: tx.date, bankAccountId: tx.statement.bankAccountId, companyId }, draftPreview, entityPolicy);
    if (!draftMatch.ambiguous && draftMatch.candidates.length === 1 && draftMatch.winner) {
      const draft = byDraft.get(draftMatch.winner.ruleId);
      const draftDestination = draft && (amount < 0 ? draft.debitGlAccountId : draft.creditGlAccountId) || draft?.glAccountId;
      const draftAccount = draftDestination ? byAccount.get(draftDestination) : undefined;
      if (draft && draftAccount?.isActive) return { ...row, state: 'pending' as const, draftRule: { id: draft.id, name: draft.name, account: draftAccount.name, accountCode: draftAccount.code } };
    }
    return { ...row, state: 'pending' as const };
  });
  // Identical summary for the diagram and the detailed analysis. An entity
  // with unresolved rows stays pending, even if it already has some coverage.
  const groups = new Map<string | null, boolean>();
  for (const row of results) {
    if (row.state === 'ignored') continue;
    const key = row.entity?.id ?? null;
    const unresolved = row.state === 'conflict'
      || (row.state === 'pending' && !('draftRule' in row && row.draftRule));
    groups.set(key, (groups.get(key) ?? false) || unresolved);
  }
  const summary = {
    rulesCreated: rules.length,
    pendingGroups: [...groups.values()].filter(Boolean).length,
    totalGroups: groups.size,
  };
  if (summaryOnly) {
    return NextResponse.json(summary, { headers: { 'Cache-Control': 'no-store' } });
  }
  const bankNames = [...new Set(selectedStatements.map(s => s.bankAccount.bankName?.trim() || s.bankAccount.accountName))];
  return NextResponse.json({ results, balances, statementCount: selectedStatements.length, bankNames, summary }, { headers: { 'Cache-Control': 'no-store' } });
});
