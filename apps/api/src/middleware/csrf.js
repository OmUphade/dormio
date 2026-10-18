import { env } from '../config/env.js';

/**
 * CSRF Protection Middleware
 * For same-origin cookies (SameSite=Lax), enforces strict Origin/Referer verification
 * on state-mutating requests (POST, PUT, PATCH, DELETE).
 */
export function csrfProtection(req, res, next) {
  // Safe HTTP methods do not mutate state
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Bypass CSRF check in unit test runner if test header is present
  if (env.NODE_ENV === 'test' && req.headers['x-bypass-csrf'] === 'true') {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  const allowedOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:4000',
    'http://127.0.0.1:4000',
  ];

  if (process.env.APP_URL) {
    allowedOrigins.push(process.env.APP_URL);
  }

  // Verify origin if present
  if (origin) {
    const isAllowed = allowedOrigins.some(
      (allowed) => origin === allowed || origin.startsWith(allowed)
    );
    if (!isAllowed) {
      return res.status(403).json({
        type: 'https://dormio.in/errors/forbidden',
        title: 'Forbidden',
        status: 403,
        detail: 'Cross-Site Request Forgery (CSRF) validation failed: Origin not allowed.',
        instance: req.originalUrl,
      });
    }
    return next();
  }

  // Fallback to referer verification if origin header is omitted by browser
  if (referer) {
    const isAllowed = allowedOrigins.some((allowed) => referer.startsWith(allowed));
    if (!isAllowed) {
      return res.status(403).json({
        type: 'https://dormio.in/errors/forbidden',
        title: 'Forbidden',
        status: 403,
        detail: 'Cross-Site Request Forgery (CSRF) validation failed: Referer not allowed.',
        instance: req.originalUrl,
      });
    }
  }

  next();
}
