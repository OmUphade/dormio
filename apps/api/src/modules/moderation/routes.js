import { Router } from 'express';
import { moderationController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import { CreateModerationReportSchema, ResolveModerationReportSchema } from '@dormio/shared';

const router = Router();

// Platform admin only endpoints
router.get('/kyc', requireAuth, policies('manage', 'all'), (req, res, next) =>
  moderationController.getPendingKyc(req, res, next)
);

router.post('/kyc/:orgId/review', requireAuth, policies('manage', 'all'), (req, res, next) =>
  moderationController.reviewKyc(req, res, next)
);

router.get('/listings', requireAuth, policies('manage', 'all'), (req, res, next) =>
  moderationController.getPendingListings(req, res, next)
);

router.post(
  '/listings/:listingId/review',
  requireAuth,
  policies('manage', 'all'),
  (req, res, next) => moderationController.reviewListing(req, res, next)
);

// Reports Queue & Submissions
router.post('/reports', requireAuth, validate(CreateModerationReportSchema), (req, res, next) =>
  moderationController.createReport(req, res, next)
);

router.get('/reports', requireAuth, policies('manage', 'all'), (req, res, next) =>
  moderationController.getReports(req, res, next)
);

router.patch(
  '/reports/:id/resolve',
  requireAuth,
  policies('manage', 'all'),
  validate(ResolveModerationReportSchema),
  (req, res, next) => moderationController.resolveReport(req, res, next)
);

export default router;
