import { Router } from 'express';
import { messController } from './controller.js';
import { auth } from '../../middleware/auth.js';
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
} from '@dormio/shared';

const router = Router();

// Resident: My meal coupons / QR tokens
router.get('/coupons/my-coupons', auth, (req, res, next) =>
  messController.getMyCoupons(req, res, next)
);

// Resident: List my meal skips
router.get('/skips/my-skips', auth, (req, res, next) => messController.getMySkips(req, res, next));

// Resident: Request meal skip with cutoff enforcement
router.post('/skips', auth, validate(CreateMealSkipSchema), (req, res, next) =>
  messController.requestMealSkip(req, res, next)
);

// Issue coupon / guest meal token
router.post('/coupons', auth, validate(CreateCouponTokenSchema), (req, res, next) =>
  messController.createCoupons(req, res, next)
);

// Verify coupon by token code (for scanner / counter staff)
router.get('/coupons/:tokenCode', auth, (req, res, next) =>
  messController.getCouponByToken(req, res, next)
);

// Resident / Seeker: My mess subscriptions
router.get('/subscriptions/my-subscriptions', auth, (req, res, next) =>
  messController.getMySubscriptions(req, res, next)
);

// Staff / Operator: Verify subscription payment (UTR check)
router.post(
  '/subscriptions/:subscriptionId/verify',
  auth,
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
  auth,
  scope,
  policies('update', 'Property'),
  validate(UpdateMessProfileSchema),
  (req, res, next) => messController.upsertProfile(req, res, next)
);

// Scoped Owner/Manager: Add plan
router.post(
  '/:propertyId/plans',
  auth,
  scope,
  policies('update', 'Property'),
  validate(CreateMessPlanSchema),
  (req, res, next) => messController.createPlan(req, res, next)
);

// Scoped Owner/Manager: Save weekly menu
router.post(
  '/:propertyId/menu',
  auth,
  scope,
  policies('update', 'Property'),
  validate(SaveWeeklyMenuSchema),
  (req, res, next) => messController.saveMenu(req, res, next)
);

// Resident / Seeker: Subscribe to a mess plan via direct UPI
router.post('/:propertyId/subscribe', auth, validate(CreateSubscriptionSchema), (req, res, next) =>
  messController.createSubscription(req, res, next)
);

// Operator / Manager: List all subscriptions for mess
router.get(
  '/:propertyId/subscriptions',
  auth,
  scope,
  policies('read', 'Property'),
  (req, res, next) => messController.listSubscriptions(req, res, next)
);

// Operator / Counter Staff: Process meal scan (enforces duplicate prevention)
router.post(
  '/:propertyId/scan',
  auth,
  scope,
  policies('update', 'Property'),
  validate(CreateMealScanSchema),
  (req, res, next) => messController.recordScan(req, res, next)
);

// Operator / Counter Staff: Get today's scans log
router.get(
  '/:propertyId/scans/today',
  auth,
  scope,
  policies('read', 'Property'),
  (req, res, next) => messController.getTodayScans(req, res, next)
);

// Operator / Kitchen Manager: View skips for kitchen forecast
router.get('/:propertyId/skips', auth, scope, policies('read', 'Property'), (req, res, next) =>
  messController.getPropertySkips(req, res, next)
);

// Link mess to hostel/PG
router.post(
  '/link',
  auth,
  scope,
  policies('update', 'Property'),
  validate(LinkMessSchema),
  (req, res, next) => messController.linkMess(req, res, next)
);

export default router;
