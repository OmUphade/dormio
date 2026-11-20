import { Router } from 'express';
import { cctvController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { CreateCameraSchema, UpdateCameraSchema, PairEdgeConnectorSchema } from '@dormio/shared';

const router = Router();

// Camera Registry
router.post('/cameras', requireAuth, validate(CreateCameraSchema), (req, res, next) =>
  cctvController.createCamera(req, res, next)
);

router.get('/cameras', requireAuth, (req, res, next) => cctvController.getCameras(req, res, next));

router.get('/cameras/property/:propertyId', requireAuth, (req, res, next) =>
  cctvController.getCameras(req, res, next)
);

router.get('/cameras/:id', requireAuth, (req, res, next) =>
  cctvController.getCameraById(req, res, next)
);

router.patch('/cameras/:id', requireAuth, validate(UpdateCameraSchema), (req, res, next) =>
  cctvController.updateCamera(req, res, next)
);

router.delete('/cameras/:id', requireAuth, (req, res, next) =>
  cctvController.deleteCamera(req, res, next)
);

// Edge Connector Pairing
router.post('/pairing-tokens/:propertyId', requireAuth, (req, res, next) =>
  cctvController.generatePairingToken(req, res, next)
);

router.post('/pair', validate(PairEdgeConnectorSchema), (req, res, next) =>
  cctvController.pairEdgeConnector(req, res, next)
);

// Signed Stream URL & Audit Log
router.get('/stream-token/:cameraId', requireAuth, (req, res, next) =>
  cctvController.getSignedStreamToken(req, res, next)
);

router.get('/audit-logs/:propertyId', requireAuth, (req, res, next) =>
  cctvController.getViewAuditLogs(req, res, next)
);

export const cctvRoutes = router;
