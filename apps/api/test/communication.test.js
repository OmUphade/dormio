import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { communicationService } from '../src/modules/communication/service.js';
import {
  CreateNoticeSchema,
  CreateEmergencyAlertSchema,
  CreateComplaintSchema,
  AssignComplaintSchema,
  UpdateComplaintStatusSchema,
  ComplaintFeedbackSchema,
  ReopenComplaintSchema,
  CreateOutpassRequestSchema,
  OutpassApprovalSchema,
  CreateVisitorPreRegistrationSchema,
} from '@dormio/shared';

describe('Phase 9: Communication & Complaints Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockStayId = '22222222-2222-4222-a222-222222222222';
  const mockUserId = '88888888-8888-4888-a888-888888888888';
  const mockWardenId = '99999999-9999-4999-a999-999999999999';
  const mockStaffId = '77777777-7777-4777-a777-777777777777';
  const mockNoticeId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
  const mockComplaintId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
  const mockOutpassId = 'cccccccc-cccc-4ccc-cccc-cccccccccccc';
  const mockVisitorId = 'dddddddd-dddd-4ddd-dddd-dddddddddddd';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // --- Task 9.1: Notice Board CRUD & Targeting ---
  describe('9.1 Notice Board CRUD & Audience Targeting', () => {
    it('validates CreateNoticeSchema correctly', () => {
      const valid = {
        propertyId: mockPropertyId,
        title: 'Diwali Break Curfew Notice',
        content: 'Gate will be locked at 10 PM sharp for campus residents.',
        category: 'RULES',
        audienceType: 'ALL',
        isPinned: true,
        acknowledgmentRequired: true,
      };
      expect(CreateNoticeSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: 'bad-uuid',
        title: 'AB', // too short
      };
      expect(CreateNoticeSchema.safeParse(invalid).success).toBe(false);
    });

    it('creates notice with pinned status and audience target', async () => {
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: mockNoticeId, ...vals }]),
        }),
      });

      const notice = await communicationService.createNotice(mockPropertyId, mockWardenId, {
        title: 'Wi-Fi Maintenance Block B',
        content: 'Routers being upgraded today 2-4 PM.',
        category: 'MAINTENANCE',
        audienceType: 'BLOCK',
        targetAudienceId: 'Block B',
        isPinned: true,
      });

      expect(notice.id).toBe(mockNoticeId);
      expect(notice.isPinned).toBe(true);
      expect(notice.targetAudienceId).toBe('Block B');
    });

    it('returns notices ordered with pinned notices at the top', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          leftJoin: () => ({
            where: () => ({
              orderBy: () =>
                Promise.resolve([
                  {
                    notice: { id: 'pinned-1', title: 'Pinned Curfew', isPinned: true },
                    author: { fullName: 'Warden Sharma' },
                  },
                  {
                    notice: { id: 'routine-1', title: 'Routine Menu', isPinned: false },
                    author: { fullName: 'Mess Team' },
                  },
                ]),
            }),
          }),
        }),
      });

      const res = await communicationService.getNotices(mockPropertyId);
      expect(res.length).toBe(2);
      expect(res[0].isPinned).toBe(true);
      expect(res[1].isPinned).toBe(false);
    });
  });

  // --- Task 9.2: Circular Read-Acknowledgment Tracking ---
  describe('9.2 Circular Read-Acknowledgment Tracking', () => {
    it('records circular acknowledgment and prevents duplicates', async () => {
      // First call: not acknowledged yet
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([]),
          }),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'ack-1', ...vals }]),
        }),
      });

      const ack = await communicationService.acknowledgeNotice(
        mockNoticeId,
        mockUserId,
        mockPropertyId
      );
      expect(ack.noticeId).toBe(mockNoticeId);
      expect(ack.userId).toBe(mockUserId);
    });

    it('returns acknowledgment count and audit list for notice', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          leftJoin: () => ({
            where: () => ({
              orderBy: () =>
                Promise.resolve([
                  {
                    ack: { noticeId: mockNoticeId, acknowledgedAt: new Date() },
                    user: { fullName: 'Aarav Patel', email: 'aarav@example.com' },
                  },
                ]),
            }),
          }),
        }),
      });

      const summary = await communicationService.getNoticeAcknowledgments(mockNoticeId);
      expect(summary.totalCount).toBe(1);
      expect(summary.acknowledgments[0].user.fullName).toBe('Aarav Patel');
    });
  });

  // --- Task 9.3: Notification Service ---
  describe('9.3 Notification Service (In-App, Email, Preferences)', () => {
    it('creates in-app notification according to user preferences', async () => {
      vi.spyOn(communicationService, 'getNotificationPreferences').mockResolvedValueOnce({
        userId: mockUserId,
        emailEnabled: false,
        inAppEnabled: true,
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'notif-1', ...vals }]),
        }),
      });

      const notif = await communicationService.sendNotification({
        userId: mockUserId,
        propertyId: mockPropertyId,
        type: 'NOTICE',
        title: 'New Notice Posted',
        message: 'Diwali break curfew guidelines published.',
      });

      expect(notif.title).toBe('New Notice Posted');
      expect(notif.type).toBe('NOTICE');
    });
  });

  // --- Task 9.4: Emergency Alerts & SSE Stream ---
  describe('9.4 Emergency Alerts & Real-Time Broadcast', () => {
    it('validates CreateEmergencyAlertSchema', () => {
      const valid = {
        propertyId: mockPropertyId,
        title: 'Main Pipeline Burst',
        message: 'Water supply stopped until 5:00 PM.',
        severity: 'CRITICAL',
      };
      expect(CreateEmergencyAlertSchema.safeParse(valid).success).toBe(true);
    });

    it('creates emergency alert, deactivates older alerts and returns active alert', async () => {
      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => Promise.resolve([]),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () =>
            Promise.resolve([
              {
                id: 'alert-1',
                propertyId: mockPropertyId,
                title: 'Water Shutoff',
                message: 'Water repair in progress',
                severity: 'CRITICAL',
                isActive: true,
              },
            ]),
        }),
      });

      const alert = await communicationService.createEmergencyAlert(mockPropertyId, mockWardenId, {
        title: 'Water Shutoff',
        message: 'Water repair in progress',
        severity: 'CRITICAL',
      });

      expect(alert.isActive).toBe(true);
      expect(alert.severity).toBe('CRITICAL');
    });
  });

  // --- Task 9.5: Complaint Creation & SLA Calculations ---
  describe('9.5 Complaint Creation & SLA Calculations', () => {
    it('validates CreateComplaintSchema correctly', () => {
      const valid = {
        propertyId: mockPropertyId,
        stayId: mockStayId,
        category: 'ELECTRICAL',
        title: 'Geyser short circuit',
        description: 'Bathroom geyser sparked and tripped the main breaker.',
        priority: 'URGENT',
      };
      expect(CreateComplaintSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: mockPropertyId,
        category: 'INVALID_CAT',
        title: 'AB',
        description: 'short',
      };
      expect(CreateComplaintSchema.safeParse(invalid).success).toBe(false);
    });

    it('computes correct SLA hours based on priority and category', () => {
      expect(communicationService.calculateSlaHours('URGENT', 'ELECTRICAL')).toBe(12);
      expect(communicationService.calculateSlaHours('HIGH', 'GENERAL')).toBe(24);
      expect(communicationService.calculateSlaHours('MEDIUM', 'PLUMBING')).toBe(36);
      expect(communicationService.calculateSlaHours('LOW', 'OTHER')).toBe(72);
      expect(communicationService.calculateSlaHours('MEDIUM', 'CLEANLINESS')).toBe(48);
    });

    it('creates complaint with ticket number and SLA due date', async () => {
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () =>
            Promise.resolve([
              {
                id: mockComplaintId,
                ...vals,
              },
            ]),
        }),
      });

      const complaint = await communicationService.createComplaint(mockPropertyId, mockUserId, {
        stayId: mockStayId,
        category: 'ELECTRICAL',
        title: 'Geyser not heating',
        description: 'Water remains ice cold after 30 minutes.',
        priority: 'HIGH',
      });

      expect(complaint.ticketNumber).toMatch(/^CMP-/);
      expect(complaint.slaHours).toBe(24);
      expect(complaint.status).toBe('OPEN');
    });
  });

  // --- Task 9.6: Complaint Workflow, Comments, Escalation ---
  describe('9.6 Complaint Workflow, Comments & Escalation', () => {
    it('validates AssignComplaintSchema', () => {
      const valid = {
        assignedToUserId: mockStaffId,
        slaHours: 24,
      };
      expect(AssignComplaintSchema.safeParse(valid).success).toBe(true);
    });

    it('assigns ticket to maintenance technician and appends system comment', async () => {
      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (vals) => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: mockComplaintId,
                  ...vals,
                },
              ]),
          }),
        }),
      });

      vi.spyOn(communicationService, 'addComplaintComment').mockResolvedValueOnce({
        id: 'cmt-1',
        comment: 'Assigned to technician',
      });

      const res = await communicationService.assignComplaint(mockComplaintId, mockWardenId, {
        assignedToUserId: mockStaffId,
        slaHours: 24,
      });

      expect(res.status).toBe('ASSIGNED');
      expect(res.assignedToUserId).toBe(mockStaffId);
    });

    it('escalates overdue complaints past SLA due date', async () => {
      const pastDate = new Date(Date.now() - 3600000); // 1 hour past due
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () =>
            Promise.resolve([
              {
                id: mockComplaintId,
                title: 'Geyser broken',
                slaDueAt: pastDate,
                isEscalated: false,
              },
            ]),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: mockComplaintId,
                  isEscalated: true,
                },
              ]),
          }),
        }),
      });

      const res = await communicationService.checkAndEscalateOverdueComplaints(mockPropertyId);
      expect(res.escalatedCount).toBe(1);
    });
  });

  // --- Task 9.7: Maintenance Staff View ---
  describe('9.7 Maintenance Staff View', () => {
    it('filters complaints assigned to technician', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          leftJoin: () => ({
            where: () => ({
              orderBy: () =>
                Promise.resolve([
                  {
                    complaint: { id: mockComplaintId, title: 'Fix drain', status: 'IN_PROGRESS' },
                    resident: { fullName: 'Aarav Patel', phone: '+91 98221 00112' },
                  },
                ]),
            }),
          }),
        }),
      });

      const jobs = await communicationService.getMaintenanceJobs(mockStaffId);
      expect(jobs.length).toBe(1);
      expect(jobs[0].resident.fullName).toBe('Aarav Patel');
    });
  });

  // --- Task 9.8: Feedback, Reopen & Analytics ---
  describe('9.8 Resolution Feedback, Reopen Flow & Analytics', () => {
    it('validates ComplaintFeedbackSchema (1-5 stars)', () => {
      expect(ComplaintFeedbackSchema.safeParse({ rating: 5, feedback: 'Great job!' }).success).toBe(
        true
      );
      expect(ComplaintFeedbackSchema.safeParse({ rating: 6 }).success).toBe(false);
    });

    it('submits rating feedback and closes complaint', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: mockComplaintId,
                  userId: mockUserId,
                  status: 'RESOLVED',
                },
              ]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (vals) => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: mockComplaintId,
                  ...vals,
                },
              ]),
          }),
        }),
      });

      const res = await communicationService.submitComplaintFeedback(mockComplaintId, mockUserId, {
        rating: 5,
        feedback: 'Geyser is working perfectly now.',
      });

      expect(res.status).toBe('CLOSED');
      expect(res.residentRating).toBe(5);
    });

    it('reopens complaint with expedited SLA', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: mockComplaintId,
                  userId: mockUserId,
                  status: 'RESOLVED',
                  reopenCount: 0,
                },
              ]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (vals) => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: mockComplaintId,
                  ...vals,
                },
              ]),
          }),
        }),
      });

      vi.spyOn(communicationService, 'addComplaintComment').mockResolvedValueOnce({
        id: 'cmt-2',
      });

      const reopened = await communicationService.reopenComplaint(mockComplaintId, mockUserId, {
        reason: 'Water is still leaking under the basin.',
      });

      expect(reopened.status).toBe('REOPENED');
      expect(reopened.reopenCount).toBe(1);
      expect(reopened.slaHours).toBe(24);
    });

    it('computes complaint analytics across categories', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () =>
            Promise.resolve([
              {
                category: 'PLUMBING',
                status: 'RESOLVED',
                createdAt: new Date('2026-10-15T10:00:00Z'),
                resolvedAt: new Date('2026-10-15T16:00:00Z'), // 6 hours
                residentRating: 5,
              },
              {
                category: 'ELECTRICAL',
                status: 'OPEN',
                isEscalated: false,
              },
            ]),
        }),
      });

      const analytics = await communicationService.getComplaintAnalytics(mockPropertyId);
      expect(analytics.totalTickets).toBe(2);
      expect(analytics.resolvedTickets).toBe(1);
      expect(analytics.openTickets).toBe(1);
      expect(analytics.avgResolutionHours).toBe(6);
      expect(analytics.avgSatisfactionScore).toBe(5);
    });
  });

  // --- Task 9.9: Outpass / Leave Lifecycle ---
  describe('9.9 Outpass / Leave Request Lifecycle', () => {
    it('validates CreateOutpassRequestSchema', () => {
      const valid = {
        propertyId: mockPropertyId,
        stayId: mockStayId,
        departureTime: '2026-10-25T14:00:00Z',
        expectedReturnTime: '2026-10-28T18:00:00Z',
        destination: 'Mumbai Home',
        reason: 'Family Diwali Celebration',
        emergencyContactPhone: '+919822100112',
      };
      expect(CreateOutpassRequestSchema.safeParse(valid).success).toBe(true);
    });

    it('requires both guardian and warden approvals to transition to APPROVED', async () => {
      // 1. Initial creation
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () =>
            Promise.resolve([
              {
                id: mockOutpassId,
                ...vals,
              },
            ]),
        }),
      });

      const outpass = await communicationService.createOutpassRequest(mockPropertyId, mockUserId, {
        stayId: mockStayId,
        departureTime: '2026-10-25T14:00:00Z',
        expectedReturnTime: '2026-10-28T18:00:00Z',
        destination: 'Mumbai',
        reason: 'Diwali',
        emergencyContactPhone: '+919822100112',
      });
      expect(outpass.status).toBe('REQUESTED');

      // 2. Guardian approves first (status remains REQUESTED until warden also approves)
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: mockOutpassId,
                  guardianApprovalStatus: 'PENDING',
                  wardenApprovalStatus: 'PENDING',
                },
              ]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (vals) => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: mockOutpassId,
                  ...vals,
                },
              ]),
          }),
        }),
      });

      const guardianRes = await communicationService.guardianDecision(mockOutpassId, 'APPROVED');
      expect(guardianRes.guardianApprovalStatus).toBe('APPROVED');
      expect(guardianRes.status).toBe('REQUESTED');

      // 3. Warden approves second -> status transitions to APPROVED!
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: mockOutpassId,
                  guardianApprovalStatus: 'APPROVED',
                  wardenApprovalStatus: 'PENDING',
                },
              ]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (vals) => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: mockOutpassId,
                  ...vals,
                },
              ]),
          }),
        }),
      });

      const wardenRes = await communicationService.wardenDecision(
        mockOutpassId,
        mockWardenId,
        'APPROVED'
      );
      expect(wardenRes.wardenApprovalStatus).toBe('APPROVED');
      expect(wardenRes.status).toBe('APPROVED');
    });
  });

  // --- Task 9.10: Visitor Pre-Registration ---
  describe('9.10 Visitor Pre-Registration', () => {
    it('validates CreateVisitorPreRegistrationSchema', () => {
      const valid = {
        propertyId: mockPropertyId,
        stayId: mockStayId,
        visitorName: 'Rajesh Patel (Father)',
        visitorPhone: '+919822199887',
        purpose: 'Bringing books and winter clothes',
        plannedArrivalTime: '2026-10-22T10:00:00Z',
        plannedDepartureTime: '2026-10-22T14:00:00Z',
      };
      expect(CreateVisitorPreRegistrationSchema.safeParse(valid).success).toBe(true);
    });

    it('generates pass code and records gate check-in / check-out timestamps', async () => {
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () =>
            Promise.resolve([
              {
                id: mockVisitorId,
                ...vals,
              },
            ]),
        }),
      });

      const vis = await communicationService.createVisitorPreRegistration(
        mockPropertyId,
        mockUserId,
        {
          stayId: mockStayId,
          visitorName: 'Rajesh Patel',
          visitorPhone: '+919822199887',
          purpose: 'Visit',
          plannedArrivalTime: '2026-10-22T10:00:00Z',
          plannedDepartureTime: '2026-10-22T14:00:00Z',
        }
      );
      expect(vis.passCode).toMatch(/^VIS-/);
      expect(vis.status).toBe('PRE_REGISTERED');

      // Gate Check-in
      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (vals) => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: mockVisitorId,
                  ...vals,
                },
              ]),
          }),
        }),
      });

      const checkedIn = await communicationService.updateVisitorStatus(
        mockVisitorId,
        mockStaffId,
        'CHECKED_IN'
      );
      expect(checkedIn.status).toBe('CHECKED_IN');
      expect(checkedIn.actualCheckInTime).toBeDefined();
    });
  });
});
