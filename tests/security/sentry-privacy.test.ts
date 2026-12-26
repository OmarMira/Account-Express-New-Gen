import { describe, expect, it } from 'vitest';
import type { ErrorEvent, EventHint, Integration } from '@sentry/core';
import { privateSentryEvent, privateSentryOptions, sentryIngestOrigin, validSentryDsn } from '@/lib/sentry-privacy';

const DSN = 'https://' + 'a'.repeat(32) + '@o123.ingest.us.sentry.io/456';

describe('Sentry: privacy by construction', () => {
  it('rejects absent, non-HTTPS, arbitrary, disguised and credential-bearing destinations', () => {
    for (const bad of [undefined, '', DSN.replace('https:', 'http:'), DSN.replace('sentry.io', 'sentry.io.invalid'),
      DSN.replace('@', ':secret@'), DSN + '?private=1', DSN + '#fragment', DSN.replace('/456', ':444/456')]) {
      expect(validSentryDsn(bad)).toBeUndefined();
      expect(privateSentryOptions(bad, 'nodejs').enabled).toBe(false);
      expect(sentryIngestOrigin(bad)).toBeUndefined();
    }
    expect(validSentryDsn(DSN)).toBe(DSN);
    expect(sentryIngestOrigin(DSN)).toBe('https://o123.ingest.us.sentry.io');
  });
  it('captures all eligible errors, not replay, trace, user session, payload or logs', () => {
    const options = privateSentryOptions(DSN, 'browser');
    expect(options.enabled).toBe(true);
    expect(options.sampleRate).toBe(1);
    expect(options.tracesSampleRate).toBeUndefined();
    expect(options.tracePropagationTargets).toEqual([]);
    expect(options.enableLogs).toBe(false);
    expect(options.enableMetrics).toBe(false);
    expect(options.sendClientReports).toBe(false);
    const defaults = ['GlobalHandlers', 'Replay', 'BrowserSession', 'Breadcrumbs', 'BrowserTracing', 'Http',
      'Prisma', 'LocalVariables', 'OnUncaughtException', 'UnexpectedFutureIntegration'].map(name => ({ name }) as Integration);
    expect(options.integrations(defaults).map(x => x.name)).toEqual(['GlobalHandlers', 'OnUncaughtException']);
    expect(options.beforeSendTransaction()).toBeNull();
    expect(options.beforeSendLog()).toBeNull();
    expect(options.beforeSendMetric()).toBeNull();
  });
  it.each(['browser', 'nodejs', 'edge'] as const)('only sends allowed diagnostics (%s)', (runtime) => {
    const privateText = 'PRIVATE_BANK_DATA_1234';
    const event: ErrorEvent = {
      type: undefined, event_id: 'b'.repeat(32), timestamp: 123,
      message: privateText, request: { url: privateText, data: privateText, cookies: { session: privateText } },
      user: { email: privateText, ip_address: privateText },
      breadcrumbs: [{ message: privateText }], extra: { privateText }, tags: { secret: privateText },
      transaction: privateText, server_name: privateText, release: privateText,
      exception: { values: [{ type: 'TypeError', value: privateText, stacktrace: { frames: [
        { filename: 'C:/Users/' + privateText + '/file.ts', vars: { privateText } },
        { filename: 'https://private.example/_next/static/chunks/abc123.js',
          context_line: privateText, function: privateText, lineno: 42, colno: 3, vars: { privateText } },
      ] } }] },
    };
    const hint: EventHint = { attachments: [{ filename: 'private.txt', data: privateText }] };
    const safe = privateSentryEvent(event, hint, runtime);
    expect(JSON.stringify(safe)).not.toContain(privateText);
    expect(JSON.stringify(safe)).not.toContain('private.example');
    expect(hint.attachments).toEqual([]);
    expect(safe?.tags).toEqual({ runtime });
    expect(safe?.exception?.values?.[0]?.stacktrace?.frames).toEqual([{ filename: 'abc123.js', lineno: 42, colno: 3 }]);
    expect(safe?.exception?.values?.[0]?.type).toBe('TypeError');
    expect(safe?.request).toBeUndefined();
  });
  it('drops messages and non-error event types', () => {
    expect(privateSentryEvent({ type: undefined, message: 'private' }, {}, 'browser')).toBeNull();
    expect(privateSentryEvent({ type: 'transaction' } as unknown as ErrorEvent, {}, 'nodejs')).toBeNull();
  });
});

