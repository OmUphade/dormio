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
import { outpasses, visitorPreRegistrations } from './communication.js';

export const curfewRules = pgTable('curfew_rules', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  curfewTime: text('curfew_time').default('22:00').notNull(),
  morningUnlockTime: text('morning_unlock_time').default('06:00').notNull(),
  graceMinutes: integer('grace_minutes').default(15).notNull(),
  lateAction: text('late_action').default('FLAG_LATE').notNull(), // FLAG_LATE, BLOCK, REQUIRE_WARDEN
  notifyGuardianOnExit: boolean('notify_guardian_on_exit').default(true).notNull(),
  notifyGuardianOnLate: boolean('notify_guardian_on_late').default(true).notNull(),
  isEnabled: boolean('is_enabled').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const gateEvents = pgTable(
  'gate_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    stayId: uuid('stay_id').references(() => stays.id, { onDelete: 'set null' }),
    direction: text('direction').notNull(), // ENTRY, EXIT
    passType: text('pass_type').notNull(), // ROTATING_QR, MANUAL_ROOM, OUTPASS, VISITOR_PASS, WALK_IN_VISITOR
    status: text('status').notNull(), // APPROVED, LATE, BLOCKED, DENIED
    minutesLate: integer('minutes_late').default(0).notNull(),
    outpassId: uuid('outpass_id').references(() => outpasses.id, { onDelete: 'set null' }),
    visitorRegistrationId: uuid('visitor_registration_id').references(
      () => visitorPreRegistrations.id,
      { onDelete: 'set null' }
    ),
    visitorName: text('visitor_name'),
    visitorPhone: text('visitor_phone'),
    guardUserId: uuid('guard_user_id')
      .references(() => users.id, { onDelete: 'set null' })
      .notNull(),
    idempotencyKey: text('idempotency_key').unique(),
    notes: text('notes'),
    scannedAt: timestamp('scanned_at', { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    propertyScannedIdx: uniqueIndex('idx_gate_events_property_idempotency').on(
      table.propertyId,
      table.idempotencyKey
    ),
  })
);

export const walkInVisitors = pgTable('walk_in_visitors', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  residentUserId: uuid('resident_user_id').references(() => users.id, { onDelete: 'set null' }),
  residentStayId: uuid('resident_stay_id').references(() => stays.id, { onDelete: 'set null' }),
  visitorName: text('visitor_name').notNull(),
  visitorPhone: text('visitor_phone').notNull(),
  purpose: text('purpose').notNull(),
  idProofType: text('id_proof_type').default('OTHER').notNull(),
  idPhotoUrl: text('id_photo_url'),
  checkInTime: timestamp('check_in_time', { withTimezone: true }).defaultNow().notNull(),
  checkOutTime: timestamp('check_out_time', { withTimezone: true }),
  guardUserId: uuid('guard_user_id')
    .references(() => users.id, { onDelete: 'set null' })
    .notNull(),
  status: text('status').default('CHECKED_IN').notNull(), // CHECKED_IN, CHECKED_OUT, DENIED
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const cameras = pgTable('cameras', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  location: text('location').notNull(),
  rtspPath: text('rtsp_path').notNull(),
  webrtcStreamName: text('webrtc_stream_name').notNull(),
  isOnline: boolean('is_online').default(true).notNull(),
  lastHeartbeatAt: timestamp('last_heartbeat_at', { withTimezone: true }),
  status: text('status').default('ACTIVE').notNull(), // ACTIVE, OFFLINE, MAINTENANCE
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const edgePairingTokens = pgTable('edge_pairing_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  pairedAt: timestamp('paired_at', { withTimezone: true }),
  connectorVersion: text('connector_version'),
  connectorIp: text('connector_ip'),
  status: text('status').default('PENDING').notNull(), // PENDING, PAIRED, REVOKED
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const cctvViewAuditLogs = pgTable('cctv_view_audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  cameraId: uuid('camera_id')
    .references(() => cameras.id, { onDelete: 'cascade' })
    .notNull(),
  viewerUserId: uuid('viewer_user_id')
    .references(() => users.id, { onDelete: 'set null' })
    .notNull(),
  viewerRole: text('viewer_role').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
  durationSeconds: integer('duration_seconds').default(0).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const incidents = pgTable('incidents', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  reporterUserId: uuid('reporter_user_id')
    .references(() => users.id, { onDelete: 'set null' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(), // THEFT, DAMAGE, DISCIPLINE, TRESPASS, SAFETY, OTHER
  severity: text('severity').default('MEDIUM').notNull(), // LOW, MEDIUM, HIGH, CRITICAL
  status: text('status').default('REPORTED').notNull(), // REPORTED, INVESTIGATING, RESOLVED, DISMISSED
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  location: text('location'),
  evidenceUrls: jsonb('evidence_urls').default([]).notNull(),
  linkedCameraId: uuid('linked_camera_id').references(() => cameras.id, { onDelete: 'set null' }),
  linkedGateEventId: uuid('linked_gate_event_id').references(() => gateEvents.id, {
    onDelete: 'set null',
  }),
  resolutionNotes: text('resolution_notes'),
  resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
