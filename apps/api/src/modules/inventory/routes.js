import { Router } from 'express';
import { inventoryController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import { CreateRoomSchema, CreateBedSchema } from '@dormio/shared';

const router = Router({ mergeParams: true });

router.get('/:propertyId/summary', requireAuth, scope, (req, res, next) =>
  inventoryController.getSummary(req, res, next)
);

router.get('/:propertyId/rooms', requireAuth, scope, (req, res, next) =>
  inventoryController.listRooms(req, res, next)
);

router.post(
  '/:propertyId/rooms',
  requireAuth,
  scope,
  policies('update', 'Property'),
  validate(CreateRoomSchema),
  (req, res, next) => inventoryController.createRoom(req, res, next)
);

router.patch(
  '/:propertyId/rooms/:roomId',
  requireAuth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => inventoryController.updateRoom(req, res, next)
);

router.patch(
  '/:propertyId/beds/:bedId',
  requireAuth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => inventoryController.updateBed(req, res, next)
);

export default router;
