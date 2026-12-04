import { Router } from 'express';
import { communicationController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  CreateNoticeSchema,
  AcknowledgeNoticeSchema,
  SendNotificationSchema,
  UpdateNotificationPreferencesSchema,
  CreateEmergencyAlertSchema,
  CreateComplaintSchema,
  AssignComplaintSchema,
  UpdateComplaintStatusSchema,
  AddComplaintCommentSchema,
  ComplaintFeedbackSchema,
  ReopenComplaintSchema,
  CreateOutpassRequestSchema,
  OutpassApprovalSchema,
  CreateVisitorPreRegistrationSchema,
  UpdateVisitorStatusSchema,
  PushSubscribeSchema,
} from '@dormio/shared';

const router = Router();

// --- 9.1 & 9.2 Notices & Circulars ---
router.post('/notices', requireAuth, validate(CreateNoticeSchema), (req, res, next) =>
  communicationController.createNotice(req, res, next)
);

router.get('/notices/property/:propertyId', requireAuth, (req, res, next) =>
  communicationController.getNotices(req, res, next)
);

router.get('/notices/my-acknowledged', requireAuth, (req, res, next) =>
  communicationController.getUserAcknowledgedNoticeIds(req, res, next)
);

router.get('/notices/:id', requireAuth, (req, res, next) =>
  communicationController.getNoticeById(req, res, next)
);

router.delete('/notices/:id', requireAuth, (req, res, next) =>
  communicationController.deleteNotice(req, res, next)
);

router.post('/notices/:id/acknowledge', requireAuth, (req, res, next) =>
  communicationController.acknowledgeNotice(req, res, next)
);

router.get('/notices/:id/acknowledgments', requireAuth, (req, res, next) =>
  communicationController.getNoticeAcknowledgments(req, res, next)
);

// --- 9.3 Notifications ---
router.post(
  '/notifications/send',
  requireAuth,
  validate(SendNotificationSchema),
  (req, res, next) => communicationController.sendNotification(req, res, next)
);

router.get('/notifications/my', requireAuth, (req, res, next) =>
  communicationController.getUserNotifications(req, res, next)
);

router.patch('/notifications/:id/read', requireAuth, (req, res, next) =>
  communicationController.markNotificationAsRead(req, res, next)
);

router.post('/notifications/read-all', requireAuth, (req, res, next) =>
  communicationController.markAllNotificationsAsRead(req, res, next)
);

router.get('/notifications/preferences', requireAuth, (req, res, next) =>
  communicationController.getNotificationPreferences(req, res, next)
);

router.put(
  '/notifications/preferences',
  requireAuth,
  validate(UpdateNotificationPreferencesSchema),
  (req, res, next) => communicationController.updateNotificationPreferences(req, res, next)
);

// --- 9.4 Emergency Alerts & SSE Stream ---
router.post(
  '/emergency/create',
  requireAuth,
  validate(CreateEmergencyAlertSchema),
  (req, res, next) => communicationController.createEmergencyAlert(req, res, next)
);

router.get('/emergency/active/:propertyId', requireAuth, (req, res, next) =>
  communicationController.getActiveEmergencyAlert(req, res, next)
);

router.post('/emergency/:id/resolve', requireAuth, (req, res, next) =>
  communicationController.resolveEmergencyAlert(req, res, next)
);

router.get('/emergency/stream/:propertyId', (req, res) =>
  communicationController.streamEmergencyAlerts(req, res)
);

// --- 9.5 & 9.6 Complaints Lifecycle ---
router.post('/complaints', requireAuth, validate(CreateComplaintSchema), (req, res, next) =>
  communicationController.createComplaint(req, res, next)
);

router.get('/complaints/my', requireAuth, (req, res, next) =>
  communicationController.getUserComplaints(req, res, next)
);

router.get('/complaints/property/:propertyId', requireAuth, (req, res, next) =>
  communicationController.getPropertyComplaints(req, res, next)
);

router.get('/complaints/analytics/:propertyId', requireAuth, (req, res, next) =>
  communicationController.getComplaintAnalytics(req, res, next)
);

