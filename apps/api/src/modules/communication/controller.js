import { communicationService } from './service.js';
import { pushService } from './pushService.js';

export const communicationController = {
  // 9.1 & 9.2 Notices
  async createNotice(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const authorUserId = req.user.id;
      const result = await communicationService.createNotice(propertyId, authorUserId, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getNotices(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await communicationService.getNotices(propertyId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getNoticeById(req, res, next) {
    try {
      const result = await communicationService.getNoticeById(req.params.id);
      if (!result) return res.status(404).json({ error: 'Notice not found' });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async deleteNotice(req, res, next) {
    try {
      const result = await communicationService.deleteNotice(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async acknowledgeNotice(req, res, next) {
    try {
      const noticeId = req.params.id || req.body.noticeId;
      const userId = req.user.id;
      const propertyId = req.body.propertyId || req.query.propertyId;
      const result = await communicationService.acknowledgeNotice(noticeId, userId, propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getNoticeAcknowledgments(req, res, next) {
    try {
      const result = await communicationService.getNoticeAcknowledgments(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUserAcknowledgedNoticeIds(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.getUserAcknowledgedNoticeIds(userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 9.3 Notifications
  async sendNotification(req, res, next) {
    try {
      const result = await communicationService.sendNotification(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUserNotifications(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.getUserNotifications(userId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async markNotificationAsRead(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.markNotificationAsRead(req.params.id, userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async markAllNotificationsAsRead(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.markAllNotificationsAsRead(userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getNotificationPreferences(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.getNotificationPreferences(userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateNotificationPreferences(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.updateNotificationPreferences(userId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 9.4 Emergency Alerts & SSE Stream
  async createEmergencyAlert(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const createdByUserId = req.user.id;
      const result = await communicationService.createEmergencyAlert(
        propertyId,
        createdByUserId,
        req.body
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getActiveEmergencyAlert(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await communicationService.getActiveEmergencyAlert(propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async resolveEmergencyAlert(req, res, next) {
    try {
      const alertId = req.params.id;
      const userId = req.user.id;
      const result = await communicationService.resolveEmergencyAlert(alertId, userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  streamEmergencyAlerts(req, res) {
    const propertyId = req.params.propertyId;
    communicationService.subscribeEmergencyStream(propertyId, res);
  },

  // 9.5 & 9.6 Complaints
  async createComplaint(req, res, next) {
    try {
      const propertyId = req.body.propertyId;
      const userId = req.user.id;
      const result = await communicationService.createComplaint(propertyId, userId, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getComplaintById(req, res, next) {
    try {
      const result = await communicationService.getComplaintById(req.params.id);
      if (!result) return res.status(404).json({ error: 'Complaint not found' });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUserComplaints(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.getUserComplaints(userId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getPropertyComplaints(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await communicationService.getPropertyComplaints(propertyId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async assignComplaint(req, res, next) {
    try {
      const complaintId = req.params.id;
      const staffUserId = req.user.id;
      const result = await communicationService.assignComplaint(complaintId, staffUserId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateComplaintStatus(req, res, next) {
    try {
      const complaintId = req.params.id;
      const updatedByUserId = req.user.id;
      const result = await communicationService.updateComplaintStatus(
        complaintId,
        updatedByUserId,
        req.body
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async addComplaintComment(req, res, next) {
    try {
      const complaintId = req.params.id;
      const userId = req.user.id;
      const result = await communicationService.addComplaintComment(complaintId, userId, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getComplaintComments(req, res, next) {
    try {
      const complaintId = req.params.id;
      const result = await communicationService.getComplaintComments(complaintId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async escalateComplaints(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await communicationService.checkAndEscalateOverdueComplaints(
        propertyId,
        req.body?.asOfDate
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 9.7 Maintenance View
  async getMaintenanceJobs(req, res, next) {
    try {
      const staffUserId = req.user.id;
      const result = await communicationService.getMaintenanceJobs(staffUserId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 9.8 Feedback, Reopen, Analytics
  async submitComplaintFeedback(req, res, next) {
    try {
      const complaintId = req.params.id;
      const userId = req.user.id;
      const result = await communicationService.submitComplaintFeedback(
        complaintId,
        userId,
        req.body
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async reopenComplaint(req, res, next) {
    try {
      const complaintId = req.params.id;
      const userId = req.user.id;
      const result = await communicationService.reopenComplaint(complaintId, userId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getComplaintAnalytics(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await communicationService.getComplaintAnalytics(propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 9.9 Outpasses
  async createOutpassRequest(req, res, next) {
    try {
      const propertyId = req.body.propertyId;
      const userId = req.user.id;
      const result = await communicationService.createOutpassRequest(propertyId, userId, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async guardianDecision(req, res, next) {
    try {
      const outpassId = req.params.id;
      const { decision } = req.body;
      const result = await communicationService.guardianDecision(outpassId, decision, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async wardenDecision(req, res, next) {
    try {
      const outpassId = req.params.id;
      const wardenUserId = req.user.id;
      const { decision } = req.body;
      const result = await communicationService.wardenDecision(
        outpassId,
        wardenUserId,
        decision,
        req.body
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async markDeparture(req, res, next) {
    try {
      const outpassId = req.params.id;
      const result = await communicationService.markOutpassDeparture(outpassId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async markReturn(req, res, next) {
    try {
      const outpassId = req.params.id;
      const result = await communicationService.markOutpassReturn(outpassId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUserOutpasses(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await communicationService.getUserOutpasses(userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getPropertyOutpasses(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await communicationService.getPropertyOutpasses(propertyId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 9.10 Visitor Pre-Registration
  async createVisitorPreRegistration(req, res, next) {
    try {
      const propertyId = req.body.propertyId;
      const residentUserId = req.user.id;
      const result = await communicationService.createVisitorPreRegistration(
        propertyId,
        residentUserId,
        req.body
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUserVisitors(req, res, next) {
    try {
      const residentUserId = req.user.id;
      const result = await communicationService.getUserVisitors(residentUserId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getPropertyVisitors(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await communicationService.getPropertyVisitors(propertyId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateVisitorStatus(req, res, next) {
    try {
      const visitorId = req.params.id;
      const gateGuardUserId = req.user.id;
      const { status } = req.body;
      const result = await communicationService.updateVisitorStatus(
        visitorId,
        gateGuardUserId,
        status
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 14.2 Web Push (VAPID)
  async getVapidPublicKey(_req, res, next) {
    try {
      const publicKey = pushService.getPublicKey();
      res.json({ publicKey });
    } catch (err) {
      next(err);
    }
  },

  async subscribePush(req, res, next) {
    try {
      const userId = req.user.id;
      const { subscription, propertyId, userAgent } = req.body;
      const saved = await pushService.subscribe(userId, {
        subscription,
        propertyId: propertyId || req.scope?.propertyId || null,
        userAgent: userAgent || req.headers['user-agent'] || '',
      });
      res.status(201).json({ success: true, subscription: saved });
    } catch (err) {
      next(err);
    }
  },

  async unsubscribePush(req, res, next) {
    try {
      const userId = req.user.id;
      const { endpoint } = req.body;
      if (!endpoint) {
        return res
          .status(400)
          .json({ error: { code: 'BAD_REQUEST', message: 'endpoint is required' } });
      }
      const result = await pushService.unsubscribe(userId, endpoint);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};
