import {
  pgTable,
  uuid,
  text,
  jsonb,
  boolean,
  integer,
  numeric,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { properties } from './properties.js';
import { users } from './users.js';

export const messProfiles = pgTable('mess_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  cuisineTypes: jsonb('cuisine_types').default([]).notNull(), // ['North Indian', 'South Indian', etc.]
  dietaryType: text('dietary_type').default('VEG_NON_VEG').notNull(), // PURE_VEG, VEG_NON_VEG
  serviceRadiusKm: numeric('service_radius_km').default('5.0').notNull(),
  timings: jsonb('timings').default({}).notNull(), // { breakfast: { start, end }, lunch, snacks, dinner }
  hygieneRating: numeric('hygiene_rating').default('4.5'),
  fssaiNumber: text('fssai_number'),
  skipCutoffHours: integer('skip_cutoff_hours').default(4).notNull(),
  skipRebateAmountPaise: integer('skip_rebate_amount_paise').default(5000).notNull(), // integer paise
  features: jsonb('features').default({}).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messMenus = pgTable('mess_menus', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  dayOfWeek: text('day_of_week').notNull(), // MONDAY..SUNDAY
  mealType: text('meal_type').notNull(), // BREAKFAST, LUNCH, SNACKS, DINNER
  items: jsonb('items').default([]).notNull(), // [{ name, isVeg, isSpecial, description, calories }]
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messPlans = pgTable('mess_plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  planType: text('plan_type').default('MONTHLY').notNull(), // MONTHLY, PER_MEAL, DAY_PASS, TRIAL
  mealsIncluded: jsonb('meals_included').default([]).notNull(), // ['BREAKFAST', 'LUNCH', 'DINNER']
  mealCount: integer('meal_count'), // for count-based cards e.g. 10 or 30
  pricePaise: integer('price_paise').notNull(), // integer paise
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messSubscriptions = pgTable('mess_subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  planId: uuid('plan_id')
    .references(() => messPlans.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').default('PENDING_PAYMENT').notNull(), // PENDING_PAYMENT, ACTIVE, PAUSED, EXPIRED, CANCELLED
  startDate: timestamp('start_date', { withTimezone: true }).defaultNow().notNull(),
  endDate: timestamp('end_date', { withTimezone: true }),
  remainingMeals: integer('remaining_meals'),
  upiUtr: text('upi_utr'),
  amountPaidPaise: integer('amount_paid_paise'),
  paymentVerifiedAt: timestamp('payment_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messCoupons = pgTable('mess_coupons', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  subscriptionId: uuid('subscription_id').references(() => messSubscriptions.id, {
    onDelete: 'set null',
  }),
  tokenCode: text('token_code').notNull().unique(),
  mealType: text('meal_type').default('ANY').notNull(),
  isGuest: boolean('is_guest').default(false).notNull(),
  status: text('status').default('ACTIVE').notNull(), // ACTIVE, REDEEMED, EXPIRED
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  redeemedAt: timestamp('redeemed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const mealScans = pgTable(
  'meal_scans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    subscriptionId: uuid('subscription_id').references(() => messSubscriptions.id, {
      onDelete: 'set null',
    }),
    couponId: uuid('coupon_id').references(() => messCoupons.id, {
      onDelete: 'set null',
    }),
    mealType: text('meal_type').notNull(), // BREAKFAST, LUNCH, SNACKS, DINNER
    scanDate: text('scan_date').notNull(), // YYYY-MM-DD
    scannedByUserId: uuid('scanned_by_user_id').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Strict duplicate meal scan prevention per user per property per mealType per date
    uniqueIndex('idx_meal_scans_duplicate_guard').on(
      table.propertyId,
      table.userId,
      table.mealType,
      table.scanDate
    ),
  ]
);

export const mealSkips = pgTable('meal_skips', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  subscriptionId: uuid('subscription_id')
    .references(() => messSubscriptions.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  skipDate: text('skip_date').notNull(), // YYYY-MM-DD
  mealType: text('meal_type').notNull(), // BREAKFAST, LUNCH, SNACKS, DINNER, FULL_DAY
  rebateAmountPaise: integer('rebate_amount_paise').default(5000).notNull(),
  status: text('status').default('REQUESTED').notNull(), // REQUESTED, APPROVED, CREDITED, REJECTED
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messFeedback = pgTable('mess_feedback', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  date: text('date').notNull(), // YYYY-MM-DD
  mealType: text('meal_type').notNull(),
  rating: integer('rating').notNull(),
  tags: jsonb('tags').default([]).notNull(),
  comment: text('comment'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messAnnouncements = pgTable('mess_announcements', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  isSpecialMeal: boolean('is_special_meal').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messWastageLogs = pgTable('mess_wastage_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  date: text('date').notNull(), // YYYY-MM-DD
  mealType: text('meal_type').notNull(),
  preparedCount: integer('prepared_count').notNull(),
  servedCount: integer('served_count').notNull(),
  wasteKg: numeric('waste_kg').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messInvoices = pgTable('mess_invoices', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  subscriptionId: uuid('subscription_id')
    .references(() => messSubscriptions.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  billingMonth: text('billing_month').notNull(), // YYYY-MM
  baseAmountPaise: integer('base_amount_paise').notNull(),
  rebateAmountPaise: integer('rebate_amount_paise').default(0).notNull(),
  netAmountPaise: integer('net_amount_paise').notNull(),
  status: text('status').default('PENDING').notNull(), // PENDING, PAID, CANCELLED
  upiUtr: text('upi_utr'),
  breakdown: jsonb('breakdown').default({}).notNull(), // { skipsCount, skipsList, planName }
  dueDate: timestamp('due_date', { withTimezone: true }),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
