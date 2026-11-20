/**
 * @file controller.js - Analytics & Dashboard Controller
 */

import { analyticsService } from './service.js';
import { ExportFormat } from '@dormio/shared';

export class AnalyticsController {
  async getOwnerDashboard(req, res, next) {
    try {
      const propertyId = req.query.propertyId || req.propertyId;
      if (!propertyId) {
        return res.status(400).json({ error: 'propertyId is required' });
      }
      const data = await analyticsService.getOwnerDashboard(propertyId);
      return res.status(200).json(data);
    } catch (err) {
      return next(err);
    }
  }

  async getWardenDashboard(req, res, next) {
    try {
      const propertyId = req.query.propertyId || req.propertyId;
      if (!propertyId) {
        return res.status(400).json({ error: 'propertyId is required' });
      }
      const data = await analyticsService.getWardenDashboard(propertyId);
      return res.status(200).json(data);
    } catch (err) {
      return next(err);
    }
  }

  async getInstitutionDashboard(req, res, next) {
    try {
      const institutionId = req.query.institutionId || req.orgId || 'demo-inst-id';
      const data = await analyticsService.getInstitutionDashboard(institutionId);
      return res.status(200).json(data);
    } catch (err) {
      return next(err);
    }
  }

  async getPlatformAdminDashboard(req, res, next) {
    try {
      const data = await analyticsService.getPlatformAdminDashboard();
      return res.status(200).json(data);
    } catch (err) {
      return next(err);
    }
  }

  async getGuardianPortal(req, res, next) {
    try {
      const guardianUserId = req.user?.id || 'demo-guardian';
      const data = await analyticsService.getGuardianPortal(guardianUserId);
      return res.status(200).json(data);
    } catch (err) {
      return next(err);
    }
  }

  async decideGuardianOutpass(req, res, next) {
    try {
      const guardianUserId = req.user?.id || 'demo-guardian';
      const { outpassId, decision, note } = req.body;
      const result = await analyticsService.processGuardianOutpass(guardianUserId, {
        outpassId,
        decision,
        note,
      });
      return res.status(200).json({ success: true, outpass: result });
    } catch (err) {
      return next(err);
    }
  }

  async exportReport(req, res, next) {
    try {
      const { type, format = ExportFormat.CSV, propertyId, startDate, endDate } = req.query;
      if (!type) {
        return res.status(400).json({ error: 'type is required' });
      }

      const report = await analyticsService.exportReport(type, format, propertyId, {
        startDate,
        endDate,
      });

      res.setHeader('Content-Type', report.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${report.filename}"`);
      return res.status(200).send(report.content);
    } catch (err) {
      return next(err);
    }
  }
}

export const analyticsController = new AnalyticsController();
