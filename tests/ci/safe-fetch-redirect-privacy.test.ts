import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import dns from 'node:dns';
import https from 'node:https';
import http from 'node:http';
import { Readable } from 'node:stream';
import { safeFetch } from '@/lib/security/safe-fetch';

const start = 'https://provider.example.test/v1/chat';
const fakeHeaders = { Authorization: 'Bearer synthetic-test-token', 'Content-Type': 'application/json' };
const fakeBody = JSON.stringify({ message: 'synthetic transaction details' });

function mockRequests(location: string, status = 307) {
  let hop = 0;
  return vi.spyOn(https, 'request').mockImplementation(((_url: URL, _options: unknown, callback: (response: unknown) => void) => {
    hop++;
    const response = Object.assign(Readable.from([Buffer.from('fixture')]), {
      statusCode: hop === 1 ? status : 200,
      statusMessage: hop === 1 ? 'Redirect' : 'OK',
      headers: hop === 1 ? { location } : {},
    });
    callback(response);
    return { on: vi.fn(), write: vi.fn(), end: vi.fn() } as unknown as https.ClientRequest;
  }) as unknown as typeof https.request);
}

beforeEach(() => {
  vi.spyOn(dns.promises, 'lookup').mockResolvedValue([{ address: '93.184.216.34', family: 4 }] as never);
});
afterEach(() => vi.restoreAllMocks());

describe('safeFetch confidential request redirects', () => {
  it.each([
    'https://other.example.test/v1/chat',
    'https://provider.example.test:8443/v1/chat',
    'http://provider.example.test/v1/chat',
  ])('never forwards a request with private data across origins (%s)', async destination => {
    const request = mockRequests(destination);
    const unsafeTransport = vi.spyOn(http, 'request').mockImplementation(() => { throw new Error('unexpected HTTP'); });
    await expect(safeFetch(start, { method: 'POST', headers: fakeHeaders, body: fakeBody })).rejects.toThrow(/Redirección externa bloqueada/);
    expect(request).toHaveBeenCalledTimes(1);
    expect(unsafeTransport).not.toHaveBeenCalled();
  });

  it.each([
    { headers: { 'x-api-key': 'fixture-only' } },
    { headers: { Cookie: 'session=fixture-only' } },
    { method: 'POST', body: fakeBody },
  ])('protects custom headers, cookies and sensitive body independently', async options => {
    const request = mockRequests('https://other.example.test/next');
    await expect(safeFetch(start, options)).rejects.toThrow(/Redirección externa bloqueada/);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('protects request URLs carrying query parameters', async () => {
    const request = mockRequests('https://other.example.test/next');
    await expect(safeFetch(start + '?reference=synthetic')).rejects.toThrow(/Redirección externa bloqueada/);
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('preserves an authenticated redirect within the same origin', async () => {
    const request = mockRequests('/v2/chat');
    const response = await safeFetch(start, { method: 'POST', headers: fakeHeaders, body: fakeBody });
    expect(response.status).toBe(200);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][1]).toMatchObject({ method: 'POST', headers: fakeHeaders });
  });

  it('allows a public bare read to redirect but still validates both DNS destinations', async () => {
    const request = mockRequests('https://other.example.test/next', 302);
    expect((await safeFetch(start)).status).toBe(200);
    expect(request).toHaveBeenCalledTimes(2);
    expect(dns.promises.lookup).toHaveBeenCalledTimes(2);
  });

  it('continues to reject public reads redirected to a private IP', async () => {
    const request = mockRequests('http://127.0.0.1/blocked', 302);
    await expect(safeFetch(start)).rejects.toThrow(/private/);
    expect(request).toHaveBeenCalledTimes(1);
  });
});
