import { Router } from 'express';
import { AuthController } from './controller.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import {
  signupSchema,
  loginSchema,
  verifyEmailRequestSchema,
  verifyEmailConfirmSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
} from './schemas.js';

const router = Router();

// Public auth actions
router.post('/signup', validate(signupSchema), AuthController.signup);
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', AuthController.logout);

// Email verification
router.post(
  '/verify-email/request',
  validate(verifyEmailRequestSchema),
  AuthController.requestEmailVerification
);
router.post(
  '/verify-email/confirm',
  validate(verifyEmailConfirmSchema),
  AuthController.confirmEmailVerification
);

// Password reset
router.post(
  '/password-reset/request',
  validate(passwordResetRequestSchema),
  AuthController.requestPasswordReset
);
router.post(
  '/password-reset/confirm',
  validate(passwordResetConfirmSchema),
  AuthController.confirmPasswordReset
);

// Authenticated user profile/membership view
router.get('/me', requireAuth, AuthController.me);

export default router;
