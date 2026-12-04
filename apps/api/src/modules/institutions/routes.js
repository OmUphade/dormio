import { Router } from 'express';
import { institutionController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';

const router = Router({ mergeParams: true });

router.patch(
  '/:propertyId/visibility',
  requireAuth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => institutionController.setVisibility(req, res, next)
);

router.post(
  '/:propertyId/bulk-import',
  requireAuth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => institutionController.bulkImport(req, res, next)
);

router.get('/:propertyId/allotments', requireAuth, scope, (req, res, next) =>
  institutionController.getAllotments(req, res, next)
);

export default router;
