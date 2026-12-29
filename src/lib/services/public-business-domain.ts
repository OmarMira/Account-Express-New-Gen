// Syntactic check only: never derive a domain from a name or a bank memo.
export function publicBusinessDomain(value: string): string {
  const host = value.trim().toLowerCase().replace(/^www\./, '');
  if (host.length > 80 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) return '';
  if (/\.(?:localhost|local|localdomain|internal|test|example|invalid|onion|lan|corp|home|arpa)$/.test(host)) return '';
  return host;
}

// A bank reference may follow a name. This is a search hint, never an
// identity merge or a rule-matching transformation.
export function publicBusinessLabel(value: string): string {
  return value.split('/')[0].replace(/\s+\d+$/, '').trim();
}

// Require a descriptive activity, not a name mention or a marketing slogan.
// This is a conservative text check; the user still confirms the relationship.
export function describesBusinessActivity(value: string): boolean {
  const text = value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
  if (!text) return false;
  const action = /\b(?:provides?|offers?|operates?|manufactures?|sells?|issues?|develops?|distributes?|speciali[sz]es in|rents?|leases?|supplies?|finances?|ofrece|provee|opera|fabrica|vende|emite|desarrolla|distribuye|se especializa en|alquila|arrienda|suministra|financia)\s+[\p{L}\p{N}]/u;
  const classification = /\b(?:is (?:an? |the )?|es (?:un[ao]? |la |el )?|^(?:a |an |un[ao]? )?)(?:[\p{L}-]+\s+){0,7}(?:bank|lender|credit union|financial institution|financing company|insurance company|retailer|wholesaler|manufacturer|marketplace|transport(?:ation)? platform|car sharing platform|rental company|banco|prestamista|institucion financiera|financiera|aseguradora|fabricante|minorista|mayorista|plataforma|empresa(?:\s+[\p{L}-]+){0,3}\s+de\s+[\p{L}]+|compania(?:\s+[\p{L}-]+){0,3}\s+de\s+[\p{L}]+)\b/u;
  const specificDescription = /\b(?:is (?:an? |the )?|es (?:un[ao]? |la |el )?)(?:[\p{L}-]+\s+){1,7}(?:company|corporation|provider|business|brand|empresa|compania|proveedor)\b/u;
  const activityPhrase = /^(?:[\p{L}-]+\s+){0,3}(?:financing|financiacion|financiamiento|[\p{L}-]+\s+rental|alquiler de\s+[\p{L}]+|[\p{L}-]+\s+services|servicios de\s+[\p{L}]+)\b/u;
  return action.test(text) || classification.test(text) || specificDescription.test(text) || activityPhrase.test(text);
}
// Keep complete sentences rather than cutting a public excerpt mid-thought.
// The source link remains available for the complete article.
export function publicBusinessExcerpt(value: string, limit = 480): string {
  const text = value.replace(/<[^>]*>/g, '').replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim();
  const sentences = text.match(/.*?[.!?](?=\s|$)/g)?.map(sentence => sentence.trim()).filter(Boolean) ?? [];
  const complete = sentences.join(' ');
  // Do not treat a company suffix such as "Inc." as an activity by itself.
  if (!describesBusinessActivity(complete)) return text.length <= limit ? text : '';
  const kept: string[] = [];
  for (const sentence of sentences) {
    if ([...kept, sentence].join(' ').length > limit) break;
    kept.push(sentence);
  }
  const result = kept.join(' ');
  return describesBusinessActivity(result) ? result : '';
}

