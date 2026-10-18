import { pgTable, uuid, text, integer, boolean, timestamp, geometry } from 'drizzle-orm/pg-core';
import { listings } from './listings.js';
import { properties } from './properties.js';

export const media = pgTable('media', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  listingId: uuid('listing_id')
    .references(() => listings.id, { onDelete: 'cascade' })
    .notNull(),
  url: text('url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  webpUrl: text('webp_url'),
  type: text('type').notNull().default('IMAGE'), // IMAGE, VIDEO, FLOORPLAN
  caption: text('caption'),
  sortOrder: integer('sort_order').notNull().default(0),
  isCover: boolean('is_cover').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const amenities = pgTable('amenities', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  listingId: uuid('listing_id')
    .references(() => listings.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull().default('ESSENTIAL'), // ESSENTIAL, ROOM, SAFETY, LIFESTYLE
  name: text('name').notNull(),
  code: text('code').notNull(),
  icon: text('icon'),
  isHighlight: boolean('is_highlight').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const rules = pgTable('rules', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  listingId: uuid('listing_id')
    .references(() => listings.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description'),
  ruleType: text('rule_type').notNull().default('HOUSE'), // HOUSE, GATE, VISITOR, DINING, CUSTOM
  isStrict: boolean('is_strict').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const curfewRules = pgTable('curfew_rules', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  listingId: uuid('listing_id')
    .references(() => listings.id, { onDelete: 'cascade' })
    .notNull(),
  hasCurfew: boolean('has_curfew').notNull().default(true),
  curfewTime: text('curfew_time').notNull().default('22:00'),
  entryRestrictions: text('entry_restrictions'),
  guardianApprovalRequired: boolean('guardian_approval_required').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const nearbyPlaces = pgTable('nearby_places', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  listingId: uuid('listing_id')
    .references(() => listings.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  category: text('category').notNull().default('COLLEGE'), // COLLEGE, TRANSIT, IT_PARK, HOSPITAL, MARKET
  distanceMeters: integer('distance_meters').notNull().default(0),
  walkingMinutes: integer('walking_minutes').notNull().default(0),
  location: geometry('location', { type: 'point', mode: 'xy', srid: 4326 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
