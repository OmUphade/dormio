import { logger } from '../infra/logger.js';
import { env } from '../config/env.js';
import { reportException } from '../infra/sentry.js';

/**
 * Central Error Handler Middleware
 * RFC 7807 compliant problem details error responses with Pino logging.
 */
export function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const requestId = req.id || 'unknown';

  logger.error(
    {
      err,
      requestId,
      method: req.method,
      url: req.originalUrl,
      status,
    },
    'API Request Error'
  );

  if (status >= 500) {
    reportException(err, {
      requestId,
      method: req.method,
      url: req.originalUrl,
    });
  }

  const detail =
    status >= 500 && env.NODE_ENV === 'production'
      ? 'An internal server error occurred. Reference requestId for support.'
      : err.message || 'An unexpected error occurred processing your request.';

  res.status(status).json({
    type: err.type || 'https://dormio.in/errors/internal-server-error',
    title: err.title || (status === 500 ? 'Internal Server Error' : 'Request Error'),
    status,
    detail,
    instance: req.originalUrl,
    requestId,
  });
}
