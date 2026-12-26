import * as Sentry from '@sentry/nextjs';

// Monitoring is best effort: an unavailable diagnostic service cannot break
// a render/error recovery path.
export function reportSentryException(error: unknown): void {
  try {
    Sentry.captureException(error);
  } catch {
    // Existing local logging and error recovery continue.
  }
}
