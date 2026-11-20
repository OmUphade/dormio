import { Router } from 'express';
import { reviewsController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  CreateStayReviewSchema,
  CreateMessReviewSchema,
  CreateReviewReplySchema,
} from '@dormio/shared';

const router = Router();

// Create Verified Stay Review
router.post('/stay', requireAuth, validate(CreateStayReviewSchema), (req, res, next) =>
  reviewsController.createStayReview(req, res, next)
);

// Create Verified Mess Review
router.post('/mess', requireAuth, validate(CreateMessReviewSchema), (req, res, next) =>
  reviewsController.createMessReview(req, res, next)
);

// Owner Reply to Review
router.post('/:reviewId/reply', requireAuth, validate(CreateReviewReplySchema), (req, res, next) =>
  reviewsController.createReply(req, res, next)
);

// Public / Resident: Get Property Reviews
router.get('/property/:propertyId', (req, res, next) =>
  reviewsController.getPropertyReviews(req, res, next)
);

// Trust Score and Badges
router.get('/trust-score/:propertyId', (req, res, next) =>
  reviewsController.getTrustScore(req, res, next)
);

// Helpful Vote
router.post('/:reviewId/helpful', requireAuth, (req, res, next) =>
  reviewsController.voteHelpful(req, res, next)
);

export const reviewsRoutes = router;
