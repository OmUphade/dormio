import { Router } from 'express';
import { propertyController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import { CreatePropertySchema } from '@dormio/shared';

const router = Router();

router.get('/my-properties', requireAuth, (req, res, next) =>
  propertyController.listMine(req, res, next)
);

router.post('/', requireAuth, validate(CreatePropertySchema), (req, res, next) =>
  propertyController.create(req, res, next)
);

router.get('/:propertyId', requireAuth, scope, (req, res, next) =>
  propertyController.getOne(req, res, next)
);

router.patch('/:propertyId', requireAuth, scope, policies('update', 'Property'), (req, res, next) =>
  propertyController.update(req, res, next)
);

router.patch(
  '/:propertyId/features',
  requireAuth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => propertyController.updateFeatures(req, res, next)
);

router.post(
  '/:propertyId/confirm-freshness',
  requireAuth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => propertyController.confirmFreshness(req, res, next)
);

export default router;
