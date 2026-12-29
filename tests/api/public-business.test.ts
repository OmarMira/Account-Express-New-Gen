import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
vi.mock('@/lib/api-handler', () => ({ apiHandler: (handler: unknown) => handler }));
vi.mock('@/lib/context-storage', () => ({ requireCompanyContext: () => ({ companyId: 'local-company' }) }));
vi.mock('@/lib/rbac', () => ({ requireCompanyRole: vi.fn() }));
vi.mock('@/lib/module-entitlement-guard', () => ({ requireModuleEntitlement: vi.fn() }));
vi.mock('@/app/api/company-knowledge/public-business/public-web', () => ({ searchPublicBusiness: vi.fn() }));
import { searchPublicBusiness } from '@/app/api/company-knowledge/public-business/public-web';
import { POST } from '@/app/api/company-knowledge/public-business/route';
import { safeFetch } from '@/lib/security/safe-fetch';
import { lookupPublicWebsite } from '@/app/api/company-knowledge/public-business/public-website';
import { observedPublicBusinessDomain } from '@/lib/services/public-business-domain';
vi.mock('@/lib/security/safe-fetch', () => ({ safeFetch: vi.fn() }));

const request = (body: object) => new NextRequest('http://localhost/api/company-knowledge/public-business', { method: 'POST', body: JSON.stringify(body) });
vi.mocked(searchPublicBusiness).mockResolvedValue([]);
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.mocked(searchPublicBusiness).mockReset().mockResolvedValue([]); vi.mocked(safeFetch).mockReset(); });

it.each([{ publicName: 'Bank ID: 12345' }, { publicName: 'Example Company', movement: 'sample' }])('blocks sensitive or extra fields before any public request', async (body) => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  expect((await POST(request(body), { params: Promise.resolve({}) })).status).toBe(400);
  expect(fetchMock).not.toHaveBeenCalled();
  expect(searchPublicBusiness).not.toHaveBeenCalled();
});

it.each(['Example Person', 'host.internal', 'example.com/REF'])('does not send automatic search text that is not a public domain: %s', async publicName => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  const result = await POST(request({ publicName }), { params: Promise.resolve({}) });
  expect(result.status).toBe(400);
  expect(searchPublicBusiness).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
});

it('searches a group label without sending its slash suffix or numeric reference', async () => {
  const fetchMock = vi.fn(async (_url: URL) => Response.json({ query: { search: [
    { title: 'Unrelated topic', pageid: 24, snippet: 'No match' },
    { title: 'Example Finance', pageid: 42, snippet: 'Vehicle financing' },
  ] } }));
  vi.stubGlobal('fetch', fetchMock);
  const res = await POST(request({ publicName: 'Example Finance 123/ABC', manual: true }), { params: Promise.resolve({}) });
  expect(fetchMock.mock.calls[0]?.[0].searchParams.get('srsearch')).toBe('Example Finance');
  expect(await res.json()).toEqual({ candidates: [{ name: 'Example Finance', summary: 'Vehicle financing', url: 'https://en.wikipedia.org/?curid=42' }] });
});

