/**
 * @file retention.js - DPDP Act 2023 Data Retention Policy & Automated Purge Job
 */

import { lt } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { gateEvents } from '../../db/schema/security.js';
import { aiConversations, aiActions } from '../../db/schema/ai.js';
import { refreshTokens, authTokens } from '../../db/schema/auth.js';
import { logger } from '../../infra/logger.js';

export const RETENTION_POLICY_DAYS = {
  gateLogs: 365,
  cctvSnapshots: 7,
  aiConversations: 90,
  expiredAuthTokens: 30,
};

/**
 * Computes UTC cutoff date for a given retention window in days.
 * @param {number} days
 * @param {Date} now
 */
export function computeRetentionCutoff(days, now = new Date()) {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

/**
 * Runs idempotent retention cleanup for expired telemetry, AI chats, and auth tokens.
 * Financial payment ledgers remain append-only per statutory tax retention rules.
 */
export async function runRetentionCleanup(now = new Date()) {
  const gateCutoff = computeRetentionCutoff(RETENTION_POLICY_DAYS.gateLogs, now);
  const aiCutoff = computeRetentionCutoff(RETENTION_POLICY_DAYS.aiConversations, now);
  const tokenCutoff = computeRetentionCutoff(RETENTION_POLICY_DAYS.expiredAuthTokens, now);

  const deletedCounts = {
    gateEvents: 0,
    aiConversations: 0,
    aiActions: 0,
    refreshTokens: 0,
    authTokens: 0,
  };

  try {
    const gRes = await db.delete(gateEvents).where(lt(gateEvents.createdAt, gateCutoff));
    deletedCounts.gateEvents = Number(gRes?.rowCount || 0);

    const aiActRes = await db.delete(aiActions).where(lt(aiActions.createdAt, aiCutoff));
    deletedCounts.aiActions = Number(aiActRes?.rowCount || 0);

    const aiConvRes = await db
      .delete(aiConversations)
      .where(lt(aiConversations.updatedAt, aiCutoff));
    deletedCounts.aiConversations = Number(aiConvRes?.rowCount || 0);

    const rtRes = await db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, tokenCutoff));
    deletedCounts.refreshTokens = Number(rtRes?.rowCount || 0);

    const vtRes = await db.delete(authTokens).where(lt(authTokens.expiresAt, tokenCutoff));
    deletedCounts.authTokens = Number(vtRes?.rowCount || 0);
  } catch (err) {
    logger.warn({ err: err.message }, 'DPDP retention sweep completed with partial error');
    throw err;
  }

  return {
    executedAt: now.toISOString(),
    policyDays: RETENTION_POLICY_DAYS,
    deletedCounts,
  };
}
