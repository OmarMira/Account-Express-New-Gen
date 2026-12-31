import type { GuidanceAccount } from './entity-account-guidance';

// Existing accounting-evidence predicates, shared by rule creation and read-only audit.
export function isExplicitOwnerWithdrawal(answer: string) {
  const s = answer.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return !/\b(no|not|never|ni|quizas|maybe|reintegro|reembolso|reimbursement|refund)\b|[?¿]/.test(s) &&
    /\b(?:retiros?|extraccion(?:es)?|distribucion(?:es)?)\s+(?:de(?:l|\s+la)?\s+)(?:soci[oa]s?|duen[oa]s?|propietari[oa]s?)\b|\b(?:owner|partner|shareholder|member)(?:'s)?\s+(?:draws?|withdrawals?|distributions?)\b/.test(s);
}

export function normalizePreviewQuestion(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export const personalCardExpensesQuestion = (locale: string) => locale === 'es'
  ? '¿Se pagaron consumos personales o se reintegraron gastos de la empresa hechos con esa tarjeta?'
  : 'Did this pay personal charges, or reimburse business expenses charged to that card?';

export function isCardOwnershipChoiceQuestion(question: string) {
  const text = normalizePreviewQuestion(question);
  return /^(?:la tarjeta asociada a .+ es personal o de la empresa|is the card associated with .+ personal or a company card)(?: |$)/.test(text);
}

export function identifiesPersonalCard(answer: string, previousQuestion: string) {
  const text = normalizePreviewQuestion(answer);
  if (/\b(?:no|not|never|ni|quizas|maybe|nunca)\b/.test(text) || /[?¿]/.test(answer)) return false;
  return /\b(?:tarjeta (?:de credito )?(?:(?:es|era) )?personal|personal (?:credit )?card|card (?:is |was )?personal)\b/.test(text)
    || (/^(?:es |era )?(?:(?:una|la) )?personal$/.test(text) && /\b(?:tarjeta|card)\b/.test(normalizePreviewQuestion(previousQuestion)))
    || (isCardOwnershipChoiceQuestion(previousQuestion) && /^(?:es |era )?(?:de (?:una |la )?)?persona(?: fisica)?$/.test(text));
}

export function isPersonalCardExpensesQuestion(question: string) {
  return ['es', 'en'].some(locale => normalizePreviewQuestion(personalCardExpensesQuestion(locale)) === normalizePreviewQuestion(question));
}

export function confirmsBusinessCardExpenses(answer: string, question: string) {
  const text = normalizePreviewQuestion(answer);
  return isPersonalCardExpensesQuestion(question) &&
    !/\b(?:no|not|ni|personales?|personal|mixtos?|mixed|quizas|maybe|ambos|both)\b/.test(text) &&
    /^(?:(?:son|eran|fueron|were|solo|only) )?(?:(?:reintegro|reembolso|reimbursement)(?: de| of)? )?(?:gastos? (?:de (?:la )?empresa|empresariales?)|consumos? (?:de (?:la )?empresa|empresariales?)|business (?:expenses|charges))(?: (?:hechos|pagados|realizados) con esa tarjeta| con esa tarjeta| charged to that card| solamente| only)?$/.test(text);
}

export function confirmsPersonalCardExpenses(answer: string, previousQuestion: string) {
  const before = normalizePreviewQuestion(previousQuestion);
  const text = normalizePreviewQuestion(answer);
  return [personalCardExpensesQuestion('es'), personalCardExpensesQuestion('en')].some(q => normalizePreviewQuestion(q) === before)
    && /^(?:(?:son|eran|fueron|were|only|solo) )?(?:personales?|consumos? personales?|gastos? personales?|personal (?:charges|expenses))(?: solamente| unicamente| only)?$/.test(text);
}

export function ownerWithdrawalAccounts(accounts: GuidanceAccount[]) {
  return accounts.filter(account => account.accountType === 'equity' &&
    (/withdrawal|draw|distribu|retiro|extracci/i.test(account.name)));
}

export function generalWithdrawalRoots(chart: GuidanceAccount[]) {
  return ownerWithdrawalAccounts(chart).filter(account => account.normalBalance === 'debit' &&
    account.name.split('/').some(label => /^(?:retiros? de (?:los )?(?:soci[oa]s?|duen[oa]s?|propietari[oa]s?)|owner s draws?|owner draws?|partner withdrawals?|owner withdrawals?|owner distributions?|member distributions?)$/.test(normalizePreviewQuestion(label))) &&
    !ownerWithdrawalAccounts(chart).some(parent => parent.id === account.parentId));
}

export function withdrawalBranchRoot(account: GuidanceAccount, chart: GuidanceAccount[]) {
  const roots = generalWithdrawalRoots(chart);
  const visited = new Set<string>();
  let current: GuidanceAccount | undefined = account;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (roots.some(root => root.id === current!.id)) return current;
    current = chart.find(parent => parent.id === current!.parentId);
  }
  return undefined;
}

export const ownersCapitalQuestion = (locale: string) => locale === 'es'
  ? '¿Fue un retiro definitivo de los socios o un adelanto que deberán devolver a tu empresa?'
  : 'Was this a permanent owner withdrawal or an advance the owners must repay to your company?';

export function isOwnersCapitalQuestion(question: string) {
  return ['es','en'].some(locale => normalizePreviewQuestion(question) === normalizePreviewQuestion(ownersCapitalQuestion(locale)));
}

export function ownersCapitalDisposition(answer: string): 'withdrawal' | 'advance' | null {
  const text = normalizePreviewQuestion(answer);
  if (!text || /\b(?:no|not|never|ni|quizas|maybe|nunca|dudo|unsure)\b/.test(text) || /[?¿]/.test(answer)) return null;
  const withdrawal = isExplicitOwnerWithdrawal(answer) || /\b(?:retiro definitivo|distribucion definitiva|extraccion definitiva|permanent withdrawal|permanent owner withdrawal)\b/.test(text);
  const advance = /\b(?:adelanto|anticipo|prestamo|advance|loan)\b/.test(text) ||
    /\b(?:deben devolver|deberan devolver|lo devuelven|devolvera|must repay|will repay)\b/.test(text);
  return withdrawal === advance ? null : withdrawal ? 'withdrawal' : 'advance';
}

export function ownersPaymentPerspective(answer: string, question: string): 'owners' | 'company' | null {
  const a = normalizePreviewQuestion(answer);
  const q = normalizePreviewQuestion(question);
  if (!a || /\b(?:no|not|never|quizas|maybe|unsure)\b/.test(a)) return null;
  // A short answer is evidence only in the context of the question it answers.
  const owners = /\b(?:soci[oa]s?|duen[oa]s?|propietari[oa]s?|owners?|partners?|members?)\b/;
  const asksPerspective = /\b(?:cuenta de|on behalf of)\b/.test(q) && owners.test(q) &&
    /\b(?:empresa|company|propio|own|prestamo|loan)\b/.test(q);
  if (/\b(?:por cuenta de|on behalf of)\b/.test(a) && owners.test(a)) return 'owners';
  if (asksPerspective && owners.test(a) && /^(?:(?:por )?cuenta de (?:los |las |el |la )?|(?:de )?(?:los |las |el |la )?|(?:on behalf of )?(?:the )?)(?:soci[oa]s?|duen[oa]s?|propietari[oa]s?|owners?|partners?|members?)$/.test(a)) return 'owners';
  if (asksPerspective && /^(?:aporte propio|obligacion propia|mi empresa|la empresa|company s own|own obligation|my company)$/.test(a)) return 'company';
  return null;
}

export const paymentRecoveryQuestion = (locale: 'es' | 'en') => locale === 'es'
  ? '¿Quién debe devolverle este dinero a tu empresa: la entidad que recibió el pago, los socios, o nadie porque fue un retiro definitivo?'
  : 'Who must repay your company: the entity that received the payment, the owners, or nobody because it was a permanent withdrawal?';

export function isPaymentRecoveryQuestion(question: string) {
  return (['es', 'en'] as const).some(locale => normalizePreviewQuestion(question) === normalizePreviewQuestion(paymentRecoveryQuestion(locale)));
}

export function ownersPaymentDisposition(answer: string, question: string): 'withdrawal' | 'advance' | 'entityAdvance' | null {
  // A question cannot prove its own assumption: require an explicit choice.
  if (isOwnersCapitalQuestion(question)) return ownersCapitalDisposition(answer);
  if (!isPaymentRecoveryQuestion(question)) return null;
  const a = normalizePreviewQuestion(answer);
  if (/^(?:nadie|retiro definitivo|nobody|permanent withdrawal)$/.test(a)) return 'withdrawal';
  if (/^(?:los socios|socios|the owners|owners|los duenos|the partners)$/.test(a)) return 'advance';
  if (/^(?:la entidad|la entidad receptora|la entidad que recibio el pago|la otra empresa|la empresa receptora|the entity|the receiving entity|the other company)$/.test(a)) return 'entityAdvance';
  return null;
}