it('uses a source in the interface language', async () => {
  const fetchMock = vi.fn(async (_url: URL) => Response.json({ query: { search: [{ title: 'Ejemplo', pageid: 7, snippet: 'Financiera de vehículos' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const req = new NextRequest('http://localhost/api/company-knowledge/public-business', {
    method: 'POST', headers: { 'x-locale': 'es' }, body: JSON.stringify({ publicName: 'Ejemplo', manual: true }),
  });
  const res = await POST(req, { params: Promise.resolve({}) });
  expect(fetchMock.mock.calls[0]?.[0].origin).toBe('https://es.wikipedia.org');
  expect(await res.json()).toEqual({ candidates: [{ name: 'Ejemplo', summary: 'Financiera de vehículos', url: 'https://es.wikipedia.org/?curid=7' }] });
});

it('only sends a commercial name to the fixed public endpoint and returns proposals', async () => {
  const fetchMock = vi.fn(async (_url: URL) => Response.json({ query: { search: [{ title: 'Example Company', pageid: 42, snippet: '<b>Example</b> provides equipment rentals' }] } }));
  vi.stubGlobal('fetch', fetchMock);
  const res = await POST(request({ publicName: 'Example Company', manual: true }), { params: Promise.resolve({}) });
  expect(res.status).toBe(200);
  const [url] = fetchMock.mock.calls[0]!;
  expect(url.origin).toBe('https://en.wikipedia.org');
  expect(url.searchParams.get('srsearch')).toBe('Example Company');
  expect(url.href).not.toContain('local-company');
  expect(await res.json()).toEqual({ candidates: [{ name: 'Example Company', summary: 'Example provides equipment rentals', url: 'https://en.wikipedia.org/?curid=42' }] });
});

it('uses the domain as a clue without choosing a merely similar title', async () => {
  const fetchMock = vi.fn(async (url: URL) => url.searchParams.get('prop') === 'extlinks'
    ? Response.json({ query: { pages: [
        { pageid: 12, extlinks: [{ url: 'https://example.com.other.test/' }, { url: 'https://example.com/festival' }] },
        { pageid: 42, extlinks: [{ url: 'https://www.example.com/' }] },
      ] } })
    : Response.json({ query: { search: [
        { title: 'Example Festival', pageid: 12, snippet: 'Unrelated' },
        { title: 'Example', pageid: 42, snippet: 'Passenger transport platform' },
      ] } }));
  vi.stubGlobal('fetch', fetchMock);
  const res = await POST(request({ publicName: 'EXAMPLE.COM' }), { params: Promise.resolve({}) });
  expect(fetchMock.mock.calls[0]?.[0].searchParams.get('srsearch')).toBe('EXAMPLE.COM');
  expect(fetchMock.mock.calls[1]?.[0].searchParams.get('elquery')).toBe('example.com');
  expect(await res.json()).toEqual({ candidates: [{ name: 'Example', summary: 'Passenger transport platform', url: 'https://en.wikipedia.org/?curid=42' }] });

});

it('uses the supported web result only after Wikipedia has no verified match', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  const match = { name: 'Example Finance', summary: 'Provides vehicle financing', url: 'https://examplefinance.test/' };
  vi.mocked(searchPublicBusiness).mockResolvedValue([match]);
  const res = await POST(request({ publicName: 'Example Finance', manual: true }), { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [match] });
  expect(searchPublicBusiness).toHaveBeenCalledWith('Example Finance', '');
  expect(fetchMock).toHaveBeenCalled();
  expect(fetchMock.mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(searchPublicBusiness).mock.invocationCallOrder[0]);
});

it('returns no result when both sources have no supporting evidence', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ query: { search: [] } })));
  vi.mocked(searchPublicBusiness).mockResolvedValue([]);
  const res = await POST(request({ publicName: 'Observed Finance', manual: true }), { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [] });
});

it('returns an abbreviation only with corroborating public sources, without using a paid key', async () => {
  const { searchPublicBusiness: actual } = await vi.importActual<typeof import('@/app/api/company-knowledge/public-business/public-web')>('@/app/api/company-knowledge/public-business/public-web');
  const results = [
    { title: 'Northwest Cedar Finance - About', url: 'https://nwcf.example/about', content: 'Northwest Cedar Finance offers retail financing for vehicle purchases.' },
    { title: 'About us', url: 'https://partner.test/overview', content: 'Northwest Cedar Finance is a vehicle financing company.' },
  ];
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ results }));
  vi.stubGlobal('fetch', fetchMock);
  expect(await actual('NWCEDAR FIN', '')).toEqual([{ name: 'Northwest Cedar Finance', summary: results[1].content, url: results[1].url }]);
  const [url, init] = fetchMock.mock.calls[0]!;
  expect(url).toBe('https://api.tavily.com/search');
  expect(new Headers(init.headers).get('X-Tavily-Access-Mode')).toBe('keyless');
  expect(new Headers(init.headers).has('Authorization')).toBe(false);
  results.pop();
  expect(await actual('NWCEDAR FIN', '')).toEqual([]);
});

