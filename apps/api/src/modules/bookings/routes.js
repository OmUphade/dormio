import { Router } from 'express';
import { bookingController } from './controller.js';
import { auth, requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import {
  CreateBookingRequestSchema,
  BookingDecisionSchema,
  SubmitTokenPaymentSchema,
  VerifyTokenPaymentSchema,
  AllotBedSchema,
  CheckInChecklistSchema,
  StayTransferRequestSchema,
  VacateNoticeSchema,
  DepositRefundSettlementSchema,
  UpdateBookingPoliciesSchema,
} from '@dormio/shared';

const router = Router();

// --- Seeker / Resident Endpoints ---
router.post('/', requireAuth, validate(CreateBookingRequestSchema), (req, res, next) =>
  bookingController.createBooking(req, res, next)
);

router.get('/my-bookings', requireAuth, (req, res, next) =>
  bookingController.getMyBookings(req, res, next)
);

router.get('/my-stays', requireAuth, (req, res, next) =>
  bookingController.getMyStays(req, res, next)
);

router.get('/stay-hub', requireAuth, (req, res, next) =>
  bookingController.getStayHub(req, res, next)
);

router.post(
  '/:bookingId/pay-token',
  requireAuth,
  validate(SubmitTokenPaymentSchema),
  (req, res, next) => bookingController.submitTokenPayment(req, res, next)
);

router.post('/:bookingId/cancel', requireAuth, (req, res, next) =>
  bookingController.cancelBooking(req, res, next)
);

router.post('/:bookingId/rebook', requireAuth, (req, res, next) =>
  bookingController.rebook(req, res, next)
);

router.post(
  '/stays/:stayId/transfer',
  requireAuth,
  validate(StayTransferRequestSchema),
  (req, res, next) => bookingController.requestTransfer(req, res, next)
);

router.post(
  '/stays/:stayId/vacate-notice',
  requireAuth,
  validate(VacateNoticeSchema),
  (req, res, next) => bookingController.submitVacateNotice(req, res, next)
);

// --- Property Scoped Manager Endpoints ---

router.get(
  '/properties/:propertyId',
  requireAuth,
  scope,
  policies('read', 'Property'),
  (req, res, next) => bookingController.getPropertyBookings(req, res, next)
);

router.patch(
  '/properties/:propertyId/bookings/:bookingId/decision',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(BookingDecisionSchema),
  (req, res, next) => bookingController.decideBooking(req, res, next)
);

router.post(
  '/properties/:propertyId/bookings/:bookingId/verify-token',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(VerifyTokenPaymentSchema),
  (req, res, next) => bookingController.verifyTokenPayment(req, res, next)
);

router.post(
  '/properties/:propertyId/bookings/:bookingId/allot',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(AllotBedSchema),
  (req, res, next) => bookingController.allotBed(req, res, next)
);

router.get(
  '/properties/:propertyId/stays',
  requireAuth,
  scope,
  policies('read', 'Property'),
  (req, res, next) => bookingController.getPropertyStays(req, res, next)
);

router.post(
  '/properties/:propertyId/stays/:stayId/check-in',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(CheckInChecklistSchema),
  (req, res, next) => bookingController.checkInResident(req, res, next)
);

router.post(
  '/properties/:propertyId/stays/:stayId/vacate',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(DepositRefundSettlementSchema),
  (req, res, next) => bookingController.vacateAndRefund(req, res, next)
);

router.get('/properties/:propertyId/policies', (req, res, next) =>
  bookingController.getBookingPolicies(req, res, next)
);

router.put(
  '/properties/:propertyId/policies',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(UpdateBookingPoliciesSchema),
  (req, res, next) => bookingController.updateBookingPolicies(req, res, next)
);

export default router;
