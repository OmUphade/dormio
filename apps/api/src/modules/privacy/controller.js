/**
 * @file controller.js - DPDP Act 2023 Compliance Endpoints
 */
import { privacyService } from './service.js';
import { runRetentionCleanup } from './retention.js';

export const privacyController = {
  getRetentionPolicy(_req, res) {
    return res.status(200).json({ schedule: privacyService.getRetentionSchedule() });
  },

  async getConsents(req, res, next) {
    try {
      const consents = await privacyService.getConsents(req.user.id);
      return res.status(200).json({ consents });
    } catch (err) {
      return next(err);
    }
  },

  async updateConsents(req, res, next) {
    try {
      const consents = await privacyService.updateConsents(req.user.id, req.body, req.ip);
      return res.status(200).json({ success: true, consents });
    } catch (err) {
      return next(err);
    }
  },

  async exportData(req, res, next) {
    try {
      const bundle = await privacyService.exportUserData(req.user.id);
      res.setHeader('Content-Disposition', 'attachment; filename="dormio-dpdp-export.json"');
      return res.status(200).json(bundle);
    } catch (err) {
      return next(err);
    }
  },

  async requestErasure(req, res, next) {
    try {
      const result = await privacyService.requestAndEraseAccount(req.user.id, req.body, req.ip);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },

  async runRetention(_req, res, next) {
    try {
      const result = await runRetentionCleanup();
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },
};
