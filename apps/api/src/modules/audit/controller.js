import { AuditService } from './service.js';

export class AuditController {
  static async getLogs(req, res, next) {
    try {
      const { propertyId, organizationId, actorId, resourceType, limit, offset } = req.query;

      const logs = await AuditService.queryLogs({
        propertyId: propertyId || req.scope?.propertyId || null,
        organizationId: organizationId || req.scope?.organizationId || null,
        actorId: actorId || null,
        resourceType: resourceType || null,
        limit: limit ? parseInt(limit, 10) : 50,
        offset: offset ? parseInt(offset, 10) : 0,
      });

      res.status(200).json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }
}
