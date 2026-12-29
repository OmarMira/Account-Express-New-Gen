// Shared by bank-preview grouping and the persisted rule engines. No external lookups.
const normalizeMemoText = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

// A period is not a new rental concept. Only reconcile a bare beneficiary
// memo with an explicit rental memo when the remembered relationship names
// that exact beneficiary. Preserve the payment channel, payer and direction.
const rentalMonth = '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|january|february|march|april|may|june|july|august|september|october|november|december)';
export function readRecurringRentMemo(description: string, relationship: string) {
  const raw = description.trim().match(/^(zelle payment (?:from|to) .+?)\s+for\s+"([^"]+)"\s*;?\s*Conf\s*#\s*[a-z0-9-]+\s*$/i);
  if (!raw) return null;
  const known = normalizeMemoText(relationship).match(/^(?:(?:esta persona )?(?:paga|abona|cubre) (?:la |el )?(?:renta|alquiler) de |(?:pays|covers) (?:the )?(?:rent|rental) (?:for|of) )(.+)$/i);
  const beneficiary = known?.[1].replace(/\.$/, '').trim();
  if (!beneficiary) return null;
  const memo = normalizeMemoText(raw[2]);
  const explicit = /\b(?:renta|alquiler|rent|rental)\b/i.test(memo);
  // Keep any remaining concept words (e.g. deposit, repair, reimbursement),
  // so a different purpose or beneficiary cannot be folded into the rent.
  const period = new RegExp('(?:\\s+(?:mes de |month of )?' + rentalMonth + '(?:\\s+20\\d{2})?)$', 'i');
  const withoutPeriod = memo.replace(period, '').trim();
  if (!explicit) {
    if (memo !== beneficiary && withoutPeriod !== beneficiary) return null;
    return { payer: normalizeMemoText(raw[1]), beneficiary, explicit: false };
  }
  if ((withoutPeriod.match(/\b(?:renta|alquiler|rent|rental)\b/gi) ?? []).length !== 1) return null;
  const stripRent = (value: string) => value.replace(/^(?:renta|alquiler|rent|rental)\s+(?:de |for )?/i, '')
    .replace(/\s+(?:renta|alquiler|rent|rental)$/i, '').trim();
  // Match the complete known name first, even if a surname is also a month.
  // No remembered beneficiary means no relaxation of the literal comparison.
  if (stripRent(memo) !== beneficiary && stripRent(withoutPeriod) !== beneficiary && stripRent(memo).replace(period, '').trim() !== beneficiary) return null;
  return { payer: normalizeMemoText(raw[1]), beneficiary, explicit: true };
}


// The stored value is data, not a user-supplied regular expression. Exact payer and beneficiary are mandatory.
export function parseRecurringRentCondition(value: unknown) {
  if (typeof value !== 'string' || value.length > 400 || /[\r\n]/.test(value)) return null;
  const parts = value.split('|').map(normalizeMemoText);
  if (parts.length !== 2 || !/^zelle payment (?:from|to) [\p{L}\p{N}][\p{L}\p{M}\p{N} .,&'()-]*$/u.test(parts[0]) || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,&'()-]*$/u.test(parts[1])) return null;
  return { payer: parts[0], beneficiary: parts[1] };
}
export function matchesRecurringRentCondition(description: string, value: unknown, amount: number): boolean {
  const condition = parseRecurringRentCondition(value);
  if (!condition || !Number.isFinite(amount) || (condition.payer.startsWith('zelle payment from ') ? amount <= 0 : amount >= 0)) return false;
  const observed = readRecurringRentMemo(description, 'pays rent for ' + condition.beneficiary);
  return Boolean(observed && observed.payer === condition.payer && observed.beneficiary === condition.beneficiary);
}
