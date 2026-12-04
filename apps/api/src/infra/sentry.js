/**
 * @file sentry.js - Zero-dependency lightweight Sentry Store/Envelope reporter for 5xx exceptions
 * Silently no-ops unless SENTRY_DSN is configured in environment variables.
 */
import { env } from '../config/env.js';

function parseSentryDsn(dsn) {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/\//g, '');
    const publicKey = url.username;
    if (!projectId || !publicKey) return null;
    return {
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/store/`,
      authHeader: `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=dormio-api/1.0`,
    };
  } catch {
    return null;
  }
}

export async function reportException(err, context = {}) {
  if (!env.SENTRY_DSN) return;
  const parsed = parseSentryDsn(env.SENTRY_DSN);
  if (!parsed) return;

  try {
    await fetch(parsed.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': parsed.authHeader,
      },
      body: JSON.stringify({
        platform: 'node',
        level: 'error',
        environment: env.NODE_ENV,
        exception: {
          values: [
            {
              type: err.name || 'Error',
              value: err.message,
              stacktrace: {
                frames: [{ filename: context.url || 'server', function: context.method }],
              },
            },
          ],
        },
        tags: {
          requestId: context.requestId || 'unknown',
        },
      }),
      signal: AbortSignal.timeout(2500),
    });
  } catch {
    // Monitoring failures must never affect API responses
  }
}
