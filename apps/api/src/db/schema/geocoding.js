import { pgTable, uuid, text, jsonb, timestamp, geometry } from 'drizzle-orm/pg-core';

export const geocodeCache = pgTable('geocode_cache', {
  id: uuid('id').defaultRandom().primaryKey(),
  query: text('query').notNull().unique(),
  displayName: text('display_name').notNull(),
  lat: text('lat').notNull(),
  lng: text('lng').notNull(),
  location: geometry('location', { type: 'point', mode: 'xy', srid: 4326 }),
  address: jsonb('address').notNull().default({}),
  rawResponse: jsonb('raw_response').default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const placesSeed = pgTable('places_seed', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull().default('LOCALITY'), // CITY, LOCALITY, COLLEGE, TECH_PARK
  cityName: text('city_name').notNull(),
  lat: text('lat').notNull(),
  lng: text('lng').notNull(),
  location: geometry('location', { type: 'point', mode: 'xy', srid: 4326 }),
  aliases: jsonb('aliases').default([]).notNull(), // alternative search terms
  metadata: jsonb('metadata').default({}).notNull(), // pincode, landmark count
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
