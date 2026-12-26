import type { ErrorEvent, EventHint, Integration, StackFrame } from '@sentry/core';

type Runtime = 'browser' | 'nodejs' | 'edge';

// Only the official hosted Sentry ingest destination, never an arbitrary host.
export function validSentryDsn(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.password || url.search || url.hash ||
        !/^[a-f0-9]{32}$/i.test(url.username) ||
        !/^o\d+\.ingest(?:\.[a-z0-9-]+)?\.sentry\.io$/.test(url.hostname) ||
        !/^\/\d+$/.test(url.pathname)) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export function sentryIngestOrigin(dsn: string | undefined): string | undefined {
  const valid = validSentryDsn(dsn);
  return valid ? new URL(valid).origin : undefined;
}

const ERROR_TYPES = new Set(['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError',
  'URIError', 'EvalError', 'AggregateError', 'AbortError', 'TimeoutError', 'PrismaClientKnownRequestError',
  'PrismaClientUnknownRequestError', 'PrismaClientInitializationError', 'PrismaClientValidationError']);

// No source text, absolute paths, URLs, variables, function arguments or arbitrary
// exception text. Keep only generated chunk location and the numeric position.
function safeFrame(frame: StackFrame): StackFrame | undefined {
  const file = frame.filename?.replace(/\\/g, '/').match(
    /(?:^|(?:^|\/)(?:_next\/static\/chunks|\.next\/server\/chunks)\/)([a-f0-9~_-]{4,80}\.js)$/i,
  );
  if (!file) return undefined;
  const safe: StackFrame = { filename: file[1] };
  if (Number.isSafeInteger(frame.lineno) && frame.lineno! >= 0) safe.lineno = frame.lineno;
  if (Number.isSafeInteger(frame.colno) && frame.colno! >= 0) safe.colno = frame.colno;
  return safe;
}

// Reconstruct the event instead of trying to blacklist every possible private
// field. No new SDK field is sent by default. Attachments bypass the event.
export function privateSentryEvent(event: ErrorEvent, hint: EventHint, runtime: Runtime): ErrorEvent | null {
  hint.attachments = [];
  if (event.type !== undefined) return null;
  const values = event.exception?.values;
  if (!values?.length) return null;
  return {
    type: undefined,
    event_id: /^[a-f0-9]{32}$/i.test(event.event_id ?? '') ? event.event_id : undefined,
    timestamp: Number.isFinite(event.timestamp) ? event.timestamp : undefined,
    platform: 'javascript',
    level: 'error',
    environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    tags: { runtime },
    exception: {
      values: values.slice(-5).map((entry) => {
        const type = ERROR_TYPES.has(entry.type ?? '') ? entry.type : 'Error';
        const frames = (entry.stacktrace?.frames ?? []).slice(-30)
          .map(safeFrame).filter((frame): frame is StackFrame => frame !== undefined);
        return {
          type,
          value: 'Account Express error (details retained locally)',
          ...(frames.length ? { stacktrace: { frames } } : {}),
        };
      }),
    },
  };
}

// Error capture only; no Session Replay, browsing history, performance spans,
// console forwarding, profiling, automatic session reports or AI/SQL payloads.
const ERROR_INTEGRATIONS = new Set([
  'InboundFilters', 'EventFilters', 'FunctionToString', 'GlobalHandlers', 'BrowserApiErrors',
  'Dedupe', 'OnUncaughtException', 'OnUnhandledRejection',
]);

export function privateSentryOptions(rawDsn: string | undefined, runtime: Runtime) {
  const dsn = validSentryDsn(rawDsn);
  return {
    dsn: dsn ?? '',
    enabled: Boolean(dsn),
    sampleRate: 1,
    tracesSampleRate: undefined,
    tracePropagationTargets: [],
    sendDefaultPii: false,
    dataCollection: {
      userInfo: false, cookies: false, httpHeaders: false, httpBodies: [],
      urlQueryParams: false, graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false }, databaseQueryData: false,
      stackFrameVariables: false, frameContextLines: 0,
    },
    enableLogs: false,
    enableMetrics: false,
    sendClientReports: false,
    integrations: (defaults: Integration[]) => defaults.filter((item) => ERROR_INTEGRATIONS.has(item.name)),
    beforeBreadcrumb: () => null,
    beforeSendTransaction: () => null,
    beforeSendLog: () => null,
    beforeSendMetric: () => null,
    beforeSend: (event: ErrorEvent, hint: EventHint) => privateSentryEvent(event, hint, runtime),
  };
}
