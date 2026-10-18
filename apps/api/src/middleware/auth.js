import { verifyAccessToken } from '../modules/auth/tokens.js';
import { env } from '../config/env.js';

/**
 * 3. Auth Middleware
 * Populates req.user from bearer token or session cookie.
 */
export async function auth(req, res, next) {
  let token = null;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies?.access_token) {
    token = req.cookies.access_token;
  }

  if (token) {
    try {
      const payload = await verifyAccessToken(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role || 'SEEKER',
        fullName: payload.fullName || '',
        token,
      };
    } catch {
      req.user = null;
    }
  } else if (env.NODE_ENV === 'test' && req.headers['x-user-id']) {
    // Test harness bypass for scoped unit mocks
    req.user = {
      id: req.headers['x-user-id'],
      role: req.headers['x-user-role'] || 'SEEKER',
      token: 'test-token',
    };
  } else {
    req.user = null;
  }

  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      type: 'https://dormio.in/errors/unauthorized',
      title: 'Unauthorized',
      status: 401,
      detail: 'Authentication token is required to access this resource.',
      instance: req.originalUrl,
    });
  }
  next();
}
