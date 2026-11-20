/**
 * @file routes.js - Analytics & Reports routes
 */

import { Router } from 'express';
import { analyticsController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { GuardianOutpassDecisionSchema } from '@dormio/shared';

const router = Router();

// 12.1 Owner Dashboard
router.get('/owner', requireAuth, (req, res, next) =>
  analyticsController.getOwnerDashboard(req, res, next)
);

// 12.2 Warden / Manager Dashboard
router.get('/warden', requireAuth, (req, res, next) =>
  analyticsController.getWardenDashboard(req, res, next)
);

// 12.3 Institution Dashboard
router.get('/institution', requireAuth, (req, res, next) =>
  analyticsController.getInstitutionDashboard(req, res, next)
);

// 12.4 Platform Admin Dashboard
router.get('/platform-admin', requireAuth, (req, res, next) =>
  analyticsController.getPlatformAdminDashboard(req, res, next)
);

// 12.5 Guardian Portal
router.get('/guardian', requireAuth, (req, res, next) =>
  analyticsController.getGuardianPortal(req, res, next)
);

// 12.5 Guardian Outpass Decision (Approve / Reject)
router.post(
  '/guardian/outpass-decision',
  requireAuth,
  validate(GuardianOutpassDecisionSchema),
  (req, res, next) => analyticsController.decideGuardianOutpass(req, res, next)
);

// 12.6 Report Exports (CSV / PDF)
router.get('/export', requireAuth, (req, res, next) =>
  analyticsController.exportReport(req, res, next)
);

export const analyticsRoutes = router;
