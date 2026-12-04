import {
  pgTable,
  uuid,
  text,
  integer,
  jsonb,
  timestamp,
  boolean,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { properties } from './properties.js';
import { users } from './users.js';
import { stays } from './bookings.js';

export const notices = pgTable('notices', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  authorUserId: uuid('author_user_id').references(() => users.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  category: text('category').default('GENERAL').notNull(), // GENERAL, MAINTENANCE, DINING, EVENT, EMERGENCY, RULES
  audienceType: text('audience_type').default('ALL').notNull(), // ALL, RESIDENTS, STAFF, BLOCK, FLOOR
  targetAudienceId: text('target_audience_id'),
  isPinned: boolean('is_pinned').default(false).notNull(),
  isEmergency: boolean('is_emergency').default(false).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  attachments: jsonb('attachments').default([]).notNull(),
  acknowledgmentRequired: boolean('acknowledgment_required').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const circularAcknowledgments = pgTable(
  'circular_acknowledgments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    noticeId: uuid('notice_id')
      .references(() => notices.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('idx_circular_ack_notice_user').on(table.noticeId, table.userId)]
);

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  propertyId: uuid('property_id').references(() => properties.id, { onDelete: 'set null' }),
  type: text('type').notNull(), // NOTICE, COMPLAINT, RENT_DUE, EMERGENCY, OUTPASS, VISITOR, GENERAL
  title: text('title').notNull(),
  message: text('message').notNull(),
  channel: text('channel').default('IN_APP').notNull(), // IN_APP, EMAIL, PUSH
  isRead: boolean('is_read').default(false).notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  emailSent: boolean('email_sent').default(false).notNull(),
  emailDeliveryRetries: integer('email_delivery_retries').default(0).notNull(),
  data: jsonb('data').default({}).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const notificationPreferences = pgTable('notification_preferences', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  emailEnabled: boolean('email_enabled').default(true).notNull(),
  inAppEnabled: boolean('in_app_enabled').default(true).notNull(),
  emergencyOverride: boolean('emergency_override').default(true).notNull(),
  rentReminders: boolean('rent_reminders').default(true).notNull(),
  noticeAlerts: boolean('notice_alerts').default(true).notNull(),
  complaintUpdates: boolean('complaint_updates').default(true).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const emergencyAlerts = pgTable('emergency_alerts', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  createdByUserId: uuid('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  message: text('message').notNull(),
  severity: text('severity').default('CRITICAL').notNull(), // HIGH, CRITICAL
  isActive: boolean('is_active').default(true).notNull(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  acknowledgedCount: integer('acknowledged_count').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const complaints = pgTable('complaints', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  stayId: uuid('stay_id').references(() => stays.id, { onDelete: 'set null' }),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  ticketNumber: text('ticket_number').notNull().unique(),
  category: text('category').notNull(), // PLUMBING, ELECTRICAL, CARPENTRY, CLEANLINESS, INTERNET_WIFI, NOISE_SECURITY, MESS_FOOD, OTHER
  title: text('title').notNull(),
  description: text('description').notNull(),
  priority: text('priority').default('MEDIUM').notNull(), // LOW, MEDIUM, HIGH, URGENT
  status: text('status').default('OPEN').notNull(), // OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED, REOPENED
  assignedToUserId: uuid('assigned_to_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  assignedAt: timestamp('assigned_at', { withTimezone: true }),
  slaHours: integer('sla_hours').default(48).notNull(),
  slaDueAt: timestamp('sla_due_at', { withTimezone: true }).notNull(),
  isEscalated: boolean('is_escalated').default(false).notNull(),
  photos: jsonb('photos').default([]).notNull(),
  resolutionProofPhotos: jsonb('resolution_proof_photos').default([]).notNull(),
  resolutionNotes: text('resolution_notes'),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  residentRating: integer('resident_rating'),
  residentFeedback: text('resident_feedback'),
  reopenCount: integer('reopen_count').default(0).notNull(),
  reopenReason: text('reopen_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const complaintComments = pgTable('complaint_comments', {
  id: uuid('id').defaultRandom().primaryKey(),
  complaintId: uuid('complaint_id')
    .references(() => complaints.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  comment: text('comment').notNull(),
  isInternal: boolean('is_internal').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const outpasses = pgTable('outpasses', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  stayId: uuid('stay_id')
    .references(() => stays.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  passNumber: text('pass_number').notNull().unique(),
  departureTime: timestamp('departure_time', { withTimezone: true }).notNull(),
  expectedReturnTime: timestamp('expected_return_time', { withTimezone: true }).notNull(),
  actualReturnTime: timestamp('actual_return_time', { withTimezone: true }),
  destination: text('destination').notNull(),
  reason: text('reason').notNull(),
  emergencyContactPhone: text('emergency_contact_phone').notNull(),
  guardianApprovalStatus: text('guardian_approval_status').default('PENDING').notNull(), // PENDING, APPROVED, REJECTED, NOT_REQUIRED
  guardianApprovedAt: timestamp('guardian_approved_at', { withTimezone: true }),
  wardenApprovalStatus: text('warden_approval_status').default('PENDING').notNull(), // PENDING, APPROVED, REJECTED
  wardenApprovedBy: uuid('warden_approved_by').references(() => users.id, { onDelete: 'set null' }),
  wardenApprovedAt: timestamp('warden_approved_at', { withTimezone: true }),
  status: text('status').default('REQUESTED').notNull(), // REQUESTED, APPROVED, REJECTED, ACTIVE_OUT, RETURNED, EXPIRED
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const visitorPreRegistrations = pgTable('visitor_pre_registrations', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  stayId: uuid('stay_id')
    .references(() => stays.id, { onDelete: 'cascade' })
    .notNull(),
  residentUserId: uuid('resident_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  passCode: text('pass_code').notNull().unique(),
  visitorName: text('visitor_name').notNull(),
  visitorPhone: text('visitor_phone').notNull(),
  purpose: text('purpose').notNull(),
  plannedArrivalTime: timestamp('planned_arrival_time', { withTimezone: true }).notNull(),
  plannedDepartureTime: timestamp('planned_departure_time', { withTimezone: true }).notNull(),
  actualCheckInTime: timestamp('actual_check_in_time', { withTimezone: true }),
  actualCheckOutTime: timestamp('actual_check_out_time', { withTimezone: true }),
  status: text('status').default('PRE_REGISTERED').notNull(), // PRE_REGISTERED, CHECKED_IN, CHECKED_OUT, DENIED, CANCELLED
  gateApprovedBy: uuid('gate_approved_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const pushSubscriptions = pgTable('push_subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  propertyId: uuid('property_id').references(() => properties.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  userAgent: text('user_agent'),
  isActive: boolean('is_active').default(true).notNull(),
  lastPushedAt: timestamp('last_pushed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
