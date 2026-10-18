import { Router } from 'express';
import { UsersController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { checkPolicy } from '../../middleware/policies.js';
import { Subjects, Actions } from '@dormio/shared';

const router = Router();

// Profile endpoints
router.get('/me/profile', requireAuth, UsersController.getProfile);
router.put('/me/profile', requireAuth, UsersController.updateProfile);

// KYC endpoints for authenticated user
router.post(
  '/me/kyc/presign',
  requireAuth,
  checkPolicy(Actions.CREATE, Subjects.KYC),
  UsersController.presignKycUpload
);

router.post(
  '/me/kyc/submit',
  requireAuth,
  checkPolicy(Actions.CREATE, Subjects.KYC),
  UsersController.submitKyc
);

router.get('/kyc/:id/download', requireAuth, UsersController.getKycDownloadUrl);

// Admin KYC review endpoints
router.get(
  '/admin/kyc/pending',
  requireAuth,
  checkPolicy(Actions.UPDATE, Subjects.KYC),
  UsersController.getPendingKyc
);

router.post(
  '/admin/kyc/:id/review',
  requireAuth,
  checkPolicy(Actions.UPDATE, Subjects.KYC),
  UsersController.reviewKyc
);

export default router;
