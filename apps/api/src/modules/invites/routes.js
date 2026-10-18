import { Router } from 'express';
import { InvitesController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { checkPolicy } from '../../middleware/policies.js';
import { Subjects, Actions } from '@dormio/shared';

const router = Router();

// Publicly check an invite token
router.get('/:token', InvitesController.getInvite);

// Authenticated user accepts an invite
router.post('/:token/accept', requireAuth, InvitesController.acceptInvite);

// Staff / Owner creates an invite (enforcing INVITE manage policy)
router.post(
  '/',
  requireAuth,
  checkPolicy(Actions.CREATE, Subjects.INVITE),
  InvitesController.createInvite
);

// Staff / Owner revokes an invite
router.delete(
  '/:id',
  requireAuth,
  checkPolicy(Actions.DELETE, Subjects.INVITE),
  InvitesController.revokeInvite
);

export default router;