it('falls back when keyless search reaches its limit instead of switching to paid search', async () => {
  const { searchPublicBusiness: actual } = await vi.importActual<typeof import('@/app/api/company-knowledge/public-business/public-web')>('@/app/api/company-knowledge/public-business/public-web');
  const fetchMock = vi.fn(async () => new Response(null, { status: 429 }));
  vi.stubGlobal('fetch', fetchMock);
  expect(await actual('Example Company', '')).toEqual([]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it.each([true, false])('shows a public description in the chosen language without leaking the English excerpt to the display (%s)', async available => {
  const original = 'Example Finance provides financing for vehicles in the United States.';
  const spanish = 'Example Finance ofrece financiación para vehículos en Estados Unidos.';
  const source = 'https://examplefinance.test/about';
  vi.mocked(searchPublicBusiness).mockResolvedValue([{ name: 'Example Finance', summary: original, url: source }]);
  const fetchMock = vi.fn(async (_url: URL) => available
    ? Response.json({ responseStatus: 200, responseData: { translatedText: spanish } })
    : new Response(null, { status: 429 }));
  vi.stubGlobal('fetch', fetchMock);
  const req = new NextRequest('http://localhost/api/company-knowledge/public-business', {
    method: 'POST', headers: { 'x-locale': 'es' }, body: JSON.stringify({ publicName: 'EXFIN/REF12', manual: true }),
  });
  const res = await POST(req, { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [{ name: 'Example Finance', summary: available ? spanish : '', sourceSummary: original, url: source }] });
  const translationUrl = fetchMock.mock.calls.find(([url]) => url.hostname === 'api.mymemory.translated.net')?.[0];
  expect(translationUrl?.searchParams.get('q')).toBe(original);
  expect(translationUrl?.href).not.toContain('REF12');
});

it('uses an exact public identity instead of pages that only mention it, and reads its business activity', async () => {
  const intro = 'Example Card Issuer is a financial institution. It has many offices. Its services include credit cards and insurance.';
  const fetchMock = vi.fn(async (url: URL) => url.searchParams.get('prop') === 'extracts'
    ? Response.json({ query: { pages: [{ pageid: 42, title: 'Example Card Issuer', extract: intro }] } })
    : Response.json({ query: { search: [
      { title: 'Example Card Issuer', pageid: 42, snippet: 'A financial institution' },
      { title: 'An office building', pageid: 99, snippet: 'Formerly the Example Card Issuer building' },
      { title: 'A sporting event', pageid: 27, snippet: 'Sponsored by Example Card Issuer' },
    ] } }));
  vi.stubGlobal('fetch', fetchMock);
  const res = await POST(request({ publicName: 'EXAMPLE CARD ISSUER', manual: true }), { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [{
    name: 'Example Card Issuer', summary: 'Example Card Issuer is a financial institution. Its services include credit cards and insurance.',
    url: 'https://en.wikipedia.org/?curid=42',
  }] });
  expect(fetchMock.mock.calls[1]?.[0].searchParams.get('pageids')).toBe('42');
  expect(fetchMock.mock.calls[1]?.[0].href).not.toContain('local-company');
});
it('retains same-name identities with distinct qualifiers rather than guessing', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ query: { search: [
    { title: 'Example Finance', pageid: 1, snippet: 'A bank' },
    { title: 'Example Finance (Canada)', pageid: 2, snippet: 'A lender' },
    { title: 'Example Finance Building', pageid: 3, snippet: 'An office building' },
  ] } })));
  const res = await POST(request({ publicName: 'Example Finance', manual: true }), { params: Promise.resolve({}) });
  expect((await res.json()).candidates.map((item: { name: string }) => item.name)).toEqual(['Example Finance', 'Example Finance (Canada)']);
});

it('enriches exact public marketing boilerplate with the identified article and its actual products', async () => {
  vi.mocked(searchPublicBusiness).mockResolvedValue([{ name: 'Example Card Issuer', summary: 'Example Card Issuer is a global payments brand.', url: 'https://example.invalid/about' }]);
  const mockFetch = vi.fn(async (url: URL) => {
    if (url.searchParams.get('list') === 'search') return Response.json({query:{search:[]}});
    expect(url.searchParams.get('titles')).toBe('Example Card Issuer');
    return Response.json({ query: { pages: [{ pageid: 42, title: 'Example Card Issuer',
      extract: 'Example Card Issuer is a financial institution. Its services include credit cards.' }] } });
  });
  vi.stubGlobal('fetch', mockFetch);
  const res = await POST(request({ publicName: 'Example Card Issuer', manual: true }), { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [{
    name: 'Example Card Issuer', summary: 'Example Card Issuer is a financial institution. Its services include credit cards.',
    url: 'https://en.wikipedia.org/?curid=42',
  }] });
});

