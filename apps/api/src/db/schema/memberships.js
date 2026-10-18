import { pgTable, uuid, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { users } from './users.js';
import { organizations } from './orgs.js';
import { properties } from './properties.js';

export const orgMembers = pgTable(
  'org_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').notNull().default('MEMBER'), // OWNER, ADMIN, MEMBER
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('org_members_user_org_idx').on(table.organizationId, table.userId)]
);

export const propertyMembers = pgTable(
  'property_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').notNull(), // OWNER, MANAGER, ACCOUNTANT, WARDEN, GUARD, MESS_MANAGER, MAINTENANCE, RESIDENT, SUBSCRIBER, GUARDIAN
    unitId: uuid('unit_id'),
    status: text('status').notNull().default('ACTIVE'), // ACTIVE, PENDING, TERMINATED
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('property_members_user_property_idx').on(
      table.propertyId,
      table.userId,
      table.role
    ),
  ]
);
