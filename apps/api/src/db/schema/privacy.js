import { pgTable, uuid, text, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users.js';

/**
 * Explicit DPDP Act 2023 consent records per user & purpose
 */
export const userConsents = pgTable(
  'user_consents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    purpose: text('purpose').notNull(), // CORE_SERVICE | GUARDIAN_COMMUNICATIONS | AI_ASSISTANT | MARKETING_UPDATES
    granted: boolean('granted').notNull().default(false),
    policyVersion: text('policy_version').notNull().default('2026-12-v1'),
    isMinor: boolean('is_minor').notNull().default(false),
    guardianName: text('guardian_name'),
    guardianPhone: text('guardian_phone'),
    guardianConsentedAt: timestamp('guardian_consented_at', { withTimezone: true }),
    ipAddress: text('ip_address'),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_user_consents_user_purpose').on(table.userId, table.purpose)]
);

/**
 * Data Erasure / Deletion Requests under DPDP Act 2023 Section 12
 */
export const dataDeletionRequests = pgTable(
  'data_deletion_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('PENDING'), // PENDING | COMPLETED | REJECTED
    reason: text('reason').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    auditNote: text('audit_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_deletion_requests_user').on(table.userId, table.status)]
);
