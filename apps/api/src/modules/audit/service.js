import { eq, and, desc } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { auditLogs } from '../../db/schema/index.js';
import { logger } from '../../infra/logger.js';

export class AuditService {
  /**
   * Append an audit log entry
   */
  static async log({
    actorId = null,
    organizationId = null,
    propertyId = null,
    action,
    resourceType,
    resourceId = null,
    ipAddress = null,
    userAgent = null,
    metadata = {},
  }) {
    try {
      const [entry] = await db
        .insert(auditLogs)
        .values({
          actorId,
          organizationId,
          propertyId,
          action,
          resourceType,
          resourceId: resourceId ? String(resourceId) : null,
          ipAddress,
          userAgent,
          metadata,
        })
        .returning();

      logger.info(
        { action, resourceType, resourceId, actorId, propertyId },
        `Audit Log: ${action} on ${resourceType}`
      );

      return entry;
    } catch (err) {
      logger.error({ error: err.message }, 'Failed to write audit log entry');
      return null;
    }
  }

  /**
   * Log an action directly using an Express request context
   */
  static async logFromRequest(req, { action, resourceType, resourceId = null, metadata = {} }) {
    return this.log({
      actorId: req.user?.id || null,
      organizationId: req.scope?.organizationId || null,
      propertyId: req.scope?.propertyId || null,
      action,
      resourceType,
      resourceId,
      ipAddress: req.ip || req.headers['x-forwarded-for'] || null,
      userAgent: req.headers['user-agent'] || null,
      metadata,
    });
  }

  /**
   * Query audit logs with tenancy filters
   */
  static async queryLogs({
    organizationId,
    propertyId,
    actorId,
    resourceType,
    limit = 50,
    offset = 0,
  }) {
    const conditions = [];

    if (organizationId) conditions.push(eq(auditLogs.organizationId, organizationId));
    if (propertyId) conditions.push(eq(auditLogs.propertyId, propertyId));
    if (actorId) conditions.push(eq(auditLogs.actorId, actorId));
    if (resourceType) conditions.push(eq(auditLogs.resourceType, resourceType));

    const query = db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    if (conditions.length > 0) {
      return query.where(and(...conditions));
    }

    return query;
  }
}