it('network transport strips all extra envelope types and header data and never follows redirects', async () => {
  const { privateSentryTransport } = await import('@/lib/sentry-transport');
  const origin = sentryIngestOrigin(DSN)!;
  const { createTransport } = await import('@sentry/core');
  const { vi } = await import('vitest');
  const fetchMock = vi.fn<typeof fetch>(async () => new Response('', { status: 200 }));
  const original = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    const transport = privateSentryTransport(DSN, 'nodejs', createTransport)({
      url: origin + '/api/456/envelope/?sentry_key=' + 'a'.repeat(32),
      recordDroppedEvent: vi.fn(),
    });
    const eventId = 'c'.repeat(32);
    const { send } = transport;
    await send([{ event_id: eventId, sent_at: 'now', dsn: DSN, trace: { transaction: 'SECRET_TRANSACTION' } },
      [[{ type: 'event' }, { event_id: eventId, exception: { values: [{ type: 'Error', value: 'PRIVATE_BANK_DATA' }] } }],
       [{ type: 'attachment', length: 14, filename: 'private.pdf' }, 'SECRET_PAYLOAD']]] as unknown as Parameters<typeof send>[0]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(init?.redirect).toBe('error');
    expect(init?.credentials).toBe('omit');
    expect(init?.referrerPolicy).toBe('no-referrer');
    expect(String(init?.body)).not.toMatch(/PRIVATE_BANK_DATA|SECRET_TRANSACTION|SECRET_PAYLOAD|private.pdf/);
    expect(String(init?.body)).toContain('Account Express error');
    await send([{ sent_at: 'now' }, [[{ type: 'session' }, { sid: 'SECRET_SESSION' }]]] as unknown as Parameters<typeof send>[0]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const blocked = privateSentryTransport(DSN, 'nodejs', createTransport)({ url: 'https://example.invalid/api/456/envelope/', recordDroppedEvent: vi.fn() });
    await blocked.send([{ event_id: eventId, sent_at: 'now' }, [[{ type: 'event' }, { event_id: eventId, exception: { values: [{ type: 'Error' }] } }]]]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  } finally {
    globalThis.fetch = original;
  }
});

it('actual SDK sends a sanitized error through the guarded transport', async () => {
  const Sentry = await import('@sentry/node');
  const { privateSentryTransport } = await import('@/lib/sentry-transport');
  const { vi } = await import('vitest');
  const fetchMock = vi.fn<typeof fetch>(async () => new Response('', { status: 200 }));
  const original = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    Sentry.init({ ...privateSentryOptions(DSN, 'nodejs'), transport: privateSentryTransport(DSN, 'nodejs', Sentry.createTransport) });
    Sentry.withScope((scope) => {
      scope.setUser({ email: 'PRIVATE_TEST_EMAIL@example.invalid' });
      scope.setExtra('secret', 'PRIVATE_TEST_TOKEN');
      scope.addAttachment({ filename: 'private.txt', data: 'PRIVATE_TEST_ATTACHMENT' });
      Sentry.captureException(new TypeError('PRIVATE_TEST_BANK_DESCRIPTION'));
    });
    expect(await Sentry.flush(3000)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(String(init?.body)).not.toMatch(/PRIVATE_TEST|private.txt/);
    expect(String(init?.body)).toContain('TypeError');
    expect(String(init?.body)).toContain('Account Express error');
  } finally {
    await Sentry.close(1000);
    globalThis.fetch = original;
  }
});

it('CSP permits only the configured Sentry ingest origin, never all of Sentry or arbitrary sites', async () => {
  const { proxy } = await import('@/proxy');
  const { NextRequest } = await import('next/server');
  const { vi } = await import('vitest');
  try {
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', DSN);
    vi.stubEnv('CSP_SOURCES', '');
    const response = await proxy(new NextRequest('http://localhost:3000/login'));
    const connect = response.headers.get('Content-Security-Policy')?.split('; ').find(x => x.startsWith('connect-src'));
    expect(connect).toBe("connect-src 'self' https://o123.ingest.us.sentry.io");
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', DSN.replace('sentry.io', 'attacker.invalid'));
    const denied = await proxy(new NextRequest('http://localhost:3000/login'));
    expect(denied.headers.get('Content-Security-Policy')?.split('; ').find(x => x.startsWith('connect-src'))).toBe("connect-src 'self'");
  } finally {
    vi.unstubAllEnvs();
  }
});
