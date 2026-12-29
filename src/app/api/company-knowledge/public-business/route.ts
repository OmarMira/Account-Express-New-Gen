import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { requireCompanyRole } from '@/lib/rbac';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { searchPublicBusiness } from './public-web';
import { lookupWikidata, lookupGleif } from './open-data';
import { lookupPublicWebsite } from './public-website';
import { spanishPublicSummary } from './public-summary-language';
import { publicBusinessDomain, publicBusinessLabel, describesBusinessActivity, publicBusinessExcerpt, publicBusinessNameMatch } from '@/lib/services/public-business-domain';

const normalizedWords = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const plainSummary = (value: string) => publicBusinessExcerpt(value);
const mentions = (value: string, query: string) => (' ' + normalizedWords(value) + ' ').includes(' ' + query + ' ');
// A reference to a company on a page for a building, event or other subject
// is not a separate identity. Prefer exact titles and their parenthetical
// disambiguators, and keep genuine ambiguous identities for operator choice.

const disambiguation = (value: string) => /\b(?:may refer to|disambiguation|puede referirse a|desambiguaci[oó]n)\b/i.test(value);
function businessIntro(value: string) {
  const text = publicBusinessExcerpt(value);
  const sentences = text.split(/(?<=[.!?])\s+/);
  const first = sentences.find(sentence => describesBusinessActivity(sentence)) ?? sentences[0] ?? '';
  const activity = sentences.filter(sentence => sentence !== first).find(sentence => /\b(?:servicios|productos|ofrece|emite|fabrica|vende|services|products|provides|offers|issues|manufactures|sells)\b/i.test(sentence));
  return publicBusinessExcerpt([first, activity].filter(Boolean).join(' '));
}