// Extract an activity from the wording already supplied by the public source.
// No entity dictionaries, external model, or inferred accounting relationship.
export function conciseBusinessActivity(value: string): string {
  const excerpt = publicBusinessExcerpt(value);
  if (!excerpt) return '';
  const withoutLocation = excerpt.replace(/\s+(?:con sede en|con sede|ubicad[oa]s? en|fundad[oa]s? en|headquartered in|based in|located in|founded in)\b.*$/iu, '').trim();
  const first = withoutLocation.split(/(?<=[.!?])\s+/).find(sentence => describesBusinessActivity(sentence)) ?? withoutLocation;
  const spanish = first.match(/\b(?:es|son)\s+(?:un[ao]?|la|el|una)\s+(?:empresa|compa[nñ][ií]a|sociedad|plataforma)(?:\s+[\p{L}-]+){0,4}?\s+(?:de|dedicada a|especializada en)\s+(.+)/iu);
  const english = first.match(/\b(?:is|are)\s+(?:an?|the)\s+(.+?)\s+(?:company|corporation|business|platform|marketplace|provider)\b/iu);
  const predicate = first.match(/\b(?:es|son|is|are)\s+(?:un[ao]?|la|el|an?|the)\s+(.+)/iu);
  const activity = first.match(/\b(?:ofrece|provee|opera|fabrica|vende|emite|desarrolla|distribuye|se especializa en|alquila|arrienda|suministra|financia|provides?|offers?|operates?|manufactures?|sells?|issues?|develops?|distributes?|speciali[sz]es in|rents?|leases?|supplies?|finances?)\s+.+$/iu);
  const selected = (spanish?.[1] ?? english?.[1] ?? predicate?.[1] ?? activity?.[0] ?? first)
    .replace(/\s*[,;]\s*(?:con sede|ubicad[oa]|fundad[oa]|headquartered|based|located|founded).*$/iu, '')
    .replace(/[.!?]+$/, '').trim();
  if (!selected || selected.length > 400) return '';
  return selected.charAt(0).toUpperCase() + selected.slice(1);
}
// Used for public identity proposals only, not for bank-rule matching.
// Ignore articles and legal-form suffixes, preserving the original name in UI.
const publicWords = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
export function publicBusinessNameKey(value: string): string {
  const words = publicWords(value.replace(/\s*\([^)]*\)\s*$/, ''));
  if (words.length > 1 && words[0] === 'the') words.shift();
  while (words.length > 1 && /^(?:inc|incorporated|corp|corporation|company|llc|ltd|limited|plc|gmbh)$/.test(words.at(-1)!)) words.pop();
  return words.join(' ');
}

// Expand only observed structural abbreviations against names actually found
// in public sources; require at least one intact distinctive word.
export function publicBusinessNameMatch(observedName: string, sourceName: string): 'exact' | 'variant' | 'abbreviation' | null {
  const observed = publicBusinessNameKey(observedName);
  const full = publicBusinessNameKey(sourceName);
  if (!observed || !full) return null;
  if (observed === full) return publicWords(observedName).join(' ') === publicWords(sourceName).join(' ') ? 'exact' : 'variant';
  const parts = full.split(' ');
  if (parts.length < 2 || observed.split(' ').length < 2 || parts.length > 8) return null;
  const joined = observed.replaceAll(' ', '');
  let states = new Set([0]);
  for (const word of parts) {
    const next = new Set<number>();
    for (const state of states) {
      const index = state >> 1;
      const initials = joined.slice(index, index + 2);
      if (initials.length === 2 && word[0] === initials[0] && word.indexOf(initials[1], 1) >= 1) next.add(((index + 2) << 1) | (state & 1));
      for (let length = 2; length <= word.length && joined.startsWith(word.slice(0, length), index); length++) {
        next.add(((index + length) << 1) | ((state & 1) || Number(length === word.length && length >= 4)));
      }
    }
    states = next;
  }
  return states.has((joined.length << 1) | 1) ? 'abbreviation' : null;
}
/** A public domain explicitly observed in a merchant's ACH DES field.
 * Never inspect INDN, ID, transfer memos or arbitrary free text for URLs.
 * Require the same domain in every selected row; never invent a host.
 */
export function observedPublicBusinessDomain(name: string, rows: readonly { description: string }[]): string {
  const direct = publicBusinessDomain(name);
  if (direct) return direct;
  if (!rows.length) return '';
  const values = rows.map(({ description }) => {
    const match = description.match(/^(.+?)\s+DES:\s*([a-z0-9.-]+)(?=\s|$)/i);
    if (!match || publicBusinessNameKey(match[1]) !== publicBusinessNameKey(name)) return '';
    return publicBusinessDomain(match[2]);
  });
  return values[0] && values.every(value => value === values[0]) ? values[0] : '';
}

/** Identity is not an assertion about the purpose of a financial movement. */
export function formatConfirmedBusinessIdentity(name: string, activity: string, language: 'es' | 'en'): string {
  const safeName = name.replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
  const safeActivity = activity.replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  const prefix = language === 'es' ? 'Empresa identificada: ' : 'Identified business: ';
  return prefix + safeName + (safeActivity ? (language === 'es' ? ' | Actividad: ' : ' | Activity: ') + safeActivity : '');
}

export function parseConfirmedBusinessIdentity(value: string): { name: string; activity: string } | null {
  const match = value.match(/^(?:Empresa identificada|Identified business): ([^|]+?)(?: \| (?:Actividad|Activity): (.+))?$/i);
  return match ? { name: match[1].trim(), activity: match[2]?.trim() ?? '' } : null;
}
