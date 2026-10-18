import { pgTable, uuid, text, integer, boolean, timestamp } from 'drizzle-orm/pg-core';
import { properties } from './properties.js';
import { users } from './users.js';

export const blocks = pgTable('blocks', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const floors = pgTable('floors', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  blockId: uuid('block_id').references(() => blocks.id, { onDelete: 'set null' }),
  floorNumber: integer('floor_number').notNull().default(0),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const rooms = pgTable('rooms', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  floorId: uuid('floor_id').references(() => floors.id, { onDelete: 'set null' }),
  roomNumber: text('room_number').notNull(),
  sharingType: text('sharing_type').notNull().default('DOUBLE'), // SINGLE, DOUBLE, TRIPLE, FOUR_PLUS
  gender: text('gender').notNull().default('COED'), // MALE, FEMALE, COED
  rentMonthlyPaise: integer('rent_monthly_paise').notNull().default(0),
  depositPaise: integer('deposit_paise').notNull().default(0),
  hasAttachedWashroom: boolean('has_attached_washroom').notNull().default(false),
  hasAc: boolean('has_ac').notNull().default(false),
  hasBalcony: boolean('has_balcony').notNull().default(false),
  totalBeds: integer('total_beds').notNull().default(1),
  availableBeds: integer('available_beds').notNull().default(1),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const beds = pgTable('beds', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  roomId: uuid('room_id')
    .references(() => rooms.id, { onDelete: 'cascade' })
    .notNull(),
  bedNumber: text('bed_number').notNull(),
  status: text('status').notNull().default('AVAILABLE'), // AVAILABLE, OCCUPIED, RESERVED, MAINTENANCE
  nextVacantAt: timestamp('next_vacant_at', { withTimezone: true }),
  currentResidentId: uuid('current_resident_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