// Automatic queries are domain-only. Names require an explicit commercial search.
export const POST = apiHandler(async (request: NextRequest) => {
  const { companyId } = requireCompanyContext();
  await requireCompanyRole(companyId, ['company_admin']);
  await requireModuleEntitlement('banking');
  const body = await request.json().catch(() => null);
  const label = typeof body?.publicName === 'string' ? body.publicName.trim() : '';
  // Dismiss trailing references after a delimiter or a separate numeric suffix,
  // without assigning meaning to a particular bank or name.
  const manual = body?.manual === true;
  const name = manual ? publicBusinessLabel(label) : label;
  const domain = publicBusinessDomain(name);
  if (!body || Object.keys(body).length !== (manual ? 2 : 1) || name.length > 80 ||
      (!domain && (!manual || !/^[\p{L}][\p{L}\p{M} &''.-]{1,79}$/u.test(name)))) {
    return NextResponse.json({ error: 'Expected only a public business name' }, { status: 400 });
  }

  const spanish = /^es(?:-|$)/i.test(request.headers.get('x-locale') ?? '');
  const origin = spanish ? 'https://es.wikipedia.org' : 'https://en.wikipedia.org';
  const url = new URL('/w/api.php', origin);
  url.search = new URLSearchParams({
    action: 'query', list: 'search', format: 'json', formatversion: '2',
    srnamespace: '0', srlimit: '4', srprop: 'snippet', srsearch: name,
  }).toString();
  const query = normalizedWords(domain || name);

  let wikipediaAvailable = false;
  try {
    const wikiOptions = {
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { Accept: 'application/json', 'User-Agent': 'Sistema1/1.0 (business identity lookup; https://github.com/OmarMira/Sistema1)' },
    } as const;
    const response = await fetch(url, wikiOptions);
    if (!response.ok) throw new Error('Public lookup unavailable');
    const data = await response.json();
    if (!Array.isArray(data?.query?.search)) throw new Error('Invalid public lookup response');
    wikipediaAvailable = true;
    const candidates = data.query.search.slice(0, 4).flatMap((entry: { title?: unknown; pageid?: unknown; snippet?: unknown }) => {
      if (typeof entry?.title !== 'string' || !entry.title.trim() || !Number.isSafeInteger(entry.pageid)) return [];
      const summary = typeof entry.snippet === 'string' ? plainSummary(entry.snippet) : '';
      if (!query || (!domain && !publicBusinessNameMatch(name, entry.title) && ![entry.title, summary].some(value => mentions(value, query)))) return [];
      return [{ id: entry.pageid, result: {
        name: entry.title.trim().slice(0, 160),
        summary,
        url: new URL('/?curid=' + String(entry.pageid), origin).href,
      } }];
    });
    if (domain && candidates.length) {
      // A brand-like title is not enough: require a link to the site's homepage.
      const linksUrl = new URL('/w/api.php', origin);
      linksUrl.search = new URLSearchParams({
        action: 'query', prop: 'extlinks', format: 'json', formatversion: '2',
        pageids: candidates.map((candidate: { id: number }) => candidate.id).join('|'),
        elquery: domain, elprotocol: 'https', ellimit: '50',
      }).toString();
      const linksResponse = await fetch(linksUrl, wikiOptions);
      if (!linksResponse.ok) throw new Error('Public domain check unavailable');
      const links = await linksResponse.json();
      if (!Array.isArray(links?.query?.pages)) throw new Error('Invalid public domain response');
      const matchingIds = new Set(links.query.pages.filter((page: { extlinks?: unknown }) =>
        Array.isArray(page?.extlinks) && page.extlinks.some((item: { url?: unknown }) => {
          const link = typeof item?.url === 'string' ? URL.parse(item.url) : null;
          return link?.protocol === 'https:' && !link.username && !link.password && !link.port
            && link.pathname === '/' && link.hostname.toLowerCase().replace(/^www\./, '') === domain;
        }),
      ).map((page: { pageid: number }) => page.pageid));
      const supported = candidates.filter((candidate: { id: number }) => matchingIds.has(candidate.id));
      if (supported.length === 1 && describesBusinessActivity(supported[0].result.summary)) return NextResponse.json({ candidates: [supported[0].result] });
    } else if (candidates.length) {
      const sameName = candidates.filter((candidate: { result: { name: string; summary: string } }) =>
        publicBusinessNameMatch(name, candidate.result.name) && !disambiguation(candidate.result.summary));
      const relevant = sameName;
      if (sameName.length === 1) {
        // Fetch the actual introduction when possible: search snippets often
        // stop before the sentence that explains what the business does.
        const selected = sameName[0];
        try {
          const introUrl = new URL('/w/api.php', origin);
          introUrl.search = new URLSearchParams({
            action: 'query', prop: 'extracts', format: 'json', formatversion: '2',
            pageids: String(selected.id), exintro: '1', explaintext: '1', exchars: '600',
          }).toString();
          const introResponse = await fetch(introUrl, wikiOptions);
          if (introResponse.ok) {
            const introData = await introResponse.json();
            const page = introData?.query?.pages?.find((item: { pageid?: unknown; extract?: unknown }) =>
              item.pageid === selected.id && typeof item.extract === 'string');
            if (page && !disambiguation(page.extract)) {
              const summary = businessIntro(page.extract);
              if (summary && describesBusinessActivity(summary)) selected.result.summary = summary;
            } else if (page && disambiguation(page.extract)) {
              selected.result.summary = ''; // Reject the ambiguous article and continue to the fallback.
            }
          }
        } catch { /* The search snippet is still public source evidence. */ }
      }
      const supported = relevant.filter((candidate: { result: { summary: string } }) => describesBusinessActivity(candidate.result.summary));
      if (supported.length) return NextResponse.json({ candidates: supported.map((candidate: { result: unknown }) => candidate.result) });
    }
  } catch {
    // The configured web search can still supply evidence.
  }

  if (!domain) {
    // A failed or empty search should not prevent a direct lookup of the exact
    // commercial title. Do not accept a merely similar title, disambiguation
    // page or a page that does not describe a business/organization.
    try {
      const exactUrl = new URL('/w/api.php', origin);
      exactUrl.search = new URLSearchParams({ action: 'query', prop: 'extracts', format: 'json', formatversion: '2',
        titles: name, exintro: '1', explaintext: '1', exchars: '600', redirects: '1' }).toString();
      const response = await fetch(exactUrl, {
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
        headers: { Accept: 'application/json', 'User-Agent': 'Sistema1/1.0 (business identity lookup; https://github.com/OmarMira/Sistema1)' },
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data?.query?.pages)) {
          wikipediaAvailable = true;
          const page = data.query.pages.find((item: { pageid?: number; title?: string; extract?: string }) =>
            Number.isSafeInteger(item.pageid) && typeof item.title === 'string' && publicBusinessNameMatch(name, item.title) &&
            typeof item.extract === 'string' && !disambiguation(item.extract) &&
            /\b(?:company|corporation|business|financial institution|bank|empresa|compa[nñ][ií]a|instituci[oó]n financiera|banco|sociedad|corporaci[oó]n)\b/i.test(item.extract));
          if (page) {
            const summary = businessIntro(page.extract);
            if (summary && describesBusinessActivity(summary)) return NextResponse.json({ candidates: [{ name: page.title, summary, url: new URL('/?curid=' + String(page.pageid), origin).href }] });
          }
        }
      }
    } catch { /* Remain honest if neither public source is available. */ }
  }
  // A domain explicitly provided by the bank or operator is stronger than
  // a speculative acronym search. Read its public title/description safely.
  // Never turn a title-only result into an accounting classification.
  if (domain && request.nextUrl.searchParams.get('source') !== 'wikipedia') {
    const website = await lookupPublicWebsite(domain, spanish ? 'es' : 'en');
    if (website) {
      if (website.identityOnly) {
        const open = await lookupWikidata(website.name, spanish ? 'es' : 'en');
        const same = open.candidates.filter(candidate => publicBusinessNameMatch(website.name, candidate.name));
        if (same.length === 1) return NextResponse.json({ candidates: same });
        return NextResponse.json({ candidates: [website] });
      }
      if (spanish) {
        const translated = await spanishPublicSummary(website.summary);
        return NextResponse.json({ candidates: [{ ...website, summary: translated, sourceSummary: website.summary }] });
      }
      return NextResponse.json({ candidates: [website] });
    }
  }
  // Pending entities: open data only, no paid search provider or credentials.
  if (request.nextUrl.searchParams.get('source') === 'entity') {
    const language = spanish ? 'es' : 'en';
    const wikidata = await lookupWikidata(domain || name, language);
    if (wikidata.candidates.length) return NextResponse.json({ candidates: wikidata.candidates });
    const gleif = domain ? { available: true, candidates: [] } : await lookupGleif(name, language);
    return NextResponse.json({ candidates: gleif.candidates,
      openSourcesAvailable: wikipediaAvailable && wikidata.available && gleif.available });
  }
  if (request.nextUrl.searchParams.get('source') === 'wikipedia') {
    return wikipediaAvailable ? NextResponse.json({ candidates: [] }) : NextResponse.json({ error: 'Public lookup unavailable' }, { status: 502 });
  }
  // The existing bank-rule flow keeps its prior optional keyless fallback.
  const webMatch = await searchPublicBusiness(domain || name, domain);
  if (webMatch.length) {
    // Official marketing boilerplate may identify a brand without explaining its
    // activity. If there is one exact identity but no explicit activity sentence,
    // try the exact public article rather than guessing what the business does.
    if (!domain && webMatch.length === 1 && publicBusinessNameMatch(name, webMatch[0].name) &&
        !/\b(?:servicios|productos|ofrece|emite|fabrica|vende|services|products|provides|offers|issues|manufactures|sells)\b/i.test(webMatch[0].summary)) {
      try {
        const introUrl = new URL('/w/api.php', origin);
        introUrl.search = new URLSearchParams({ action: 'query', prop: 'extracts', format: 'json', formatversion: '2',
          titles: webMatch[0].name, exintro: '1', explaintext: '1', exchars: '600' }).toString();
        const response = await fetch(introUrl, {
          cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
          headers: { Accept: 'application/json', 'User-Agent': 'Sistema1/1.0 (business identity lookup; https://github.com/OmarMira/Sistema1)' },
        });
        if (response.ok) {
          const data = await response.json();
          const page = data?.query?.pages?.find((item: { pageid?: number; title?: string; extract?: string }) =>
            Number.isSafeInteger(item.pageid) && typeof item.title === 'string' && publicBusinessNameMatch(name, item.title) &&
            typeof item.extract === 'string' && !disambiguation(item.extract));
          if (page) {
            const summary = businessIntro(page.extract);
            if (summary && describesBusinessActivity(summary)) return NextResponse.json({ candidates: [{ name: page.title, summary, url: new URL('/?curid=' + String(page.pageid), origin).href }] });
          }
        }
      } catch { /* Keep the corroborated public result if the article is unavailable. */ }
    }
    const supportedWeb = webMatch.filter(match => describesBusinessActivity(match.summary));
    const candidates = spanish ? await Promise.all(supportedWeb.map(async match => ({
      ...match, sourceSummary: match.summary, summary: await spanishPublicSummary(match.summary),
    }))) : supportedWeb;
    if (candidates.length) return NextResponse.json({ candidates });
  }

  // The statement and pending-entity flows share the open-data fallback.
  // A legal name without activity is displayed only as identity evidence.
  if (!domain) {
    const language = spanish ? 'es' : 'en';
    const wikidata = await lookupWikidata(name, language);
    if (wikidata.candidates.length) return NextResponse.json({ candidates: wikidata.candidates });
    const gleif = await lookupGleif(name, language);
    if (gleif.candidates.length) return NextResponse.json({ candidates: gleif.candidates });
  }

  return wikipediaAvailable
    ? NextResponse.json({ candidates: [] })
    : NextResponse.json({ error: 'Public lookup unavailable' }, { status: 502 });
});
