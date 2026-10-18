import { defineAbilityFor } from '../modules/auth/policies.js';

/**
 * 5. Policies Middleware
 * CASL-powered authorization check.
 * Verifies whether the active user ability has permission to perform action on subject.
 *
 * @param {string} action - CASL action (manage, create, read, update, delete)
 * @param {string} subject - CASL subject (Property, Listing, Booking, Payment, Gate, etc.)
 */
export function checkPolicy(action, subject) {
  return (req, res, next) => {
    const ability = req.ability || defineAbilityFor(req.user, req.scope);

    if (!ability.can(action, subject)) {
      return res.status(403).json({
        type: 'https://dormio.in/errors/forbidden',
        title: 'Forbidden',
        status: 403,
        detail: `Permission denied: You are not authorized to ${action} ${subject}.`,
        instance: req.originalUrl,
      });
    }

    next();
  };
}

export const policies = checkPolicy;
export default checkPolicy;
