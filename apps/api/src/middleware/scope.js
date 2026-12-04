import { eq, and } from 'drizzle-orm';
import { db, client } from '../infra/db.js';
import { propertyMembers, orgMembers } from '../db/schema/index.js';
import { defineAbilityFor } from '../modules/auth/policies.js';
import { env } from '../config/env.js';

/**
 * 4. Scope Middleware
 * Resolves organization_id / property_id tenancy boundaries and builds CASL ability.
 */
export async function scope(req, res, next) {
  const propertyId =
    req.params?.propertyId || req.headers['x-property-id'] || req.query?.propertyId || null;

  const organizationId =
    req.params?.organizationId ||
    req.params?.orgId ||
    req.headers['x-organization-id'] ||
    req.query?.organizationId ||
    null;

  // NEVER trust client-supplied role headers outside automated unit test mode
  let propertyRole = env.NODE_ENV === 'test' ? req.headers['x-property-role'] || null : null;
  let orgRole = env.NODE_ENV === 'test' ? req.headers['x-org-role'] || null : null;

  // If user is authenticated and tenancy scope is requested, resolve roles from DB
  if (req.user?.id) {
    try {
      if (propertyId && !propertyRole) {
        const [pMember] = await db
          .select()
          .from(propertyMembers)
          .where(
            and(
              eq(propertyMembers.propertyId, propertyId),
              eq(propertyMembers.userId, req.user.id),
              eq(propertyMembers.status, 'ACTIVE')
            )
          )
          .limit(1);

        if (pMember) {
          propertyRole = pMember.role;
        }
      }

      if (organizationId && !orgRole) {
        const [oMember] = await db
          .select()
          .from(orgMembers)
          .where(
            and(eq(orgMembers.organizationId, organizationId), eq(orgMembers.userId, req.user.id))
          )
          .limit(1);

        if (oMember) {
          orgRole = oMember.role;
        }
      }
    } catch {
      // In offline/mock test environments, fallback silently to headers/null
    }
  }

  req.scope = {
    propertyId,
    organizationId,
    propertyRole,
    orgRole,
  };

  // Build CASL ability for the request context
  req.ability = defineAbilityFor(req.user, req.scope);

  next();
}

/**
 * Require active property scope
 */
export function requirePropertyScope(req, res, next) {
  if (!req.scope?.propertyId) {
    return res.status(400).json({
      type: 'https://dormio.in/errors/missing-scope',
      title: 'Bad Request',
      status: 400,
      detail: 'Property ID scope is required for this operation.',
      instance: req.originalUrl,
    });
  }
  next();
}

/**
 * Require active organization scope
 */
export function requireOrgScope(req, res, next) {
  if (!req.scope?.organizationId) {
    return res.status(400).json({
      type: 'https://dormio.in/errors/missing-scope',
      title: 'Bad Request',
      status: 400,
      detail: 'Organization ID scope is required for this operation.',
      instance: req.originalUrl,
    });
  }
  next();
}

/**
 * Helper to execute database operations with Postgres RLS session variables
 * Uses SET LOCAL inside a transaction for multi-tenant isolation
 */
export async function withTenantScope({ propertyId, organizationId, userId }, callback) {
  return client.begin(async (sql) => {
    if (propertyId) {
      await sql`SELECT set_config('app.property_id', ${propertyId}, true);`;
    }
    if (organizationId) {
      await sql`SELECT set_config('app.organization_id', ${organizationId}, true);`;
    }
    if (userId) {
      await sql`SELECT set_config('app.user_id', ${userId}, true);`;
    }
    return callback(sql);
  });
}
