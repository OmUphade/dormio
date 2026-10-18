import { Router } from 'express';
import { inventoryController } from './controller.js';
import { auth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import { CreateRoomSchema, CreateBedSchema } from '@dormio/shared';

const router = Router({ mergeParams: true });

router.get('/:propertyId/summary', auth, scope, (req, res, next) =>
  inventoryController.getSummary(req, res, next)
);

router.get('/:propertyId/rooms', auth, scope, (req, res, next) =>
  inventoryController.listRooms(req, res, next)
);

router.post(
  '/:propertyId/rooms',
  auth,
  scope,
  policies('update', 'Property'),
  validate(CreateRoomSchema),
  (req, res, next) => inventoryController.createRoom(req, res, next)
);

router.patch(
  '/:propertyId/rooms/:roomId',
  auth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => inventoryController.updateRoom(req, res, next)
);

router.patch(
  '/:propertyId/beds/:bedId',
  auth,
  scope,
  policies('update', 'Property'),
  (req, res, next) => inventoryController.updateBed(req, res, next)
);

export default router;
