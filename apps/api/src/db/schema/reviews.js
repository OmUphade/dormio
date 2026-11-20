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
import { listings } from './listings.js';
import { users } from './users.js';
import { bookings, stays } from './bookings.js';
import { messSubscriptions } from './mess.js';

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    listingId: uuid('listing_id').references(() => listings.id, { onDelete: 'set null' }),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    stayId: uuid('stay_id').references(() => stays.id, { onDelete: 'set null' }),
    messSubscriptionId: uuid('mess_subscription_id').references(() => messSubscriptions.id, {
      onDelete: 'set null',
    }),
    reviewType: text('review_type').notNull(), // STAY, MESS
    overallRating: integer('overall_rating').notNull(), // 10-50 (e.g. 45 = 4.5 stars)
    cleanliness: integer('cleanliness'), // 1-5
    safety: integer('safety'), // 1-5
    food: integer('food'), // 1-5
    value: integer('value'), // 1-5
    owner: integer('owner'), // 1-5
    taste: integer('taste'), // 1-5
    hygiene: integer('hygiene'), // 1-5
    quantity: integer('quantity'), // 1-5
    title: text('title').notNull(),
    comment: text('comment').notNull(),
    photos: jsonb('photos').default([]).notNull(),
    isVerifiedStay: boolean('is_verified_stay').default(true).notNull(),
    status: text('status').default('PUBLISHED').notNull(), // PUBLISHED, FLAGGED, HIDDEN, REMOVED
    helpfulCount: integer('helpful_count').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userBookingIdx: uniqueIndex('idx_reviews_user_booking').on(table.userId, table.bookingId),
    userMessSubIdx: uniqueIndex('idx_reviews_user_mess_sub').on(
      table.userId,
      table.messSubscriptionId
    ),
  })
);

export const reviewReplies = pgTable('review_replies', {
  id: uuid('id').defaultRandom().primaryKey(),
  reviewId: uuid('review_id')
    .references(() => reviews.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  repliedByUserId: uuid('replied_by_user_id')
    .references(() => users.id, { onDelete: 'set null' })
    .notNull(),
  replyText: text('reply_text').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const moderationReports = pgTable('moderation_reports', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id').references(() => properties.id, { onDelete: 'set null' }),
  reporterUserId: uuid('reporter_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  targetType: text('target_type').notNull(), // LISTING, REVIEW, MESSAGE
  targetId: text('target_id').notNull(),
  reason: text('reason').notNull(), // INACCURATE, SPAM, HARASSMENT, FRAUD, OFFENSIVE, OTHER
  details: text('details').notNull(),
  status: text('status').default('PENDING').notNull(), // PENDING, INVESTIGATING, RESOLVED, DISMISSED
  reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  resolutionNotes: text('resolution_notes'),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
