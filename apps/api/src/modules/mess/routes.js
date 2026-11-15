import { Router } from 'express';
import { messController } from './controller.js';
import { auth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import { CreateMessProfileSchema, UpdateMessProfileSchema, LinkMessSchema } from '@dormio/shared';

const router = Router();

// Public / Seeker endpoint: Get mess profile & timings
router.get('/profile/:propertyId', (req, res, next) => messController.getProfile(req, res, next));

// Get linked mess for a hostel/PG property
router.get('/linked/:propertyId', (req, res, next) => messController.getLinkedMess(req, res, next));

// Scoped Owner/Manager endpoints: Upsert mess profile
router.put(
  '/profile/:propertyId',
  auth,
  scope,
  policies('update', 'Property'),
  validate(UpdateMessProfileSchema),
  (req, res, next) => messController.upsertProfile(req, res, next)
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
