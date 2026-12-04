import { Router } from 'express';
import { messController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import {
  CreateMessProfileSchema,
  UpdateMessProfileSchema,
  LinkMessSchema,
  CreateMessPlanSchema,
  SaveWeeklyMenuSchema,
  CreateSubscriptionSchema,
  VerifySubscriptionPaymentSchema,
  CreateCouponTokenSchema,
  CreateMealScanSchema,
  CreateMealSkipSchema,
  GenerateMessInvoiceSchema,
  PayMessInvoiceSchema,
  CreateMessFeedbackSchema,
  CreateMessAnnouncementSchema,
  CreateWastageLogSchema,
} from '@dormio/shared';

const router = Router();

// Resident: My meal coupons / QR tokens
router.get('/coupons/my-coupons', requireAuth, (req, res, next) =>
  messController.getMyCoupons(req, res, next)
);

// Resident: List my meal skips
router.get('/skips/my-skips', requireAuth, (req, res, next) =>
  messController.getMySkips(req, res, next)
);

// Resident: Request meal skip with cutoff enforcement
router.post('/skips', requireAuth, validate(CreateMealSkipSchema), (req, res, next) =>
  messController.requestMealSkip(req, res, next)
);

// Issue coupon / guest meal token
router.post('/coupons', requireAuth, validate(CreateCouponTokenSchema), (req, res, next) =>
  messController.createCoupons(req, res, next)
);

// Verify coupon by token code (for scanner / counter staff)
router.get('/coupons/:tokenCode', requireAuth, (req, res, next) =>
  messController.getCouponByToken(req, res, next)
);

// Resident / Seeker: My mess subscriptions
router.get('/subscriptions/my-subscriptions', requireAuth, (req, res, next) =>
  messController.getMySubscriptions(req, res, next)
);

// Resident: My mess invoices
router.get('/invoices/my-invoices', requireAuth, (req, res, next) =>
  messController.getMyInvoices(req, res, next)
);

// Resident: Pay mess invoice with UPI UTR
router.post(
  '/invoices/:invoiceId/pay',
  requireAuth,
  validate(PayMessInvoiceSchema),
  (req, res, next) => messController.payInvoice(req, res, next)
);

// Resident: Submit meal feedback
router.post('/feedback', requireAuth, validate(CreateMessFeedbackSchema), (req, res, next) =>
  messController.recordFeedback(req, res, next)
);

// Staff / Operator: Verify subscription payment (UTR check)
router.post(
  '/subscriptions/:subscriptionId/verify',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(VerifySubscriptionPaymentSchema),
  (req, res, next) => messController.verifySubscriptionPayment(req, res, next)
);

// Public / Seeker endpoint: Get mess profile & timings
router.get('/profile/:propertyId', (req, res, next) => messController.getProfile(req, res, next));

// Get linked mess for a hostel/PG property
router.get('/linked/:propertyId', (req, res, next) => messController.getLinkedMess(req, res, next));

// Plans & Menu public endpoints
router.get('/:propertyId/plans', (req, res, next) => messController.listPlans(req, res, next));

router.get('/:propertyId/menu', (req, res, next) => messController.getMenu(req, res, next));

// Scoped Owner/Manager endpoints: Upsert mess profile
router.put(
  '/profile/:propertyId',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(UpdateMessProfileSchema),
  (req, res, next) => messController.upsertProfile(req, res, next)
);

// Scoped Owner/Manager: Add plan
router.post(
  '/:propertyId/plans',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(CreateMessPlanSchema),
  (req, res, next) => messController.createPlan(req, res, next)
);

// Scoped Owner/Manager: Save weekly menu
router.post(
  '/:propertyId/menu',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(SaveWeeklyMenuSchema),
  (req, res, next) => messController.saveMenu(req, res, next)
);

// Resident / Seeker: Subscribe to a mess plan via direct UPI
router.post(
  '/:propertyId/subscribe',
  requireAuth,
  validate(CreateSubscriptionSchema),
  (req, res, next) => messController.createSubscription(req, res, next)
);

// Operator / Manager: List all subscriptions for mess
router.get(
  '/:propertyId/subscriptions',
  requireAuth,
  scope,
  policies('manage', 'Mess'),
  (req, res, next) => messController.listSubscriptions(req, res, next)
);

// Operator / Counter Staff: Process meal scan (enforces duplicate prevention)
router.post(
  '/:propertyId/scan',
  requireAuth,
  scope,
  policies('manage', 'Mess'),
  validate(CreateMealScanSchema),
  (req, res, next) => messController.recordScan(req, res, next)
);

// Operator / Counter Staff: Get today's scans log
router.get(
  '/:propertyId/scans/today',
  requireAuth,
  scope,
  policies('manage', 'Mess'),
  (req, res, next) => messController.getTodayScans(req, res, next)
);

// Operator / Kitchen Manager: View skips for kitchen forecast
router.get('/:propertyId/skips', requireAuth, scope, policies('manage', 'Mess'), (req, res, next) =>
  messController.getPropertySkips(req, res, next)
);

// Operator: Generate monthly invoice for resident subscription
router.post(
  '/:propertyId/billing/invoice',
  requireAuth,
  scope,
  policies('manage', 'Mess'),
  validate(GenerateMessInvoiceSchema),
  (req, res, next) => messController.generateInvoice(req, res, next)
);

// Operator: Billing & collection summary with rebate calculations
router.get(
  '/:propertyId/billing/summary',
  requireAuth,
  scope,
  policies('manage', 'Mess'),
  (req, res, next) => messController.getBillingSummary(req, res, next)
);

// Public / Resident: Get feedback and ratings for a mess
router.get('/:propertyId/feedback', (req, res, next) =>
  messController.getPropertyFeedback(req, res, next)
);

// Operator: Create announcement
router.post(
  '/:propertyId/announcements',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(CreateMessAnnouncementSchema),
  (req, res, next) => messController.createAnnouncement(req, res, next)
);

// Public / Resident: Get announcements
router.get('/:propertyId/announcements', (req, res, next) =>
  messController.getAnnouncements(req, res, next)
);

// Operator: Log meal preparation & food wastage
router.post(
  '/:propertyId/wastage',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(CreateWastageLogSchema),
  (req, res, next) => messController.recordWastageLog(req, res, next)
);

// Operator: View wastage logs
router.get(
  '/:propertyId/wastage',
  requireAuth,
  scope,
  policies('manage', 'Mess'),
  (req, res, next) => messController.getWastageLogs(req, res, next)
);

// Operator: Operations dashboard KPIs
router.get(
  '/:propertyId/dashboard',
  requireAuth,
  scope,
  policies('manage', 'Mess'),
  (req, res, next) => messController.getDashboardMetrics(req, res, next)
);

// Link mess to hostel/PG
router.post(
  '/link',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(LinkMessSchema),
  (req, res, next) => messController.linkMess(req, res, next)
);

export default router;
