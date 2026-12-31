// A missing field is not a conflicting fact. All comparisons use observed bank
// syntax, never a merchant/person dictionary or a guessed economic meaning.
const normal = (value: string) => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
export type ObservedMovement = { description: string; amount: number };
type Observation = { kind: 'transfer' | 'named'; key: string; value: string; direction: number };
type ReviewedVariants = { kind: Observation['kind']; key: string; values: string[]; direction: number };

export function observeBankMovement(row: ObservedMovement): Observation | null {
  const direction = Math.sign(row.amount);
  if (!Number.isFinite(row.amount) || !direction) return null;
  const raw = row.description.trim();
  // Preserve the channel, direction, full counterparty and actual memo; only the
  // trailing confirmation token is variable. Quoted or unquoted bank memos.
  const transfer = raw.match(/^((?:zelle\s+payment|payment|transfer)\s+(from|to)\s+[^;"#]+?)(?:\s+for\s+(?:"([^"\r\n]+)"|([^;"\r\n]+?)))?\s*;?\s+(?:Conf(?:irmation)?|Ref(?:erence)?)\s*[#:]\s*[a-z0-9-]*\s*$/i)
    ?? raw.match(/^((?:zelle\s+payment|payment|transfer)\s+(from|to)\s+[^;"#]+?)\s+for\s+"([^"\r\n]+)\s*$/i);
  if (transfer && (transfer[2].toLowerCase() === 'from' ? direction > 0 : direction < 0)) {
    // A lazy party expression can otherwise absorb a malformed memo. Fail closed.
    if (/\bfor\b/i.test(transfer[1]) || !/\S/.test(transfer[1])) return null;
    return { kind: 'transfer', key: normal(transfer[1]), value: normal(transfer[3] ?? transfer[4] ?? ''), direction };
  }
  // For a shortened holder name require the same explicit bank ID, merchant
  // and DES field. We do not assume that matching first/last names identify a person.
  const named = raw.match(/^(\S.+?\s+DES:\s*[^:]+?\s+ID:\s*[a-z0-9-]+)\s+INDN:\s*([\p{L}\p{M}][\p{L}\p{M}\s&'.,-]*?)\s+CO(?:\s+ID(?::\s*[a-z0-9-]+(?:\s+[a-z]+)?)?)?$/iu);
  if (named) return { kind: 'named', key: normal(named[1]), value: normal(named[2]), direction };
  return null;
}

/** For reuse of operator-confirmed evidence, do not equate different concepts.
 * Only bank syntax already understood by the parser may omit a reference.
 * Unrecognised descriptions must match in full, not merely by counterparty.
 */
export function bankMovementEvidenceSignature(row: ObservedMovement): string {
  const known=observeBankMovement(row);
  return JSON.stringify(known
    ? ['observed',known.kind,known.key,known.value,known.direction]
    : ['literal',normal(row.description),Math.sign(row.amount)]);
}

function omittedMiddleName(short: string, full: string) {
  if (short === full) return true;
  const a = short.split(' '), b = full.split(' ');
  if (a.length < 2 || a.length >= b.length || a[0] !== b[0] || a.at(-1) !== b.at(-1)) return false;
  let index = 0;
  for (const token of b) if (token === a[index]) index++;
  return index === a.length;
}
function validValues(kind: Observation['kind'], values: string[]) {
  if (values.length < 2 || values.length > 12 || new Set(values).size !== values.length) return false;
  // Different free-text memos do not prove a shared or different accounting
  // purpose. They are reviewable together, but must not produce a suggestion
  // until the operator confirms their common purpose.
  if (kind === 'transfer') return values.some(Boolean);
  const longest = [...values].sort((a,b) => b.split(' ').length - a.split(' ').length);
  return longest.every(name => omittedMiddleName(name, longest[0]));
}
export function inspectBankMovementVariants(rows: ObservedMovement[]) {
  if (rows.length < 2) return null;
  const parsed = rows.map(observeBankMovement);
  const first = parsed[0];
  if (!first || !parsed.every(item => item && item.kind === first.kind && item.key === first.key && item.direction === first.direction)) return null;
  const values = [...new Set(parsed.map(item => item!.value))].sort();
  if (!validValues(first.kind, values)) return null;
  const condition: ReviewedVariants = {kind:first.kind,key:first.key,values,direction:first.direction};
  const value = JSON.stringify(condition);
  if (!parseReviewedVariants(value)) return null;
  return { value, needsConfirmation: first.kind === 'transfer', memo: first.kind === 'transfer' ? values.find(Boolean)! : '', memos: first.kind === 'transfer' ? values.filter(Boolean) : [], hasMissingMemo: first.kind === 'transfer' && values.includes(''), associatedName: first.kind === 'named' ? [...values].sort((a,b)=>b.length-a.length)[0] : '', representativeIndex: first.kind === 'transfer' ? parsed.findIndex(item => Boolean(item?.value)) : parsed.findIndex(item => item?.value === [...values].sort((a,b)=>b.length-a.length)[0]) };
}
// A finite set of reviewed, exact observed signatures. No user regex or wildcard.
export function parseReviewedVariants(value: unknown): ReviewedVariants | null {
  if (typeof value !== 'string' || value.length > 1800) return null;
  try {
    const raw = JSON.parse(value) as Partial<ReviewedVariants>;
    if (!raw || !['transfer','named'].includes(raw.kind ?? '') || typeof raw.key !== 'string' || !raw.key || raw.key.length > 400 || /[*\r\n]/.test(raw.key) || ![1,-1].includes(raw.direction ?? 0) || !Array.isArray(raw.values) || raw.values.some(v => typeof v !== 'string' || v.length > 200 || /[*\r\n]/.test(v))) return null;
    const kind=raw.kind!, key=normal(raw.key), values=raw.values.map(normal);
    if (!validValues(kind,values)) return null;
    if (kind==='transfer' && !/^(?:zelle payment|payment|transfer) (?:from|to) .+$/i.test(key)) return null;
    if (kind==='named' && !/^.+ des: ?.+ id: ?[a-z0-9-]+$/i.test(key)) return null;
    return {kind,key,values,direction:raw.direction!};
  } catch { return null; }
}
export function matchesReviewedVariants(description: string, value: unknown, amount: number) {
  const expected = parseReviewedVariants(value), observed = observeBankMovement({description,amount});
  return Boolean(expected && observed && expected.kind === observed.kind && expected.key === observed.key && expected.direction === observed.direction && expected.values.includes(observed.value));
}
