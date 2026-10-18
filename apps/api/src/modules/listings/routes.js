import { Router } from 'express';
import { listingController } from './controller.js';
import { auth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import {
  CreateListingSchema,
  CreateAmenitySchema,
  CreateRuleSchema,
  CreateCurfewRuleSchema,
  CreateNearbyPlaceSchema,
} from '@dormio/shared';

const router = Router({ mergeParams: true });

router.get('/:listingId', (req, res, next) => listingController.getDetails(req, res, next));

router.post(
  '/:propertyId',
  auth,
  scope,
  policies('create', 'Listing'),
  validate(CreateListingSchema),
  (req, res, next) => listingController.create(req, res, next)
);

router.patch(
  '/:propertyId/:listingId',
  auth,
  scope,
  policies('update', 'Listing'),
  (req, res, next) => listingController.update(req, res, next)
);

router.post(
  '/:propertyId/:listingId/submit-review',
  auth,
  scope,
  policies('update', 'Listing'),
  (req, res, next) => listingController.submitForReview(req, res, next)
);

router.post(
  '/:propertyId/:listingId/amenities',
  auth,
  scope,
  policies('update', 'Listing'),
  validate(CreateAmenitySchema),
  (req, res, next) => listingController.addAmenity(req, res, next)
);

router.post(
  '/:propertyId/:listingId/rules',
  auth,
  scope,
  policies('update', 'Listing'),
  validate(CreateRuleSchema),
  (req, res, next) => listingController.addRule(req, res, next)
);

router.post(
  '/:propertyId/:listingId/curfew',
  auth,
  scope,
  policies('update', 'Listing'),
  validate(CreateCurfewRuleSchema),
  (req, res, next) => listingController.setCurfew(req, res, next)
);

router.post(
  '/:propertyId/:listingId/nearby',
  auth,
  scope,
  policies('update', 'Listing'),
  validate(CreateNearbyPlaceSchema),
  (req, res, next) => listingController.addNearbyPlace(req, res, next)
);

export default router;