router.get('/complaints/:id', requireAuth, (req, res, next) =>
  communicationController.getComplaintById(req, res, next)
);

router.post(
  '/complaints/:id/assign',
  requireAuth,
  validate(AssignComplaintSchema),
  (req, res, next) => communicationController.assignComplaint(req, res, next)
);

router.patch(
  '/complaints/:id/status',
  requireAuth,
  validate(UpdateComplaintStatusSchema),
  (req, res, next) => communicationController.updateComplaintStatus(req, res, next)
);

router.post(
  '/complaints/:id/comments',
  requireAuth,
  validate(AddComplaintCommentSchema),
  (req, res, next) => communicationController.addComplaintComment(req, res, next)
);

router.get('/complaints/:id/comments', requireAuth, (req, res, next) =>
  communicationController.getComplaintComments(req, res, next)
);

router.post(
  '/complaints/:id/feedback',
  requireAuth,
  validate(ComplaintFeedbackSchema),
  (req, res, next) => communicationController.submitComplaintFeedback(req, res, next)
);

router.post(
  '/complaints/:id/reopen',
  requireAuth,
  validate(ReopenComplaintSchema),
  (req, res, next) => communicationController.reopenComplaint(req, res, next)
);

router.post('/complaints/escalate/:propertyId', requireAuth, (req, res, next) =>
  communicationController.escalateComplaints(req, res, next)
);

// --- 9.7 Maintenance View ---
router.get('/maintenance/jobs', requireAuth, (req, res, next) =>
  communicationController.getMaintenanceJobs(req, res, next)
);

// --- 9.9 Outpasses ---
router.post('/outpasses', requireAuth, validate(CreateOutpassRequestSchema), (req, res, next) =>
  communicationController.createOutpassRequest(req, res, next)
);

router.get('/outpasses/my', requireAuth, (req, res, next) =>
  communicationController.getUserOutpasses(req, res, next)
);

router.get('/outpasses/property/:propertyId', requireAuth, (req, res, next) =>
  communicationController.getPropertyOutpasses(req, res, next)
);

router.post(
  '/outpasses/:id/guardian-decision',
  requireAuth,
  validate(OutpassApprovalSchema),
  (req, res, next) => communicationController.guardianDecision(req, res, next)
);

router.post(
  '/outpasses/:id/warden-decision',
  requireAuth,
  validate(OutpassApprovalSchema),
  (req, res, next) => communicationController.wardenDecision(req, res, next)
);

router.post('/outpasses/:id/departure', requireAuth, (req, res, next) =>
  communicationController.markDeparture(req, res, next)
);

router.post('/outpasses/:id/return', requireAuth, (req, res, next) =>
  communicationController.markReturn(req, res, next)
);

// --- 9.10 Visitor Pre-Registration ---
router.post(
  '/visitors',
  requireAuth,
  validate(CreateVisitorPreRegistrationSchema),
  (req, res, next) => communicationController.createVisitorPreRegistration(req, res, next)
);

router.get('/visitors/my', requireAuth, (req, res, next) =>
  communicationController.getUserVisitors(req, res, next)
);

router.get('/visitors/property/:propertyId', requireAuth, (req, res, next) =>
  communicationController.getPropertyVisitors(req, res, next)
);

router.patch(
  '/visitors/:id/status',
  requireAuth,
  validate(UpdateVisitorStatusSchema),
  (req, res, next) => communicationController.updateVisitorStatus(req, res, next)
);

// --- 14.2 Web Push Notifications (VAPID) ---
router.get('/push/vapid-public-key', (req, res, next) =>
  communicationController.getVapidPublicKey(req, res, next)
);

router.post('/push/subscribe', requireAuth, validate(PushSubscribeSchema), (req, res, next) =>
  communicationController.subscribePush(req, res, next)
);

router.post('/push/unsubscribe', requireAuth, (req, res, next) =>
  communicationController.unsubscribePush(req, res, next)
);

export const communicationRoutes = router;
