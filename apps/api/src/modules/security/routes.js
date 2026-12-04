import { Router } from 'express';
import { securityController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import {
  GateScanRequestSchema,
  GateManualScanRequestSchema,
  UpdateCurfewConfigSchema,
  VerifyVisitorPassSchema,
  CreateWalkInVisitorSchema,
  CreateIncidentSchema,
  UpdateIncidentStatusSchema,
} from '@dormio/shared';

const router = Router();

// Resident Pass (rotating signed token)
router.get('/resident-pass/token', requireAuth, (req, res, next) =>
  securityController.generateResidentPass(req, res, next)
);

// Gate Scans
router.post(
  '/gate/scan',
  requireAuth,
  scope,
  policies('create', 'Gate'),
  validate(GateScanRequestSchema),
  (req, res, next) => securityController.scanPass(req, res, next)
);

router.post(
  '/gate/manual-scan',
  requireAuth,
  scope,
  policies('create', 'Gate'),
  validate(GateManualScanRequestSchema),
  (req, res, next) => securityController.manualScan(req, res, next)
);

router.get('/gate/events', requireAuth, scope, policies('create', 'Gate'), (req, res, next) =>
  securityController.getGateEvents(req, res, next)
);

router.get(
  '/gate/events/:propertyId',
  requireAuth,
  scope,
  policies('create', 'Gate'),
  (req, res, next) => securityController.getGateEvents(req, res, next)
);

// Curfew Configuration
router.get('/curfew/:propertyId', requireAuth, (req, res, next) =>
  securityController.getCurfewConfig(req, res, next)
);

router.put(
  '/curfew/:propertyId',
  requireAuth,
  scope,
  policies('manage', 'Gate'),
  validate(UpdateCurfewConfigSchema),
  (req, res, next) => securityController.updateCurfewConfig(req, res, next)
);

// Visitor Management at Gate
router.post(
  '/visitors/verify-pass',
  requireAuth,
  validate(VerifyVisitorPassSchema),
  (req, res, next) => securityController.verifyVisitorPass(req, res, next)
);

router.post(
  '/visitors/walk-in',
  requireAuth,
  validate(CreateWalkInVisitorSchema),
  (req, res, next) => securityController.registerWalkInVisitor(req, res, next)
);

router.post('/visitors/checkout/:id', requireAuth, (req, res, next) =>
  securityController.checkoutWalkInVisitor(req, res, next)
);

router.get('/visitors/active/:propertyId', requireAuth, (req, res, next) =>
  securityController.getActiveVisitors(req, res, next)
);

// Incidents
router.post('/incidents', requireAuth, validate(CreateIncidentSchema), (req, res, next) =>
  securityController.createIncident(req, res, next)
);

router.get('/incidents', requireAuth, (req, res, next) =>
  securityController.getIncidents(req, res, next)
);

router.get('/incidents/property/:propertyId', requireAuth, (req, res, next) =>
  securityController.getIncidents(req, res, next)
);

router.get('/incidents/:id', requireAuth, (req, res, next) =>
  securityController.getIncidentById(req, res, next)
);

router.patch(
  '/incidents/:id/status',
  requireAuth,
  validate(UpdateIncidentStatusSchema),
  (req, res, next) => securityController.updateIncidentStatus(req, res, next)
);

export const securityRoutes = router;
