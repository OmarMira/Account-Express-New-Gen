import { describesBusinessActivity, publicBusinessNameMatch } from '@/lib/services/public-business-domain';

type Candidate = { name: string; summary: string; url: string; identityOnly?: boolean };
type Lookup = { available: boolean; candidates: Candidate[] };
const headers = { Accept: 'application/json', 'User-Agent': 'AccountExpress/0.2.2 (public business identity lookup; https://github.com/OmarMira/Account-Express-New-Gen)' };

async function getJson(url: URL) {
  const res = await fetch(url, { headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error('Public source unavailable');
  return res.json();
}

// CC0 public data. Neither source establishes accounting purpose.
export async function lookupWikidata(name: string, language: 'es' | 'en'): Promise<Lookup> {
  try {
    const url = new URL('https://www.wikidata.org/w/api.php');
    url.search = new URLSearchParams({ action: 'wbsearchentities', search: name, language, uselang: language, format: 'json', limit: '8', type: 'item' }).toString();
    const data = await getJson(url);
    if (!Array.isArray(data?.search)) throw new Error('Invalid response');
    const candidates: Candidate[] = [];
    for (const item of data.search) {
      if (typeof item?.id !== 'string' || !/^Q[1-9][0-9]*$/.test(item.id) ||
          typeof item.label !== 'string' || typeof item.description !== 'string' ||
          !(publicBusinessNameMatch(name, item.label) || (typeof item.match?.text === 'string' && publicBusinessNameMatch(name, item.match.text)))) continue;
      const description = item.description.trim();
      if (!description || description.length > 300 || /\b(?:person|surname|family name|given name|persona|apellido|nombre propio)\b/i.test(description)) continue;
      const introductory = language === 'es' ? 'Es una ' : 'It is a ';
      if (!describesBusinessActivity(introductory + description)) continue;
      candidates.push({ name: item.label.slice(0,160), summary: introductory + description, url: 'https://www.wikidata.org/wiki/' + item.id });
    }
    return { available: true, candidates };
  } catch { return { available: false, candidates: [] }; }
}

export async function lookupGleif(name: string, language: 'es' | 'en'): Promise<Lookup> {
  try {
    const url = new URL('https://api.gleif.org/api/v1/fuzzycompletions');
    url.search = new URLSearchParams({ field: 'entity.legalName', q: name }).toString();
    const result = await getJson(url);
    if (!Array.isArray(result?.data)) throw new Error('Invalid response');
    const candidates: Candidate[] = [];
    const seen = new Set<string>();
    for (const item of result.data.slice(0,20)) {
      const label = item?.attributes?.value;
      const id = item?.relationships?.['lei-records']?.data?.id;
      if (typeof label !== 'string' || typeof id !== 'string' || !/^[A-Z0-9]{20}$/.test(id) ||
          !publicBusinessNameMatch(name, label) || seen.has(id)) continue;
      seen.add(id);
      candidates.push({ name: label.slice(0,160), summary: language === 'es'
        ? 'Nombre legal registrado en GLEIF (LEI ' + id + ').'
        : 'Legal name registered in GLEIF (LEI ' + id + ').',
        url: 'https://api.gleif.org/api/v1/lei-records/' + id, identityOnly: true });
    }
    return { available: true, candidates: candidates.slice(0,5) };
  } catch { return { available: false, candidates: [] }; }
}
