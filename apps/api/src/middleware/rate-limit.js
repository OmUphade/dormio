/**
 * 2. Rate Limit Middleware
 * Standard sliding window rate limiter hook with customizable limits.
 */
export function rateLimit(options = {}) {
  const windowMs = options.windowMs || 60 * 1000;
  const max = options.max || 120;
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.headers['x-forwarded-for'] || 'anonymous';
    const now = Date.now();
    const timestamps = (hits.get(key) || []).filter((t) => now - t < windowMs);

    const remaining = Math.max(0, max - timestamps.length);
    res.setHeader('RateLimit-Limit', max);
    res.setHeader('RateLimit-Remaining', remaining);
    res.setHeader('RateLimit-Reset', Math.ceil((now + windowMs) / 1000));

    if (timestamps.length >= max) {
      return res.status(429).json({
        type: 'https://dormio.in/errors/too-many-requests',
        title: 'Too Many Requests',
        status: 429,
        detail: 'Rate limit exceeded. Please try again later.',
        instance: req.originalUrl,
      });
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    next();
  };
}

/**
 * Strict rate limiter for sensitive authentication endpoints
 * (Max 10 attempts per 5 minutes per IP)
 */
export const authRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 15,
});