it('falls back to the exact commercial article when search fails, not to a similarly named page', async () => {
  const fetchMock = vi.fn(async (url: URL) => url.searchParams.get('prop') === 'extracts'
    ? Response.json({ query: { pages: [{ pageid: 42, title: 'Example Financial', extract: 'Example Financial is a financial institution. Its services include credit cards.' }] } })
    : new Response(null, { status: 502 }));
  vi.stubGlobal('fetch', fetchMock);
  const res = await POST(request({ publicName: 'Example Financial', manual: true }), { params: Promise.resolve({}) });
  expect(res.status).toBe(200);
  expect((await res.json()).candidates).toEqual([{ name: 'Example Financial', summary: 'Example Financial is a financial institution. Its services include credit cards.', url: 'https://en.wikipedia.org/?curid=42' }]);
  expect(fetchMock.mock.calls[1]?.[0].searchParams.get('titles')).toBe('Example Financial');
});

it('rejects a promotional sentence that only mentions a business even with two public sites', async () => {
  const { searchPublicBusiness: actual } = await vi.importActual<typeof import('@/app/api/company-knowledge/public-business/public-web')>('@/app/api/company-knowledge/public-business/public-web');
  const slogan = 'The point is that while others complain about supply chains, Fixture delivers.';
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ results: [
    { title: 'Fixture - Home', url: 'https://fixture.example/', content: slogan },
    { title: 'Industry news', url: 'https://news.example/article', content: slogan },
  ] })));
  expect(await actual('Fixture', '')).toEqual([]);
});

it('does not present a slogan or an unrelated title as a verified public activity', async () => {
  vi.mocked(searchPublicBusiness).mockResolvedValue([{ name: 'Fixture', summary: 'While others complain about supply chains, Fixture delivers.', url: 'https://fixture.example/' }]);
  vi.stubGlobal('fetch', vi.fn(async (url: URL) => url.searchParams.get('prop') === 'extracts'
    ? Response.json({ query: { pages: [] } })
    : Response.json({ query: { search: [{ title: 'Unrelated business', pageid: 42, snippet: 'Fixture is mentioned in a company report.' }] } })));
  const res = await POST(request({ publicName: 'Fixture 6795', manual: true }), { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [] });
  expect(searchPublicBusiness).toHaveBeenCalledWith('Fixture', '');
});
it('preserves the complete factual excerpt and extracts the essential business activity without the location', async () => {
  const { publicBusinessExcerpt, conciseBusinessActivity } = await import('@/lib/services/public-business-domain');
  const description = 'Fixture Inc. es una empresa estadounidense de alquiler de coches entre particulares con sede en San Francisco, California. La compañía permite a los propietarios';
  expect(publicBusinessExcerpt(description)).toBe('Fixture Inc. es una empresa estadounidense de alquiler de coches entre particulares con sede en San Francisco, California.');
  expect(conciseBusinessActivity(description)).toBe('Alquiler de coches entre particulares');
  expect(conciseBusinessActivity('Example is a peer-to-peer car rental company headquartered in San Francisco.')).toBe('Peer-to-peer car rental');
  expect(conciseBusinessActivity('Equipment rental')).toBe('Equipment rental');
});
it('recognizes a leading article or legal suffix from public results without accepting unrelated titles', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: URL) => url.searchParams.get('prop') === 'extracts'
    ? Response.json({ query: { pages: [{ pageid: 42, title: 'The Example Depot', extract: 'The Example Depot is a retailer of building materials and tools.' }] } })
    : Response.json({ query: { search: [{ title: 'The Example Depot', pageid: 42, snippet: 'A retailer of building materials.' }, { title: 'Example Depot Stadium', pageid: 21, snippet: 'The Example Depot sponsored this stadium.' }] } })));
  const res = await POST(request({ publicName: 'EXAMPLE DEPOT', manual: true }), { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [{ name: 'The Example Depot', summary: 'The Example Depot is a retailer of building materials and tools.', url: 'https://en.wikipedia.org/?curid=42' }] });
});

it('finds an abbreviated business in corroborated public source headings and text, not in a name dictionary', async () => {
  const { searchPublicBusiness: actual } = await vi.importActual<typeof import('@/app/api/company-knowledge/public-business/public-web')>('@/app/api/company-knowledge/public-business/public-web');
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ results: [
    { title: 'About us - Northwest Cedar Finance', url: 'https://cedar.example/company', content: 'Northwest Cedar Finance provides vehicle financing and leasing.' },
    { title: 'Our partners', url: 'https://partner.example/', content: 'Northwest Cedar Finance is a vehicle financing company.' },
  ] })));
  const matches = await actual('NWCEDAR FIN', '');
  expect(matches.map(match => match.name)).toEqual(['Northwest Cedar Finance']);
});
it('does not spend a search-provider credit when Wikipedia supplies a verified identity', async () => {
  vi.mocked(searchPublicBusiness).mockResolvedValue([{ name: 'Example Finance', summary: 'Provides vehicle financing', url: 'https://example.test/' }]);
  vi.stubGlobal('fetch', vi.fn(async (url: URL) => url.searchParams.get('prop') === 'extracts'
    ? Response.json({query:{pages:[{pageid:42,title:'Example Finance',extract:'Example Finance is a vehicle financing company.'}]}})
    : Response.json({query:{search:[{pageid:42,title:'Example Finance',snippet:'A lender'}]}})));
  const response = await POST(request({publicName:'Example Finance',manual:true}), {params:Promise.resolve({})});
  expect((await response.json()).candidates[0].url).toContain('wikipedia.org');
  expect(searchPublicBusiness).not.toHaveBeenCalled();
});

