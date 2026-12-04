import { Router } from 'express';
import { leadsController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';

const router = Router();

// Public / Semi-public: Submit enquiry & schedule visit (guest or auth)
router.post('/enquiries', (req, res, next) => leadsController.createEnquiry(req, res, next));
router.post('/visits', (req, res, next) => leadsController.scheduleVisit(req, res, next));

// Authenticated user: Saved listings
router.get('/saved', requireAuth, (req, res, next) => leadsController.getSaved(req, res, next));
router.post('/saved/:listingId', requireAuth, (req, res, next) =>
  leadsController.toggleSave(req, res, next)
);

// Owner / Manager lead inbox
router.get(
  '/property/:propertyId',
  requireAuth,
  scope,
  policies('update', 'Listing'),
  (req, res, next) => leadsController.getOwnerLeads(req, res, next)
);

router.patch('/enquiries/:enquiryId', requireAuth, (req, res, next) =>
  leadsController.updateEnquiryStatus(req, res, next)
);

export default router;
