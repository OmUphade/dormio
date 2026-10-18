import { Router } from 'express';
import { AuditController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { checkPolicy } from '../../middleware/policies.js';
import { Subjects, Actions } from '@dormio/shared';

const router = Router();

// Only actors with READ AUDIT policy (e.g. Platform Admin, Org Owner, Property Owner) may view logs
router.get('/', requireAuth, checkPolicy(Actions.READ, Subjects.AUDIT), AuditController.getLogs);

export default router;