it('pending entity lookup does not contact Tavily even when Wikipedia finds nothing', async () => {
  vi.mocked(searchPublicBusiness).mockResolvedValue([{name:'Fixture company',summary:'Provides rentals',url:'https://example.test/'}]);
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({query:{search:[],pages:[]}})));
  const req = new NextRequest('http://localhost/api/company-knowledge/public-business?source=wikipedia', {method:'POST',body:JSON.stringify({publicName:'Fixture company',manual:true})});
  expect(await (await POST(req,{params:Promise.resolve({})})).json()).toEqual({candidates:[]});
  expect(searchPublicBusiness).not.toHaveBeenCalled();
});
it('pending entities use open data after Wikipedia, never Google or Tavily', async () => {
  vi.stubEnv('WEB_SEARCH_ENABLED','true');
  const fetchMock = vi.fn(async (url: URL) => url.hostname === 'www.wikidata.org'
    ? Response.json({search:[{id:'Q1234',label:'The Fixture Company',description:'vehicle financing company'},{id:'Q999',label:'Fixture',description:'family name'}]})
    : Response.json({query:{search:[],pages:[]}}));
  vi.stubGlobal('fetch',fetchMock);
  const req = new NextRequest('http://localhost/api/company-knowledge/public-business?source=entity',{method:'POST',body:JSON.stringify({publicName:'Fixture 6789/REF',manual:true})});
  const response = await POST(req,{params:Promise.resolve({})});
  expect(await response.json()).toEqual({candidates:[{name:'The Fixture Company',summary:'It is a vehicle financing company',url:'https://www.wikidata.org/wiki/Q1234'}]});
  expect(fetchMock.mock.calls[0]![0].hostname).toBe('en.wikipedia.org');
  expect(fetchMock.mock.calls.at(-1)![0].searchParams.get('search')).toBe('Fixture');
  expect(fetchMock.mock.calls.every(([url])=>['en.wikipedia.org','www.wikidata.org'].includes(url.hostname))).toBe(true);
  expect(searchPublicBusiness).not.toHaveBeenCalled();
});

it('GLEIF legal identity is not presented as commercial activity, and unrelated names are rejected', async () => {
  const fetchMock = vi.fn(async (url: URL) => url.hostname === 'api.gleif.org'
    ? Response.json({data:[{attributes:{value:'Fixture LLC'},relationships:{'lei-records':{data:{id:'12345678901234567890'}}}},{attributes:{value:'Unrelated'},relationships:{'lei-records':{data:{id:'12345678901234567891'}}}}]})
    : url.hostname === 'www.wikidata.org' ? Response.json({search:[]}) : Response.json({query:{search:[],pages:[]}}));
  vi.stubGlobal('fetch',fetchMock);
  const req = new NextRequest('http://localhost/api/company-knowledge/public-business?source=entity',{method:'POST',body:JSON.stringify({publicName:'Fixture',manual:true})});
  expect(await (await POST(req,{params:Promise.resolve({})})).json()).toEqual({candidates:[{name:'Fixture LLC',summary:'Legal name registered in GLEIF (LEI 12345678901234567890).',url:'https://api.gleif.org/api/v1/lei-records/12345678901234567890',identityOnly:true}],openSourcesAvailable:true});
  expect(fetchMock.mock.calls.at(-1)![0].hostname).toBe('api.gleif.org');
});

