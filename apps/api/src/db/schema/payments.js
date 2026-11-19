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
import { rooms, beds } from './units.js';

export const feeStructures = pgTable('fee_structures', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  billingCycleDay: integer('billing_cycle_day').default(1).notNull(),
  dueDayOfMonth: integer('due_day_of_month').default(5).notNull(),
  gracePeriodDays: integer('grace_period_days').default(3).notNull(),
  lateFeeType: text('late_fee_type').default('FIXED').notNull(), // FIXED, DAILY_FIXED, PERCENTAGE_DAILY
  lateFeeAmountPaise: integer('late_fee_amount_paise').default(10000).notNull(), // ₹100
  lateFeeDailyPaise: integer('late_fee_daily_paise').default(5000).notNull(), // ₹50/day
  lateFeeMaxCapPaise: integer('late_fee_max_cap_paise').default(50000).notNull(), // ₹500
  defaultUtilityPaise: integer('default_utility_paise').default(0).notNull(),
  defaultMaintenancePaise: integer('default_maintenance_paise').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const propertyUpiConfigs = pgTable('property_upi_configs', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  upiId: text('upi_id').notNull(),
  payeeName: text('payee_name').notNull(),
  merchantCode: text('merchant_code'),
  accountNumber: text('account_number'),
  ifsc: text('ifsc'),
  isVerified: boolean('is_verified').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const rentInvoices = pgTable('rent_invoices', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  stayId: uuid('stay_id').references(() => stays.id, { onDelete: 'set null' }),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  bedId: uuid('bed_id').references(() => beds.id, { onDelete: 'set null' }),
  invoiceNumber: text('invoice_number').notNull().unique(),
  billingMonth: text('billing_month').notNull(), // YYYY-MM
  type: text('type').default('RENT').notNull(), // RENT, DEPOSIT, TOKEN, UTILITY, DAMAGE
  status: text('status').default('ISSUED').notNull(), // DRAFT, ISSUED, PENDING_VERIFICATION, PAID, OVERDUE, CANCELLED
  baseRentPaise: integer('base_rent_paise').notNull(),
  utilityChargesPaise: integer('utility_charges_paise').default(0).notNull(),
  maintenancePaise: integer('maintenance_paise').default(0).notNull(),
  lateFeePaise: integer('late_fee_paise').default(0).notNull(),
  discountPaise: integer('discount_paise').default(0).notNull(),
  totalAmountPaise: integer('total_amount_paise').notNull(),
  paidAmountPaise: integer('paid_amount_paise').default(0).notNull(),
  balanceAmountPaise: integer('balance_amount_paise').notNull(),
  dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  itemizedBreakdown: jsonb('itemized_breakdown').default({}).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    invoiceId: uuid('invoice_id').references(() => rentInvoices.id, { onDelete: 'set null' }),
    stayId: uuid('stay_id').references(() => stays.id, { onDelete: 'set null' }),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    amountPaise: integer('amount_paise').notNull(),
    paymentMethod: text('payment_method').default('UPI').notNull(), // UPI, CASH, BANK_TRANSFER, CHEQUE
    upiUtr: text('upi_utr'),
    payerUpiId: text('payer_upi_id'),
    status: text('status').default('PENDING_VERIFICATION').notNull(), // PENDING_VERIFICATION, PAID, REJECTED
    verifiedByUserId: uuid('verified_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    verificationMethod: text('verification_method'), // STAFF_MANUAL, BANK_STATEMENT_AUTO, OFFLINE_RECORDING
    rejectionReason: text('rejection_reason'),
    notes: text('notes'),
    receiptNumber: text('receipt_number').unique(),
    receiptUrl: text('receipt_url'),
    proofImageUrl: text('proof_image_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('idx_payments_property_utr').on(table.propertyId, table.upiUtr)]
);

export const depositLedger = pgTable('deposit_ledger', {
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
  entryType: text('entry_type').notNull(), // DEPOSIT_COLLECTED, DEDUCTION_DAMAGE, DEDUCTION_UNPAID_RENT, REFUND_TRANSFER, REFUND_SETTLED
  amountPaise: integer('amount_paise').notNull(), // Positive for credit, negative for debit
  balanceAfterPaise: integer('balance_after_paise').notNull(),
  referenceId: text('reference_id'),
  description: text('description').notNull(),
  createdByUserId: uuid('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const bankStatementImports = pgTable('bank_statement_imports', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  importedByUserId: uuid('imported_by_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  filename: text('filename').notNull(),
  totalRows: integer('total_rows').default(0).notNull(),
  matchedRows: integer('matched_rows').default(0).notNull(),
  unmatchedRows: integer('unmatched_rows').default(0).notNull(),
  rawDetails: jsonb('raw_details').default([]).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
