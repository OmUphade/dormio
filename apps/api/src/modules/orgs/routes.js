import { Router } from 'express';
import { orgController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { CreateOrgSchema } from '@dormio/shared';

const router = Router();

router.get('/my-orgs', requireAuth, (req, res, next) => orgController.listMine(req, res, next));

router.post('/', requireAuth, validate(CreateOrgSchema), (req, res, next) =>
  orgController.create(req, res, next)
);

router.patch('/:orgId', requireAuth, (req, res, next) => orgController.update(req, res, next));

router.post('/:orgId/kyc', requireAuth, (req, res, next) =>
  orgController.submitKyc(req, res, next)
);

export default router;
