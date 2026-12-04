/**
 * @file rag-service.js - Property-filtered Knowledge Ingestion & Vector RAG Retrieval (pgvector + lexical hybrid)
 */

import { eq, and, isNull, sql } from 'drizzle-orm';
import { db } from '../../../infra/db.js';
import { knowledgeChunks } from '../../../db/schema/ai.js';
import { rules } from '../../../db/schema/listing-details.js';
import { notices } from '../../../db/schema/communication.js';
import { messMenus } from '../../../db/schema/mess.js';
import { KnowledgeSourceType } from '@dormio/shared';

const EMBED_DIM = 384;

/**
 * Compute an L2-normalized 384-dimensional feature-hash embedding vector.
 * Preserves lexical unigram and bigram cosine similarity deterministically
 * without external API dependencies or offline failures.
 * @param {string} text
 * @returns {number[]}
 */
export function computeLocalEmbedding(text) {
  const vec = new Array(EMBED_DIM).fill(0);
  if (!text || typeof text !== 'string') return vec;

  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

  if (tokens.length === 0) return vec;

  const hashToken = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  };

  for (let i = 0; i < tokens.length; i++) {
    const idx1 = hashToken(tokens[i]) % EMBED_DIM;
    vec[idx1] += 1;
    if (i + 1 < tokens.length) {
      const bigram = `${tokens[i]}_${tokens[i + 1]}`;
      const idx2 = hashToken(bigram) % EMBED_DIM;
      vec[idx2] += 1.25;
    }
  }

  let norm = 0;
  for (let i = 0; i < EMBED_DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < EMBED_DIM; i++) vec[i] = +(vec[i] / norm).toFixed(6);
  }
  return vec;
}

/**
 * Cosine similarity between two equal-length vectors
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number}
 */
export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

export class RagService {
  /**
   * Ingest a single knowledge chunk scoped strictly to a propertyId
   * @param {object} data
   */
  async ingestChunk({ propertyId, sourceType, sourceId = null, title, content, metadata = {} }) {
    if (!propertyId) {
      throw new Error('propertyId is required for tenant-isolated RAG ingestion');
    }

    const embedding = computeLocalEmbedding(`${title} ${content}`);

    const [inserted] = await db
      .insert(knowledgeChunks)
      .values({
        propertyId,
        sourceType,
        sourceId,
        title,
        content,
        metadata,
        embedding,
        isActive: true,
      })
      .returning();

    return inserted;
  }

  /**
   * Ingest property rules, notices, and mess menu into property-scoped knowledge chunks
   * @param {string} propertyId
   */
  async ingestPropertyKnowledge(propertyId) {
    const ingested = [];

    const propRules = await db.select().from(rules).where(eq(rules.propertyId, propertyId));

    for (const r of propRules) {
      const chunk = await this.ingestChunk({
        propertyId,
        sourceType: KnowledgeSourceType.RULE,
        sourceId: r.id,
        title: `House Rule: ${r.title || r.category}`,
        content: r.description || r.title,
      });
      ingested.push(chunk);
    }

    const propNotices = await db.select().from(notices).where(eq(notices.propertyId, propertyId));

    for (const n of propNotices) {
      const chunk = await this.ingestChunk({
        propertyId,
        sourceType: KnowledgeSourceType.NOTICE,
        sourceId: n.id,
        title: `Notice: ${n.title}`,
        content: n.content,
      });
      ingested.push(chunk);
    }

    const propMenus = await db.select().from(messMenus).where(eq(messMenus.propertyId, propertyId));

    for (const m of propMenus) {
      const itemsText = Array.isArray(m.items) ? m.items.join(', ') : JSON.stringify(m.items);
      const chunk = await this.ingestChunk({
        propertyId,
        sourceType: KnowledgeSourceType.MENU,
        sourceId: m.id,
        title: `Mess Menu (${m.dayOfWeek} ${m.mealType})`,
        content: itemsText,
      });
      ingested.push(chunk);
    }

    return { propertyId, ingestedCount: ingested.length };
  }

  /**
   * Retrieve top-K knowledge chunks strictly filtered by propertyId before reaching LLM
   * @param {string} propertyId
   * @param {string} query
   * @param {{ limit?: number, sourceTypes?: string[] }} [opts]
   */
  async retrieveRelevantChunks(propertyId, query, { limit = 5, sourceTypes = null } = {}) {
    if (!propertyId) {
      return [];
    }

    const queryVec = computeLocalEmbedding(query);
    const queryWords = (query || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);

    const rows = await db
      .select({
        id: knowledgeChunks.id,
        propertyId: knowledgeChunks.propertyId,
        sourceType: knowledgeChunks.sourceType,
        sourceId: knowledgeChunks.sourceId,
        title: knowledgeChunks.title,
        content: knowledgeChunks.content,
        embedding: knowledgeChunks.embedding,
      })
      .from(knowledgeChunks)
      .where(
        and(
          eq(knowledgeChunks.propertyId, propertyId),
          eq(knowledgeChunks.isActive, true),
          isNull(knowledgeChunks.deletedAt)
        )
      );

    // Filter out any cross-tenant leak defensively even in mocked environments
    const tenantFiltered = rows.filter((r) => r.propertyId === propertyId);

    const scored = tenantFiltered
      .filter((r) => !sourceTypes || sourceTypes.includes(r.sourceType))
      .map((row) => {
        const vecSim = Array.isArray(row.embedding)
          ? cosineSimilarity(queryVec, row.embedding)
          : cosineSimilarity(queryVec, computeLocalEmbedding(`${row.title} ${row.content}`));

        const lowerText = `${row.title} ${row.content}`.toLowerCase();
        const lexicalHits = queryWords.reduce(
          (acc, w) => (lowerText.includes(w) ? acc + 0.15 : acc),
          0
        );

        return {
          id: row.id,
          sourceType: row.sourceType,
          sourceId: row.sourceId,
          title: row.title,
          content: row.content,
          score: +(vecSim + lexicalHits).toFixed(4),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return scored;
  }
}

export const ragService = new RagService();