it('does not claim exhaustiveness when a public source is unavailable', async () => {
  vi.stubGlobal('fetch',vi.fn(async (url: URL) => url.hostname === 'www.wikidata.org' ? new Response(null,{status:429}) : url.hostname === 'api.gleif.org' ? Response.json({data:[]}) : Response.json({query:{search:[],pages:[]}})));
  const req = new NextRequest('http://localhost/api/company-knowledge/public-business?source=entity',{method:'POST',body:JSON.stringify({publicName:'Fixture',manual:true})});
  expect(await (await POST(req,{params:Promise.resolve({})})).json()).toEqual({candidates:[],openSourcesAvailable:false});
  expect(searchPublicBusiness).not.toHaveBeenCalled();
});

it('extracts only a corroborated DES domain for any merchant, never an INDN or a memo', () => {
  const rows = [
    { description: 'ABC DES:abcfinance.com ID:349283 INDN:SAMPLE PERSON CO' },
    { description: 'ABC DES:ABCFINANCE.COM ID:834928 INDN:ANOTHER PERSON CO' },
  ];
  expect(observedPublicBusinessDomain('ABC', rows)).toBe('abcfinance.com');
  expect(observedPublicBusinessDomain('OTHER', rows)).toBe('');
  expect(observedPublicBusinessDomain('ABC', [...rows, { description: 'ABC DES:otherfinance.com ID:349283' }])).toBe('');
  expect(observedPublicBusinessDomain('ABC', [{ description: 'ABC DES:PMT ID:349283 INDN:private.example.com' }])).toBe('');
  expect(observedPublicBusinessDomain('ABC', [{ description: 'Zelle payment to ABC for "example.com"' }])).toBe('');
});
it('traces an observed public domain through a safe HTTPS homepage redirect without sending bank data', async () => {
  vi.mocked(safeFetch).mockResolvedValueOnce(new Response(null, { status: 301, headers: { location: 'https://www.northcedarfinance.com/' } }))
    .mockResolvedValueOnce(new Response('<html><head><title>North Cedar Finance</title><meta name="description" content="North Cedar Finance provides vehicle financing."></head></html>', { headers: { 'content-type': 'text/html' } }));
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ query: { search: [] } })));
  const res = await POST(request({ publicName: 'ncfusa.com' }), { params: Promise.resolve({}) });
  expect(await res.json()).toEqual({ candidates: [{ name: 'North Cedar Finance', summary: 'North Cedar Finance provides vehicle financing.', url: 'https://www.northcedarfinance.com/' }] });
  expect(vi.mocked(safeFetch).mock.calls.map(call => call[0])).toEqual(['https://ncfusa.com/', 'https://www.northcedarfinance.com/']);
  expect(vi.mocked(safeFetch).mock.calls.every(call => call[1]?.redirect === 'manual' && !call[1]?.body && !new Headers(call[1]?.headers).has('Authorization') && !new Headers(call[1]?.headers).has('Cookie'))).toBe(true);
  expect(searchPublicBusiness).not.toHaveBeenCalled();
});
it('returns the public title as identity only when the website does not describe its activity', async () => {
  vi.mocked(safeFetch).mockResolvedValueOnce(new Response('<html><head><title>North Cedar Finance America</title></head><body><app-root></app-root></body></html>', { headers: { 'content-type': 'text/html' } }));
  vi.stubGlobal('fetch', vi.fn(async (url: URL) => url.hostname === 'www.wikidata.org' ? Response.json({ search: [] }) : Response.json({ query: { search: [] } })));
  const res = await POST(request({ publicName: 'ncfusa.com' }), { params: Promise.resolve({}) });
  const result = await res.json();
  expect(result.candidates[0]).toMatchObject({ name: 'North Cedar Finance America', identityOnly: true, url: 'https://ncfusa.com/' });
});
it.each(['http://example.com/','https://127.0.0.1/','https://example.com/?private=value','https://example.com/submit'])('does not follow unsafe or non-homepage redirects (%s)', async location => {
  vi.mocked(safeFetch).mockResolvedValueOnce(new Response(null, { status: 302, headers: { location } }));
  expect(await lookupPublicWebsite('ncfusa.com', 'en')).toBeNull();
  expect(safeFetch).toHaveBeenCalledTimes(1);
});
it('does not use arbitrary domain-like text that is a blocked or generic site', async () => {
  expect(await lookupPublicWebsite('host.internal', 'en')).toBeNull();
  expect(safeFetch).not.toHaveBeenCalled();
  vi.mocked(safeFetch).mockResolvedValueOnce(new Response('<html><head><title>Buy this domain</title></head></html>', { headers: { 'content-type': 'text/html' } }));
  expect(await lookupPublicWebsite('ncfusa.com', 'en')).toBeNull();
});
