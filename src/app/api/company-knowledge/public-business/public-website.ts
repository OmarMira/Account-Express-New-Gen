import { safeFetch } from '@/lib/security/safe-fetch';
import { describesBusinessActivity, publicBusinessDomain, publicBusinessExcerpt, publicBusinessNameKey } from '@/lib/services/public-business-domain';

type WebsiteCandidate = { name: string; summary: string; url: string; identityOnly?: boolean };
const maxBytes = 160_000;

function clean(value: string) {
  return value.replace(/<[^>]*>/g, '').replace(/&(?:amp|quot|apos|nbsp|lt|gt);/g, entity =>
    ({ '&amp;': '&', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ', '&lt;': '<', '&gt;': '>' }[entity] ?? ' '))
    .replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim();
}

function meta(html: string, key: string) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs = new Map([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1].toLowerCase(), m[2] ?? m[3]]));
    if ((attrs.get('name') ?? attrs.get('property'))?.toLowerCase() === key) return clean(attrs.get('content') ?? '');
  }
  return '';
}

export function websiteEvidence(html: string, url: URL, language: 'es' | 'en'): WebsiteCandidate | null {
  // Only public page metadata, no script execution, links, cookies or form submission.
  const head = html.split(/<\/head\s*>/i)[0];
  const title = meta(head, 'og:site_name') || meta(head, 'og:title') || clean(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
  const name = title.replace(/^(?:home|inicio|welcome)\s*[-|:–]\s*/i, '').replace(/\s*[-|:–]\s*(?:home|inicio|welcome|official site)$/i, '').trim();
  if (!name || name.length > 160 || !/\p{L}{3}/u.test(name) ||
      publicBusinessNameKey(name) === publicBusinessNameKey(url.hostname) ||
      /\b(?:domain (?:for sale|parking)|buy this domain|access denied|not found|forbidden|captcha|just a moment|sign in|log in|website unavailable)\b/i.test(name)) return null;
  const description = meta(head, 'description') || meta(head, 'og:description');
  const summary = publicBusinessExcerpt(description);
  if (summary && describesBusinessActivity(summary) && !/\b(?:domain (?:for sale|parking)|buy this domain)\b/i.test(summary))
    return { name, summary, url: url.href };
  return { name, summary: language === 'es'
    ? 'Identidad sugerida por el sitio público; su actividad no está comprobada.'
    : 'Identity suggested by the public site; its activity is not verified.', url: url.href, identityOnly: true };
}

async function boundedHead(response: Response, signal: AbortSignal) {
  if (!response.body || !/^text\/html\b/i.test(response.headers.get('content-type') ?? '')) return '';
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = '', bytes = 0;
  let abort: (() => void) | undefined;
  try {
    const deadline = new Promise<never>((_, reject) => {
      abort = () => reject(new Error('Public site timeout'));
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort, { once: true });
    });
    while (bytes < maxBytes) {
      const { done, value } = await Promise.race([reader.read(), deadline]);
      if (done) break;
      const chunk = value.subarray(0, maxBytes - bytes);
      bytes += chunk.byteLength;
      html += decoder.decode(chunk, { stream: true });
      if (/<\/head\s*>/i.test(html)) break;
    }
    return html + decoder.decode();
  } finally {
    if (abort) signal.removeEventListener('abort', abort);
    void reader.cancel().catch(() => {});
  }
}

/** Direct public-domain evidence only. The existing SSRF-safe transport pins DNS.
 * Every redirect is separately validated, HTTPS only, ordinary homepage paths,
 * no query parameters or credentials. No outbound private bank data.
 */
export async function lookupPublicWebsite(domain: string, language: 'es' | 'en'): Promise<WebsiteCandidate | null> {
  if (!publicBusinessDomain(domain)) return null;
  const signal = AbortSignal.timeout(6500);
  let url = new URL('https://' + domain + '/');
  try {
    for (let hop = 0; hop <= 3 && !signal.aborted; hop++) {
      const response = await safeFetch(url.href, { method: 'GET', redirect: 'manual', signal, timeoutMs: 4000, headers: { Accept: 'text/html', 'User-Agent': 'AccountExpress/0.2.2 (public business identity lookup)' } });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        void response.body?.cancel().catch(() => {});
        if (!location) return null;
        const next = new URL(location, url);
        if (next.protocol !== 'https:' || next.username || next.password || next.port || next.search ||
            !publicBusinessDomain(next.hostname) || !/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/?)?$/i.test(next.pathname)) return null;
        url = next;
        continue;
      }
      if (!response.ok) { void response.body?.cancel().catch(() => {}); return null; }
      return websiteEvidence(await boundedHead(response, signal), url, language);
    }
  } catch { /* Malformed, blocked or unavailable sites never establish a match. */ }
  return null;
}
