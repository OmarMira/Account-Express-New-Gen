import type { BaseTransportOptions, Envelope, ErrorEvent, EventEnvelope, Transport } from '@sentry/core';
import { privateSentryEvent, sentryIngestOrigin } from './sentry-privacy';

type Runtime = 'browser' | 'nodejs' | 'edge';

// Enforce the same allowlist at the network boundary, even if a later SDK
// integration adds an attachment, session, replay, span or new envelope type.
export function privateSentryTransport(dsn: string | undefined, runtime: Runtime, createTransport: typeof import('@sentry/core').createTransport) {
  return (options: BaseTransportOptions): Transport => {
    const origin = sentryIngestOrigin(dsn);
    const target = new URL(options.url);
    const allowed = Boolean(origin && target.origin === origin && /^\/api\/\d+\/envelope\/$/.test(target.pathname));
    const transport = createTransport(options, async ({ body }) => {
      if (!allowed) return { statusCode: 400 };
      const response = await fetch(target.toString(), {
        method: 'POST',
        body: typeof body === 'string' ? body : new Uint8Array(body),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      return {
        statusCode: response.status,
        headers: {
          'x-sentry-rate-limits': response.headers.get('x-sentry-rate-limits'),
          'retry-after': response.headers.get('retry-after'),
        },
      };
    });
    return {
      send(envelope: Envelope) {
        if (!allowed) return Promise.resolve({ statusCode: 400 });
        const items: EventEnvelope[1] = [];
        for (const [header, payload] of envelope[1]) {
          if (header.type !== 'event' || !payload || typeof payload !== 'object') continue;
          const event = privateSentryEvent(payload as ErrorEvent, {}, runtime);
          if (event?.event_id) items.push([{ type: 'event' }, event]);
        }
        if (!items.length) return Promise.resolve({ statusCode: 200 });
        const event = items[0][1] as ErrorEvent;
        return transport.send([{ event_id: event.event_id!, sent_at: new Date().toISOString() }, items]);
      },
      flush: (timeout) => transport.flush(timeout),
    };
  };
}
