import { Router } from 'express';
import { moderationController } from './controller.js';
import { auth } from '../../middleware/auth.js';
import { policies } from '../../middleware/policies.js';

const router = Router();

// Platform admin only endpoints
router.get('/kyc', auth, policies('manage', 'all'), (req, res, next) =>
  moderationController.getPendingKyc(req, res, next)
);

router.post('/kyc/:orgId/review', auth, policies('manage', 'all'), (req, res, next) =>
  moderationController.reviewKyc(req, res, next)
);

router.get('/listings', auth, policies('manage', 'all'), (req, res, next) =>
  moderationController.getPendingListings(req, res, next)
);

router.post('/listings/:listingId/review', auth, policies('manage', 'all'), (req, res, next) =>
  moderationController.reviewListing(req, res, next)
);

export default router;
