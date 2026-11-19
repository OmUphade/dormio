import { pgTable, uuid, text, integer, jsonb, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { properties } from './properties.js';
import { users } from './users.js';
import { rooms, beds } from './units.js';

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
    bedId: uuid('bed_id').references(() => beds.id, { onDelete: 'set null' }),
    moveInDate: text('move_in_date').notNull(), // YYYY-MM-DD
    durationMonths: integer('duration_months').default(11).notNull(),
    status: text('status').default('REQUESTED').notNull(), // REQUESTED, APPROVED, WAITLISTED, REJECTED, TOKEN_PENDING, TOKEN_PAID, CONFIRMED, CANCELLED
    rejectionReason: text('rejection_reason'),
    tokenAmountPaise: integer('token_amount_paise').default(200000).notNull(), // e.g. ₹2,000
    rentMonthlyPaise: integer('rent_monthly_paise').default(0).notNull(),
    depositPaise: integer('deposit_paise').default(0).notNull(),
    upiUtr: text('upi_utr'),
    tokenPaidAt: timestamp('token_paid_at', { withTimezone: true }),
    tokenVerifiedBy: uuid('token_verified_by').references(() => users.id),
    idempotencyKey: text('idempotency_key').unique(),
    details: jsonb('details').default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('idx_bookings_idempotency').on(table.idempotencyKey)]
);

export const stays = pgTable('stays', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  bookingId: uuid('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  bedId: uuid('bed_id').references(() => beds.id, { onDelete: 'set null' }),
  status: text('status').default('PENDING_CHECKIN').notNull(), // PENDING_CHECKIN, ACTIVE, TRANSFER_REQUESTED, NOTICE_SERVED, VACATED
  checkInDate: timestamp('check_in_date', { withTimezone: true }),
  checkOutDate: timestamp('check_out_date', { withTimezone: true }),
  agreementUrl: text('agreement_url'),
  agreementSignedAt: timestamp('agreement_signed_at', { withTimezone: true }),
  checkInChecklist: jsonb('check_in_checklist').default({}).notNull(),
  vacateNoticeDate: timestamp('vacate_notice_date', { withTimezone: true }),
  vacateDate: timestamp('vacate_date', { withTimezone: true }),
  vacateReason: text('vacate_reason'),
  depositRefundAmountPaise: integer('deposit_refund_amount_paise').default(0).notNull(),
  depositDeductionsPaise: integer('deposit_deductions_paise').default(0).notNull(),
  depositDeductionNotes: text('deposit_deduction_notes'),
  depositRefundStatus: text('deposit_refund_status').default('NONE').notNull(), // NONE, PENDING, SETTLED
  depositRefundUtr: text('deposit_refund_utr'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const bookingPolicies = pgTable('booking_policies', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  tokenAmountPaise: integer('token_amount_paise').default(200000).notNull(),
  noticePeriodDays: integer('notice_period_days').default(30).notNull(),
  lockInPeriodMonths: integer('lock_in_period_months').default(3).notNull(),
  cancellationRules: jsonb('cancellation_rules')
    .default([
      { daysBeforeMoveIn: 7, refundPercentage: 100 },
      { daysBeforeMoveIn: 3, refundPercentage: 50 },
      { daysBeforeMoveIn: 0, refundPercentage: 0 },
    ])
    .notNull(),
  agreementTemplate: text('agreement_template'),
  checkInRequirements: jsonb('check_in_requirements')
    .default(['Government Photo ID', 'College or Work Proof', 'Emergency Contact Info'])
    .notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
