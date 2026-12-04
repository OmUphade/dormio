/**
 * @file service.js - DPDP Act 2023 Consent, Data Portability Export & Account Erasure
 */

import { eq, and } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import {
  users,
  userProfiles,
  userConsents,
  dataDeletionRequests,
  bookings,
  stays,
  complaints,
  outpasses,
  messSubscriptions,
  reviews,
  pushSubscriptions,
  refreshTokens,
  auditLogs,
} from '../../db/schema/index.js';
import { RETENTION_POLICY_DAYS } from './retention.js';

export const privacyService = {
  getRetentionSchedule() {
    return [
      {
        category: 'Gate Entry/Exit Logs',
        retentionDays: RETENTION_POLICY_DAYS.gateLogs,
        legalBasis: 'Campus physical safety & curfew accountability',
      },
      {
        category: 'CCTV Camera Event Snapshots',
        retentionDays: RETENTION_POLICY_DAYS.cctvSnapshots,
        legalBasis: 'Incident evidence only (no continuous video stored)',
      },
      {
        category: 'AI Assistant Conversations & Actions',
        retentionDays: RETENTION_POLICY_DAYS.aiConversations,
        legalBasis: 'Service quality audit & prompt safety review',
      },
      {
        category: 'Expired Session & Verification Tokens',
        retentionDays: RETENTION_POLICY_DAYS.expiredAuthTokens,
        legalBasis: 'Security hygiene & minimization',
      },
      {
        category: 'Financial Receipts & UPI Ledger Entries',
        retentionDays: 2920, // 8 years statutory Indian accounting retention (anonymized upon erasure)
        legalBasis: 'Statutory financial & GST audit retention',
      },
    ];
  },

  async getConsents(userId) {
    return db.select().from(userConsents).where(eq(userConsents.userId, userId));
  },

  /**
   * Updates explicit DPDP consents, enforcing verified guardian details for minors (<18).
   */
  async updateConsents(userId, payload, ipAddress = null) {
    const { isMinor = false, guardianName, guardianPhone, consents = [] } = payload;

    if (isMinor && (!guardianName || !guardianPhone)) {
      const err = new Error(
        'Guardian name and phone are mandatory under DPDP Section 9 for residents under 18.'
      );
      err.status = 422;
      throw err;
    }

    const now = new Date();
    const results = [];

    for (const item of consents) {
      const [existing] = await db
        .select()
        .from(userConsents)
        .where(and(eq(userConsents.userId, userId), eq(userConsents.purpose, item.purpose)))
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(userConsents)
          .set({
            granted: item.granted,
            policyVersion: item.policyVersion || '2026-12-v1',
            isMinor,
            guardianName: isMinor ? guardianName : existing.guardianName,
            guardianPhone: isMinor ? guardianPhone : existing.guardianPhone,
            guardianConsentedAt: isMinor ? now : existing.guardianConsentedAt,
            ipAddress,
            withdrawnAt: item.granted ? null : now,
            updatedAt: now,
          })
          .where(eq(userConsents.id, existing.id))
          .returning();
        results.push(updated);
      } else {
        const [inserted] = await db
          .insert(userConsents)
          .values({
            userId,
            purpose: item.purpose,
            granted: item.granted,
            policyVersion: item.policyVersion || '2026-12-v1',
            isMinor,
            guardianName: isMinor ? guardianName : null,
            guardianPhone: isMinor ? guardianPhone : null,
            guardianConsentedAt: isMinor ? now : null,
            ipAddress,
            withdrawnAt: item.granted ? null : now,
          })
          .returning();
        results.push(inserted);
      }
    }

    return results;
  },

  /**
   * Exports all personal data held for the user in portable JSON format (strips internal credentials).
   */
  async exportUserData(userId) {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      const err = new Error('User account not found');
      err.status = 404;
      throw err;
    }

    const { passwordHash: _ignoredHash, ...safeUser } = user;

    const [
      profileRows,
      consentRows,
      bookingRows,
      stayRows,
      complaintRows,
      outpassRows,
      messRows,
      reviewRows,
    ] = await Promise.all([
      db.select().from(userProfiles).where(eq(userProfiles.userId, userId)),
      db.select().from(userConsents).where(eq(userConsents.userId, userId)),
      db.select().from(bookings).where(eq(bookings.userId, userId)),
      db.select().from(stays).where(eq(stays.userId, userId)),
      db.select().from(complaints).where(eq(complaints.userId, userId)),
      db.select().from(outpasses).where(eq(outpasses.userId, userId)),
      db.select().from(messSubscriptions).where(eq(messSubscriptions.userId, userId)),
      db.select().from(reviews).where(eq(reviews.userId, userId)),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      policyVersion: '2026-12-v1',
      account: safeUser,
      profile: profileRows[0] || null,
      consents: consentRows,
      bookings: bookingRows,
      stays: stayRows,
      complaints: complaintRows,
      outpasses: outpassRows,
      messSubscriptions: messRows,
      reviews: reviewRows,
    };
  },

  /**
   * Executes DPDP right-to-erasure workflow inside a transaction:
   * - Records deletion audit ticket
   * - Anonymizes user PII while keeping statutory ledger integrity intact
   * - Revokes sessions & Web Push subscriptions
   */
  async requestAndEraseAccount(userId, { reason }, ipAddress = null) {
    const now = new Date();
    const anonymizedTag = userId.slice(0, 8);

    const requestRecord = await db.transaction(async (tx) => {
      const [reqRow] = await tx
        .insert(dataDeletionRequests)
        .values({
          userId,
          status: 'COMPLETED',
          reason,
          completedAt: now,
          auditNote: 'DPDP automated PII erasure and session revocation completed.',
        })
        .returning();

      await tx
        .update(users)
        .set({
          email: `erased-${anonymizedTag}@erased.dormio.invalid`,
          phone: `+9100000000`,
          fullName: `Erased User ${anonymizedTag}`,
          passwordHash: null,
          status: 'ERASED',
          avatarUrl: null,
          updatedAt: now,
        })
        .where(eq(users.id, userId));

      await tx
        .update(userProfiles)
        .set({
          avatarUrl: null,
          emergencyContactName: null,
          emergencyContactPhone: null,
          guardianName: null,
          guardianPhone: null,
          updatedAt: now,
        })
        .where(eq(userProfiles.userId, userId));

      await tx
        .update(pushSubscriptions)
        .set({ isActive: false, updatedAt: now })
        .where(eq(pushSubscriptions.userId, userId));

      await tx.delete(refreshTokens).where(eq(refreshTokens.userId, userId));

      await tx.insert(auditLogs).values({
        actorUserId: userId,
        action: 'DPDP_ERASURE_COMPLETED',
        subjectType: 'User',
        subjectId: userId,
        details: { reason, ipAddress },
      });

      return reqRow;
    });

    return {
      success: true,
      request: requestRecord,
    };
  },
};
