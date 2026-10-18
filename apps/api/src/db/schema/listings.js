import { pgTable, uuid, text, integer, boolean, timestamp, vector } from 'drizzle-orm/pg-core';
import { properties } from './properties.js';

export const listings = pgTable('listings', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('DRAFT'), // DRAFT, PENDING, PUBLISHED, SUSPENDED
  minRentPaise: integer('min_rent_paise').notNull().default(0),
  ratingAvg: integer('rating_avg').notNull().default(0), // multiplied by 10 or float
  ratingCount: integer('rating_count').notNull().default(0),
  verifiedListing: boolean('verified_listing').notNull().default(false),
  cctvMonitored: boolean('cctv_monitored').notNull().default(false),
  genderPolicy: text('gender_policy').notNull().default('COED'), // MALE, FEMALE, COED
  depositPaise: integer('deposit_paise').notNull().default(0),
  noticePeriodDays: integer('notice_period_days').notNull().default(30),
  rejectionReason: text('rejection_reason'),
  freshnessStatus: text('freshness_status').notNull().default('FRESH'), // FRESH, VERIFIED_RECENTLY, STALE
  lastAvailabilityConfirmedAt: timestamp('last_availability_confirmed_at', { withTimezone: true }),
  embedding: vector('embedding', { dimensions: 1536 }),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
