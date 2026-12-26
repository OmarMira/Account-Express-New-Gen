import * as Sentry from '@sentry/nextjs';
import { privateSentryOptions } from './lib/sentry-privacy';
import { privateSentryTransport } from './lib/sentry-transport';

try {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  Sentry.init({ ...privateSentryOptions(dsn, 'browser'), transport: privateSentryTransport(dsn, 'browser', (options, request) => Sentry.createTransport(options, request)) });
} catch {
  // Diagnostics must never prevent the application from loading.
}
