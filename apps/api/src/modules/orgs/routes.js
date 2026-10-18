import { Router } from 'express';
import { orgController } from './controller.js';
import { auth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { CreateOrgSchema } from '@dormio/shared';

const router = Router();

router.get('/my-orgs', auth, (req, res, next) => orgController.listMine(req, res, next));

router.post('/', auth, validate(CreateOrgSchema), (req, res, next) =>
  orgController.create(req, res, next)
);

router.patch('/:orgId', auth, (req, res, next) => orgController.update(req, res, next));

router.post('/:orgId/kyc', auth, (req, res, next) => orgController.submitKyc(req, res, next));

export default router;
