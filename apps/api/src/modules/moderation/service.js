import { eq, desc, and } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { organizations } from '../../db/schema/orgs.js';
import { kycDocuments } from '../../db/schema/profiles-kyc.js';
import { listings } from '../../db/schema/listings.js';
import { properties } from '../../db/schema/properties.js';
import { moderationReports, reviews } from '../../db/schema/reviews.js';
import { users } from '../../db/schema/users.js';
import { listingService } from '../listings/service.js';
import { KycStatus, ListingStatus } from '@dormio/shared';

export class ModerationService {
  /**
   * Get all organizations awaiting KYC verification
   */
  async getPendingOwnerKyc() {
    const orgs = await db
      .select()
      .from(organizations)
      .where(eq(organizations.kycStatus, KycStatus.PENDING))
      .orderBy(desc(organizations.createdAt));

    const docs = await db.select().from(kycDocuments);
    const docsByOrg = new Map();
    for (const d of docs) {
      if (!docsByOrg.has(d.userId)) docsByOrg.set(d.userId, []);
      docsByOrg.get(d.userId).push(d);
    }

    return orgs.map((org) => ({
      ...org,
      documents: docsByOrg.get(org.id) || [],
    }));
  }

  /**
   * Review owner KYC
   */
  async reviewOwnerKyc(orgId, { approved, notes = '' }) {
    const status = approved ? KycStatus.VERIFIED : KycStatus.REJECTED;

    const [updated] = await db
      .update(organizations)
      .set({
        kycStatus: status,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, orgId))
      .returning();

    return updated;
  }

  /**
   * Get all property listings pending verification
   */
  async getPendingListings() {
    const pending = await db
      .select({
        listing: listings,
        property: properties,
      })
      .from(listings)
      .innerJoin(properties, eq(listings.propertyId, properties.id))
      .where(eq(listings.status, ListingStatus.PENDING_REVIEW))
      .orderBy(desc(listings.updatedAt));

    return pending.map((p) => ({
      ...p.listing,
      propertyName: p.property.name,
      propertyKind: p.property.kind,
      address: p.property.address,
    }));
  }

  /**
   * Review listing
   */
  async reviewListing(listingId, { approved, reason }) {
    return listingService.moderateListing(listingId, { approved, reason });
  }

  // ==========================================
  // Task 11.4: Report & Moderation Queue
  // ==========================================

  async createReport(reporterUserId, data) {
    const [report] = await db
      .insert(moderationReports)
      .values({
        propertyId: data.propertyId || null,
        reporterUserId,
        targetType: data.targetType,
        targetId: data.targetId,
        reason: data.reason,
        details: data.details,
        status: 'PENDING',
      })
      .returning();

    return report;
  }

  async getReports(query = {}) {
    const conditions = [];
    if (query.status) conditions.push(eq(moderationReports.status, query.status));
    if (query.targetType) conditions.push(eq(moderationReports.targetType, query.targetType));

    const list = await db
      .select({
        report: moderationReports,
        reporterName: users.fullName,
        reporterEmail: users.email,
      })
      .from(moderationReports)
      .innerJoin(users, eq(moderationReports.reporterUserId, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(moderationReports.createdAt));

    return list.map((item) => ({
      ...item.report,
      reporterName: item.reporterName || 'Anonymous',
      reporterEmail: item.reporterEmail,
    }));
  }

  async resolveReport(reportId, reviewerUserId, data) {
    const now = new Date();
    const [report] = await db
      .update(moderationReports)
      .set({
        status: data.status,
        resolutionNotes: data.resolutionNotes || null,
        reviewedBy: reviewerUserId,
        resolvedAt: now,
        updatedAt: now,
      })
      .where(eq(moderationReports.id, reportId))
      .returning();

    if (!report) throw new Error('Report not found');

    // Apply moderation action if specified
    if (data.actionTaken === 'HIDE_CONTENT' && report.targetType === 'REVIEW') {
      await db
        .update(reviews)
        .set({ status: 'HIDDEN', updatedAt: now })
        .where(eq(reviews.id, report.targetId));
    } else if (data.actionTaken === 'SUSPEND_LISTING' && report.targetType === 'LISTING') {
      await db
        .update(listings)
        .set({ status: 'SUSPENDED', updatedAt: now })
        .where(eq(listings.id, report.targetId));
    }

    return report;
  }
}

export const moderationService = new ModerationService();
