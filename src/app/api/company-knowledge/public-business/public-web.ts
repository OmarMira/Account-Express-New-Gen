import { describesBusinessActivity, publicBusinessNameKey, publicBusinessNameMatch } from '@/lib/services/public-business-domain';

const words = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const hostOf = (url: URL) => url.hostname.replace(/^www\./, '');
const clean = (text: string) => text.replace(/<[^>]*>/g, '').replace(/\[(?:\.{3}|…)\]/gu, ' ').replace(/\s+/g, ' ').trim();

export async function searchPublicBusiness(name: string, domain: string) {
  try {

    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', 'X-Tavily-Access-Mode': 'keyless' },
      body: JSON.stringify({ query: name + ' official company website and what the business does', max_results: 6, search_depth: 'basic' }),
    });
    if (!response.ok) return [];
    const data = await response.json();
    if (!Array.isArray(data?.results)) return [];
    const entries = data.results.slice(0, 6).flatMap((entry: { title?: unknown; url?: unknown; content?: unknown }) => {
      if (typeof entry?.title !== 'string' || typeof entry.url !== 'string' || typeof entry.content !== 'string') return [];
      const url = URL.parse(entry.url);
      if (url?.protocol !== 'https:' || url.username || url.password || url.port) return [];
      const title = clean(entry.title).slice(0, 160);
      const content = clean(entry.content).slice(0, 2000);
      return title && content ? [{ title, url, content }] : [];
    }) as Array<{title: string; url: URL; content: string}>;
    const evidence = (content: string, key: string) => {
      const sentences = content.match(/[^.!?]+[.!?](?=\s|$)/g) ?? [];
      return sentences.find(sentence => sentence.trim().length >= 32 && sentence.trim().length <= 240
        && (' ' + words(sentence).join(' ') + ' ').includes(' ' + key + ' ') && describesBusinessActivity(sentence))?.trim();
    };

    if (domain) {
      const official = entries.find(entry => hostOf(entry.url) === domain && entry.title);
      const summary = official && (evidence(official.content, words(official.title).join(' ')) ??
        official.content.match(/[^.!?]+[.!?](?=\s|$)/g)?.find(sentence => sentence.trim().length <= 240 && describesBusinessActivity(sentence))?.trim());
      return official && summary ? [{ name: official.title, summary, url: official.url.href }] : [];
    }
    const candidates = new Map<string, string>();
    for (const entry of entries) {
      const headings = entry.title.split(/\s+(?:[-–—|·])\s+/u);
      // Consider the subject of a factual sentence as another public name
      // candidate, e.g. when the page title is simply "About us".
      const subjects = [...entry.content.matchAll(/(?:^|[.!?]\s+)([\p{Lu}][\p{L}&.'-]*(?:\s+[\p{Lu}][\p{L}&.'-]*){0,7})\s+(?:is|offers|provides|operates|specializes|manufactures|es|ofrece|opera)\b/gu)].map(match => match[1]);
      for (const candidate of [...headings, ...subjects]) {
        const title = candidate.trim();
        const key = publicBusinessNameKey(title);
        if (key && publicBusinessNameMatch(name, title) && !candidates.has(key)) candidates.set(key, title);
      }
    }
    return Array.from(candidates).flatMap(([key, title]) => {
      const reports = entries.flatMap(entry => {
        const summary = evidence(entry.content, key);
        return summary ? [{ ...entry, summary }] : [];
      });
      const distinct = new Set(reports.map(entry => hostOf(entry.url).split('.').slice(-2).join('.')));
      if (distinct.size < 2) return [];
      const ownSite = reports.find(entry => hostOf(entry.url).split('.').slice(-2, -1)[0] === key.replaceAll(' ', ''));
      const source = ownSite ?? reports.find(entry => !entry.title.split(/\s+(?:[-\u2013\u2014|\u00b7])\s+/u).some(part => publicBusinessNameKey(part) === key) && !entry.url.pathname.toLowerCase().includes(key.replaceAll(' ', '-'))) ?? reports[0];
      return [{ name: title, summary: source.summary, url: source.url.href }];
    }).slice(0, 3);
  } catch {
    // No retries or paid fallback; Wikipedia remains available.
    return [];
  }
}
