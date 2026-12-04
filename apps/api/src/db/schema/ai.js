import {
  pgTable,
  uuid,
  text,
  integer,
  jsonb,
  timestamp,
  boolean,
  vector,
  index,
} from 'drizzle-orm/pg-core';
import { properties } from './properties.js';
import { listings } from './listings.js';
import { users } from './users.js';

export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    propertyId: uuid('property_id').references(() => properties.id, { onDelete: 'cascade' }),
    mode: text('mode').default('RESIDENT_ASSISTANT').notNull(), // RESIDENT_ASSISTANT, SEARCH_CONCIERGE, OWNER_ASSISTANT
    title: text('title').default('Dormio Assistant').notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_ai_conversations_user').on(table.userId),
    index('idx_ai_conversations_property').on(table.propertyId),
  ]
);

export const aiMessages = pgTable(
  'ai_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .references(() => aiConversations.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').notNull(), // USER, ASSISTANT, SYSTEM, TOOL
    content: text('content').notNull(),
    sources: jsonb('sources').default([]).notNull(),
    provider: text('provider').default('OLLAMA').notNull(), // OLLAMA, GEMINI, GROQ, FALLBACK_RULE
    modelUsed: text('model_used'),
    latencyMs: integer('latency_ms').default(0).notNull(),
    feedbackRating: text('feedback_rating'), // UP, DOWN
    feedbackReason: text('feedback_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_ai_messages_conv').on(table.conversationId)]
);

export const aiActions = pgTable(
  'ai_actions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id').references(() => aiConversations.id, {
      onDelete: 'set null',
    }),
    messageId: uuid('message_id').references(() => aiMessages.id, { onDelete: 'set null' }),
    propertyId: uuid('property_id').references(() => properties.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    toolName: text('tool_name').notNull(),
    params: jsonb('params').default({}).notNull(),
    proposalSummary: text('proposal_summary').notNull(),
    requiresConfirmation: boolean('requires_confirmation').default(true).notNull(),
    status: text('status').default('PROPOSED').notNull(), // PROPOSED, CONFIRMED, EXECUTED, CANCELLED, REJECTED, FAILED
    result: jsonb('result').default({}).notNull(),
    errorMessage: text('error_message'),
    latencyMs: integer('latency_ms').default(0).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    executedAt: timestamp('executed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_ai_actions_user').on(table.userId),
    index('idx_ai_actions_property').on(table.propertyId),
    index('idx_ai_actions_status').on(table.status),
  ]
);

export const knowledgeChunks = pgTable(
  'knowledge_chunks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    sourceType: text('source_type').notNull(), // RULE, FAQ, NOTICE, MENU, HOUSE_POLICY
    sourceId: text('source_id'),
    title: text('title').notNull(),
    content: text('content').notNull(),
    metadata: jsonb('metadata').default({}).notNull(),
    embedding: vector('embedding', { dimensions: 384 }),
    isActive: boolean('is_active').default(true).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_knowledge_chunks_property').on(table.propertyId, table.sourceType)]
);

export const aiReviewSummaries = pgTable('ai_review_summaries', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  listingId: uuid('listing_id').references(() => listings.id, { onDelete: 'cascade' }),
  pros: jsonb('pros').default([]).notNull(),
  cons: jsonb('cons').default([]).notNull(),
  summaryText: text('summary_text').notNull(),
  reviewCountSnapshot: integer('review_count_snapshot').default(0).notNull(),
  generatedBy: text('generated_by').default('qwen3.5:4b').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
