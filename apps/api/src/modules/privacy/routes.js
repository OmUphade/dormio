/**
 * @file routes.js - DPDP Compliance API Router (/api/v1/privacy)
 */
import { Router } from 'express';
import { privacyController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { checkPolicy } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import {
  Actions,
  Subjects,
  DpdpConsentUpdateSchema,
  DpdpDeletionRequestSchema,
} from '@dormio/shared';

const router = Router();

router.get('/retention-policy', (req, res) => privacyController.getRetentionPolicy(req, res));

router.get('/consents', requireAuth, (req, res, next) =>
  privacyController.getConsents(req, res, next)
);
router.post('/consents', requireAuth, validate(DpdpConsentUpdateSchema), (req, res, next) =>
  privacyController.updateConsents(req, res, next)
);

router.get('/export', requireAuth, (req, res, next) =>
  privacyController.exportData(req, res, next)
);

router.post('/delete-request', requireAuth, validate(DpdpDeletionRequestSchema), (req, res, next) =>
  privacyController.requestErasure(req, res, next)
);

router.post(
  '/retention/run',
  requireAuth,
  checkPolicy(Actions.MANAGE, Subjects.ALL),
  (req, res, next) => privacyController.runRetention(req, res, next)
);

export const privacyRoutes = router;
