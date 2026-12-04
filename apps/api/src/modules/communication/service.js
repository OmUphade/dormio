import { db } from '../../infra/db.js';
import {
  notices,
  circularAcknowledgments,
  notifications,
  notificationPreferences,
  emergencyAlerts,
  complaints,
  complaintComments,
  outpasses,
  visitorPreRegistrations,
  users,
  stays,
} from '../../db/schema/index.js';
import { eq, and, sql, desc, or, isNull } from 'drizzle-orm';
import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import pino from 'pino';
import { pushService } from './pushService.js';

const logger = pino({ name: 'communication-service' });

// Global SSE clients manager for real-time emergency broadcasts
const sseClientsByProperty = new Map();

// Configure mailer transport (uses Mailpit in dev)
const mailTransport = nodemailer.createTransport({
  host: env.SMTP_HOST || 'localhost',
  port: env.SMTP_PORT || 1025,
  secure: false,
  auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
});

export const communicationService = {
  // ==========================================
  // Task 9.1: Notice Board (CRUD, Targeting, Pin)
  // ==========================================

  async createNotice(propertyId, authorUserId, data) {
    const [notice] = await db
      .insert(notices)
      .values({
        propertyId,
        authorUserId,
        title: data.title,
        content: data.content,
        category: data.category || 'GENERAL',
        audienceType: data.audienceType || 'ALL',
        targetAudienceId: data.targetAudienceId || null,
        isPinned: !!data.isPinned,
        isEmergency: !!data.isEmergency,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        attachments: data.attachments || [],
        acknowledgmentRequired: !!data.acknowledgmentRequired,
      })
      .returning();

    // If emergency, automatically trigger emergency broadcast alert
    if (data.isEmergency) {
      await this.createEmergencyAlert(propertyId, authorUserId, {
        title: data.title,
        message: data.content.slice(0, 300),
        severity: 'CRITICAL',
      });
    }

    return notice;
  },

  async getNotices(propertyId, { audienceType, targetAudienceId, category, isPinned } = {}) {
    const conditions = [eq(notices.propertyId, propertyId)];

    if (category) {
      conditions.push(eq(notices.category, category));
    }
    if (audienceType && audienceType !== 'ALL') {
      conditions.push(or(eq(notices.audienceType, 'ALL'), eq(notices.audienceType, audienceType)));
    }
    if (targetAudienceId) {
      conditions.push(
        or(isNull(notices.targetAudienceId), eq(notices.targetAudienceId, targetAudienceId))
      );
    }
    if (typeof isPinned === 'boolean') {
      conditions.push(eq(notices.isPinned, isPinned));
    }

    // Pinned notices first, then newest
    const rows = await db
      .select({
        notice: notices,
        author: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
        },
      })
      .from(notices)
      .leftJoin(users, eq(notices.authorUserId, users.id))
      .where(and(...conditions))
      .orderBy(desc(notices.isPinned), desc(notices.createdAt));

    return rows.map((r) => ({
      ...r.notice,
      author: r.author,
    }));
  },

  async getNoticeById(noticeId) {
    const [notice] = await db.select().from(notices).where(eq(notices.id, noticeId)).limit(1);
    return notice || null;
  },

  async deleteNotice(noticeId) {
    const [deleted] = await db.delete(notices).where(eq(notices.id, noticeId)).returning();
    return deleted;
  },

  // ==========================================
  // Task 9.2: Circular Read-Acknowledgment Tracking
  // ==========================================

  async acknowledgeNotice(noticeId, userId, propertyId) {
    const existing = await db
      .select()
      .from(circularAcknowledgments)
      .where(
        and(
          eq(circularAcknowledgments.noticeId, noticeId),
          eq(circularAcknowledgments.userId, userId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const [ack] = await db
      .insert(circularAcknowledgments)
      .values({
        noticeId,
        userId,
        propertyId,
        acknowledgedAt: new Date(),
      })
      .returning();

    return ack;
  },

  async getNoticeAcknowledgments(noticeId) {
    const acks = await db
      .select({
        ack: circularAcknowledgments,
        user: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
        },
      })
      .from(circularAcknowledgments)
      .leftJoin(users, eq(circularAcknowledgments.userId, users.id))
      .where(eq(circularAcknowledgments.noticeId, noticeId))
      .orderBy(desc(circularAcknowledgments.acknowledgedAt));

    return {
      noticeId,
      totalCount: acks.length,
      acknowledgments: acks,
    };
  },

  async getUserAcknowledgedNoticeIds(userId) {
    const rows = await db
      .select({ noticeId: circularAcknowledgments.noticeId })
      .from(circularAcknowledgments)
      .where(eq(circularAcknowledgments.userId, userId));
    return rows.map((r) => r.noticeId);
  },

  // ==========================================
  // Task 9.3: Notification Service (In-App, Email, Preferences, Retries)
  // ==========================================

  async getNotificationPreferences(userId) {
    const [prefs] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId))
      .limit(1);

    if (!prefs) {
      return {
        userId,
        emailEnabled: true,
        inAppEnabled: true,
        emergencyOverride: true,
        rentReminders: true,
        noticeAlerts: true,
        complaintUpdates: true,
      };
    }
    return prefs;
  },

  async updateNotificationPreferences(userId, data) {
    const existing = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(notificationPreferences)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(notificationPreferences.userId, userId))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(notificationPreferences)
      .values({
        userId,
        ...data,
      })
      .returning();
    return created;
  },

  async sendNotification({
    userId,
    propertyId,
    type,
    title,
    message,
    channel = 'IN_APP',
    data = {},
  }) {
    const prefs = await this.getNotificationPreferences(userId);

    // In-app notification creation
    const [notif] = await db
      .insert(notifications)
      .values({
        userId,
        propertyId: propertyId || null,
        type,
        title,
        message,
        channel,
        data,
      })
      .returning();

    // Check if email dispatch is needed
    const shouldSendEmail =
      (channel === 'EMAIL' || prefs.emailEnabled) &&
      (type === 'EMERGENCY' || prefs.emergencyOverride || prefs.noticeAlerts);

    if (shouldSendEmail) {
      try {
        const [targetUser] = await db
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);

        if (targetUser?.email) {
          await mailTransport.sendMail({
            from: env.EMAIL_FROM || 'Dormio <no-reply@dormio.internal>',
            to: targetUser.email,
            subject: `[Dormio Alert] ${title}`,
            text: message,
          });

          await db
            .update(notifications)
            .set({ emailSent: true })
            .where(eq(notifications.id, notif.id));
        }
      } catch (err) {
        logger.warn(
          { err: err.message, userId },
          'Email notification failed; retried in background'
        );
        await db
          .update(notifications)
          .set({ emailDeliveryRetries: sql`${notifications.emailDeliveryRetries} + 1` })
          .where(eq(notifications.id, notif.id));
      }
    }

    return notif;
  },

  async getUserNotifications(userId, { limit = 30, unreadOnly = false } = {}) {
    const conditions = [eq(notifications.userId, userId)];
    if (unreadOnly) {
      conditions.push(eq(notifications.isRead, false));
    }

    const rows = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(limit);

    return rows;
  },

  async markNotificationAsRead(notificationId, userId) {
    const [updated] = await db
      .update(notifications)
      .set({
        isRead: true,
        readAt: new Date(),
      })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
      .returning();
    return updated;
  },

  async markAllNotificationsAsRead(userId) {
    await db
      .update(notifications)
      .set({
        isRead: true,
        readAt: new Date(),
      })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return { success: true };
  },

  // ==========================================
  // Task 9.4: Emergency Alerts & SSE Stream
  // ==========================================

  async createEmergencyAlert(propertyId, createdByUserId, data) {
    // 1. Deactivate past emergency alerts for this property
    await db
      .update(emergencyAlerts)
      .set({ isActive: false, resolvedAt: new Date() })
      .where(and(eq(emergencyAlerts.propertyId, propertyId), eq(emergencyAlerts.isActive, true)));

    // 2. Create new active alert
    const [alert] = await db
      .insert(emergencyAlerts)
      .values({
        propertyId,
        createdByUserId,
        title: data.title,
        message: data.message,
        severity: data.severity || 'CRITICAL',
        isActive: true,
      })
      .returning();

    // 3. Broadcast real-time SSE event to all connected listeners
    const clients = sseClientsByProperty.get(propertyId) || [];
    for (const res of clients) {
      try {
        res.write(`data: ${JSON.stringify({ event: 'EMERGENCY_ALERT', alert })}\n\n`);
      } catch (e) {
        // client closed
      }
    }

    // 4. Broadcast high-urgency VAPID Web Push emergency notification (non-blocking)
    pushService.broadcastEmergencyPush(propertyId, alert).catch((err) => {
      logger.warn({ err: err.message, propertyId }, 'Emergency web push broadcast failed');
    });

    return alert;
  },

  async getActiveEmergencyAlert(propertyId) {
    const [alert] = await db
      .select()
      .from(emergencyAlerts)
      .where(and(eq(emergencyAlerts.propertyId, propertyId), eq(emergencyAlerts.isActive, true)))
      .orderBy(desc(emergencyAlerts.createdAt))
      .limit(1);

    return alert || null;
  },

  async resolveEmergencyAlert(alertId, userId) {
    const [resolved] = await db
      .update(emergencyAlerts)
      .set({
        isActive: false,
        resolvedAt: new Date(),
      })
      .where(eq(emergencyAlerts.id, alertId))
      .returning();

    return resolved;
  },

  subscribeEmergencyStream(propertyId, res) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const clients = sseClientsByProperty.get(propertyId) || [];
    clients.push(res);
    sseClientsByProperty.set(propertyId, clients);

    res.write(`data: ${JSON.stringify({ event: 'CONNECTED', propertyId })}\n\n`);

    res.on('close', () => {
      const active = sseClientsByProperty.get(propertyId) || [];
      sseClientsByProperty.set(
        propertyId,
        active.filter((c) => c !== res)
      );
    });
  },

  // ==========================================
  // Task 9.5: Complaint Creation & SLA Calculations
  // ==========================================

  calculateSlaHours(priority, category) {
    if (priority === 'URGENT') return 12;
    if (priority === 'HIGH') return 24;
    if (category === 'PLUMBING' || category === 'ELECTRICAL') return 36;
    if (priority === 'LOW') return 72;
    return 48; // Default MEDIUM: 48h
  },

  async createComplaint(propertyId, userId, data) {
    const ticketNumber = `CMP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
    const slaHours = this.calculateSlaHours(data.priority, data.category);
    const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    const [complaint] = await db
      .insert(complaints)
      .values({
        propertyId,
        stayId: data.stayId || null,
        userId,
        ticketNumber,
        category: data.category,
        title: data.title,
        description: data.description,
        priority: data.priority || 'MEDIUM',
        status: 'OPEN',
        slaHours,
        slaDueAt,
        photos: data.photos || [],
      })
      .returning();

    return complaint;
  },

  async getComplaintById(complaintId) {
    const [result] = await db
      .select({
        complaint: complaints,
        resident: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
          email: users.email,
        },
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id))
      .where(eq(complaints.id, complaintId))
      .limit(1);

    if (!result) return null;
    return {
      ...result.complaint,
      resident: result.resident,
    };
  },

  async getUserComplaints(userId, { status, limit = 50 } = {}) {
    const conditions = [eq(complaints.userId, userId)];
    if (status) conditions.push(eq(complaints.status, status));

    const rows = await db
      .select()
      .from(complaints)
      .where(and(...conditions))
      .orderBy(desc(complaints.createdAt))
      .limit(limit);

    return rows;
  },

  async getPropertyComplaints(propertyId, { status, category, priority, limit = 50 } = {}) {
    const conditions = [eq(complaints.propertyId, propertyId)];
    if (status) conditions.push(eq(complaints.status, status));
    if (category) conditions.push(eq(complaints.category, category));
    if (priority) conditions.push(eq(complaints.priority, priority));

    const rows = await db
      .select({
        complaint: complaints,
        resident: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
        },
        assignedTo: {
          id: sql`assigned_user.id`,
          fullName: sql`assigned_user.full_name`,
        },
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id))
      .leftJoin(sql`users AS assigned_user`, sql`assigned_user.id = ${complaints.assignedToUserId}`)
      .where(and(...conditions))
      .orderBy(desc(complaints.createdAt))
      .limit(limit);

    return rows.map((r) => ({
      ...r.complaint,
      resident: r.resident,
      assignedTo: r.assignedTo,
    }));
  },

  // ==========================================
  // Task 9.6: Complaint Workflow, Comments, Escalation
  // ==========================================

  async assignComplaint(complaintId, staffUserId, { assignedToUserId, slaHours }) {
    const hours = slaHours || 48;
    const slaDueAt = new Date(Date.now() + hours * 60 * 60 * 1000);

    const [updated] = await db
      .update(complaints)
      .set({
        status: 'ASSIGNED',
        assignedToUserId,
        assignedAt: new Date(),
        slaHours: hours,
        slaDueAt,
        updatedAt: new Date(),
      })
      .where(eq(complaints.id, complaintId))
      .returning();

    // Auto-record system comment
    await this.addComplaintComment(complaintId, staffUserId, {
      comment: `Ticket assigned to maintenance staff (SLA: ${hours} hours)`,
      isInternal: true,
    });

    return updated;
  },

  async updateComplaintStatus(
    complaintId,
    updatedByUserId,
    { status, resolutionNotes, resolutionProofPhotos }
  ) {
    const updateData = {
      status,
      updatedAt: new Date(),
    };

    if (status === 'RESOLVED') {
      updateData.resolvedAt = new Date();
      if (resolutionNotes) updateData.resolutionNotes = resolutionNotes;
      if (resolutionProofPhotos) updateData.resolutionProofPhotos = resolutionProofPhotos;
    }

    const [updated] = await db
      .update(complaints)
      .set(updateData)
      .where(eq(complaints.id, complaintId))
      .returning();

    return updated;
  },

  async addComplaintComment(complaintId, userId, { comment, isInternal = false }) {
    const [cmt] = await db
      .insert(complaintComments)
      .values({
        complaintId,
        userId,
        comment,
        isInternal,
      })
      .returning();

    return cmt;
  },

  async getComplaintComments(complaintId, { includeInternal = true } = {}) {
    const conditions = [eq(complaintComments.complaintId, complaintId)];
    if (!includeInternal) {
      conditions.push(eq(complaintComments.isInternal, false));
    }

    const rows = await db
      .select({
        comment: complaintComments,
        author: {
          id: users.id,
          fullName: users.fullName,
        },
      })
      .from(complaintComments)
      .leftJoin(users, eq(complaintComments.userId, users.id))
      .where(and(...conditions))
      .orderBy(complaintComments.createdAt);

    return rows.map((r) => ({
      ...r.comment,
      author: r.author,
    }));
  },

  async checkAndEscalateOverdueComplaints(propertyId, asOfDate = new Date()) {
    const now = new Date(asOfDate);

    // Active complaints past SLA due date that are not escalated
    const overdue = await db
      .select()
      .from(complaints)
      .where(
        and(
          eq(complaints.propertyId, propertyId),
          sql`${complaints.status} IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')`,
          sql`${complaints.slaDueAt} < ${now}`,
          eq(complaints.isEscalated, false)
        )
      );

    const escalated = [];
    for (const c of overdue) {
      const [upd] = await db
        .update(complaints)
        .set({
          isEscalated: true,
          updatedAt: new Date(),
        })
        .where(eq(complaints.id, c.id))
        .returning();

      escalated.push(upd);
    }

    return {
      propertyId,
      escalatedCount: escalated.length,
      escalatedTickets: escalated,
    };
  },

  // ==========================================
  // Task 9.7: Maintenance Staff View
  // ==========================================

  async getMaintenanceJobs(staffUserId, { status } = {}) {
    const conditions = [eq(complaints.assignedToUserId, staffUserId)];
    if (status) conditions.push(eq(complaints.status, status));

    const rows = await db
      .select({
        complaint: complaints,
        resident: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
        },
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(complaints.priority), complaints.slaDueAt);

    return rows.map((r) => ({
      ...r.complaint,
      resident: r.resident,
    }));
  },

  // ==========================================
  // Task 9.8: Feedback, Reopen & Analytics
  // ==========================================

  async submitComplaintFeedback(complaintId, userId, { rating, feedback }) {
    const [complaint] = await db
      .select()
      .from(complaints)
      .where(and(eq(complaints.id, complaintId), eq(complaints.userId, userId)))
      .limit(1);

    if (!complaint) {
      const err = new Error('Complaint not found or unauthorized');
      err.status = 404;
      throw err;
    }

    const [updated] = await db
      .update(complaints)
      .set({
        residentRating: rating,
        residentFeedback: feedback || null,
        status: 'CLOSED',
        updatedAt: new Date(),
      })
      .where(eq(complaints.id, complaintId))
      .returning();

    return updated;
  },

  async reopenComplaint(complaintId, userId, { reason }) {
    const [complaint] = await db
      .select()
      .from(complaints)
      .where(and(eq(complaints.id, complaintId), eq(complaints.userId, userId)))
      .limit(1);

    if (!complaint) {
      const err = new Error('Complaint not found or unauthorized');
      err.status = 404;
      throw err;
    }

    const slaHours = 24; // Expedited 24h SLA for reopened tickets
    const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    const [reopened] = await db
      .update(complaints)
      .set({
        status: 'REOPENED',
        reopenCount: (complaint.reopenCount || 0) + 1,
        reopenReason: reason,
        slaHours,
        slaDueAt,
        updatedAt: new Date(),
      })
      .where(eq(complaints.id, complaintId))
      .returning();

    await this.addComplaintComment(complaintId, userId, {
      comment: `Resident reopened ticket: ${reason}`,
      isInternal: false,
    });

    return reopened;
  },

  async getComplaintAnalytics(propertyId) {
    const allComplaints = await db
      .select()
      .from(complaints)
      .where(eq(complaints.propertyId, propertyId));

    let resolvedCount = 0;
    let openCount = 0;
    let escalatedCount = 0;
    let totalResolutionHours = 0;
    let totalRatings = 0;
    let sumRatings = 0;

    const categoryCounts = {};

    for (const c of allComplaints) {
      categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
      if (c.status === 'RESOLVED' || c.status === 'CLOSED') {
        resolvedCount++;
        if (c.resolvedAt && c.createdAt) {
          const diffHours = (new Date(c.resolvedAt) - new Date(c.createdAt)) / 3600000;
          totalResolutionHours += Math.max(0, diffHours);
        }
      } else {
        openCount++;
      }
      if (c.isEscalated) {
        escalatedCount++;
      }
      if (c.residentRating) {
        totalRatings++;
        sumRatings += c.residentRating;
      }
    }

    const avgResolutionHours =
      resolvedCount > 0 ? (totalResolutionHours / resolvedCount).toFixed(1) : '0';
    const avgSatisfaction = totalRatings > 0 ? (sumRatings / totalRatings).toFixed(1) : '5.0';

    return {
      propertyId,
      totalTickets: allComplaints.length,
      openTickets: openCount,
      resolvedTickets: resolvedCount,
      escalatedTickets: escalatedCount,
      avgResolutionHours: parseFloat(avgResolutionHours),
      avgSatisfactionScore: parseFloat(avgSatisfaction),
      categoryBreakdown: categoryCounts,
    };
  },

  // ==========================================
  // Task 9.9: Outpass / Leave with Guardian & Warden Approval
  // ==========================================

  async createOutpassRequest(propertyId, userId, data) {
    const passNumber = `OUT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;

    const [outpass] = await db
      .insert(outpasses)
      .values({
        propertyId,
        stayId: data.stayId,
        userId,
        passNumber,
        departureTime: new Date(data.departureTime),
        expectedReturnTime: new Date(data.expectedReturnTime),
        destination: data.destination,
        reason: data.reason,
        emergencyContactPhone: data.emergencyContactPhone,
        guardianApprovalStatus: 'PENDING',
        wardenApprovalStatus: 'PENDING',
        status: 'REQUESTED',
      })
      .returning();

    return outpass;
  },

  async guardianDecision(outpassId, decision, { notes } = {}) {
    const [existing] = await db
      .select()
      .from(outpasses)
      .where(eq(outpasses.id, outpassId))
      .limit(1);

    if (!existing) {
      const err = new Error('Outpass request not found');
      err.status = 404;
      throw err;
    }

    const isFullyApproved = decision === 'APPROVED' && existing.wardenApprovalStatus === 'APPROVED';

    const [updated] = await db
      .update(outpasses)
      .set({
        guardianApprovalStatus: decision,
        guardianApprovedAt: new Date(),
        status: decision === 'REJECTED' ? 'REJECTED' : isFullyApproved ? 'APPROVED' : 'REQUESTED',
        updatedAt: new Date(),
      })
      .where(eq(outpasses.id, outpassId))
      .returning();

    return updated;
  },

  async wardenDecision(outpassId, wardenUserId, decision, { notes } = {}) {
    const [existing] = await db
      .select()
      .from(outpasses)
      .where(eq(outpasses.id, outpassId))
      .limit(1);

    if (!existing) {
      const err = new Error('Outpass request not found');
      err.status = 404;
      throw err;
    }

    const isFullyApproved =
      decision === 'APPROVED' &&
      (existing.guardianApprovalStatus === 'APPROVED' ||
        existing.guardianApprovalStatus === 'NOT_REQUIRED');

    const [updated] = await db
      .update(outpasses)
      .set({
        wardenApprovalStatus: decision,
        wardenApprovedBy: wardenUserId,
        wardenApprovedAt: new Date(),
        status: decision === 'REJECTED' ? 'REJECTED' : isFullyApproved ? 'APPROVED' : 'REQUESTED',
        updatedAt: new Date(),
      })
      .where(eq(outpasses.id, outpassId))
      .returning();

    return updated;
  },

  async markOutpassDeparture(outpassId) {
    const [updated] = await db
      .update(outpasses)
      .set({
        status: 'ACTIVE_OUT',
        updatedAt: new Date(),
      })
      .where(eq(outpasses.id, outpassId))
      .returning();
    return updated;
  },

  async markOutpassReturn(outpassId) {
    const [updated] = await db
      .update(outpasses)
      .set({
        status: 'RETURNED',
        actualReturnTime: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(outpasses.id, outpassId))
      .returning();
    return updated;
  },

  async getUserOutpasses(userId) {
    const rows = await db
      .select()
      .from(outpasses)
      .where(eq(outpasses.userId, userId))
      .orderBy(desc(outpasses.createdAt));
    return rows;
  },

  async getPropertyOutpasses(propertyId, { status } = {}) {
    const conditions = [eq(outpasses.propertyId, propertyId)];
    if (status) conditions.push(eq(outpasses.status, status));

    const rows = await db
      .select({
        outpass: outpasses,
        resident: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
        },
      })
      .from(outpasses)
      .leftJoin(users, eq(outpasses.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(outpasses.createdAt));

    return rows.map((r) => ({
      ...r.outpass,
      resident: r.resident,
    }));
  },

  // ==========================================
  // Task 9.10: Visitor Pre-Registration
  // ==========================================

  async createVisitorPreRegistration(propertyId, residentUserId, data) {
    const passCode = `VIS-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;

    const [visitor] = await db
      .insert(visitorPreRegistrations)
      .values({
        propertyId,
        stayId: data.stayId,
        residentUserId,
        passCode,
        visitorName: data.visitorName,
        visitorPhone: data.visitorPhone,
        purpose: data.purpose,
        plannedArrivalTime: new Date(data.plannedArrivalTime),
        plannedDepartureTime: new Date(data.plannedDepartureTime),
        status: 'PRE_REGISTERED',
      })
      .returning();

    return visitor;
  },

  async updateVisitorStatus(visitorId, gateGuardUserId, status) {
    const updateData = {
      status,
      gateApprovedBy: gateGuardUserId,
      updatedAt: new Date(),
    };

    if (status === 'CHECKED_IN') {
      updateData.actualCheckInTime = new Date();
    } else if (status === 'CHECKED_OUT') {
      updateData.actualCheckOutTime = new Date();
    }

    const [updated] = await db
      .update(visitorPreRegistrations)
      .set(updateData)
      .where(eq(visitorPreRegistrations.id, visitorId))
      .returning();

    return updated;
  },

  async getUserVisitors(userId) {
    const rows = await db
      .select()
      .from(visitorPreRegistrations)
      .where(eq(visitorPreRegistrations.residentUserId, userId))
      .orderBy(desc(visitorPreRegistrations.createdAt));
    return rows;
  },

  async getPropertyVisitors(propertyId, { status } = {}) {
    const conditions = [eq(visitorPreRegistrations.propertyId, propertyId)];
    if (status) conditions.push(eq(visitorPreRegistrations.status, status));

    const rows = await db
      .select({
        visitor: visitorPreRegistrations,
        resident: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
        },
      })
      .from(visitorPreRegistrations)
      .leftJoin(users, eq(visitorPreRegistrations.residentUserId, users.id))
      .where(and(...conditions))
      .orderBy(desc(visitorPreRegistrations.createdAt));

    return rows.map((r) => ({
      ...r.visitor,
      resident: r.resident,
    }));
  },
};
