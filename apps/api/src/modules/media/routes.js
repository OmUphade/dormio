import { Router } from 'express';
import { mediaController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';

const router = Router({ mergeParams: true });

router.get('/:listingId', (req, res, next) => mediaController.listMedia(req, res, next));

router.post(
  '/:propertyId/:listingId/upload-url',
  requireAuth,
  scope,
  policies('update', 'Listing'),
  (req, res, next) => mediaController.getPresignedUpload(req, res, next)
);

router.post(
  '/:propertyId/:listingId/reorder',
  requireAuth,
  scope,
  policies('update', 'Listing'),
  (req, res, next) => mediaController.reorderMedia(req, res, next)
);

router.delete(
  '/:propertyId/:listingId/:mediaId',
  requireAuth,
  scope,
  policies('update', 'Listing'),
  (req, res, next) => mediaController.deleteMedia(req, res, next)
);

export default router;
