import { eq, desc } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { organizations } from '../../db/schema/orgs.js';
import { kycDocuments } from '../../db/schema/profiles-kyc.js';
import { listings } from '../../db/schema/listings.js';
import { properties } from '../../db/schema/properties.js';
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
}

export const moderationService = new ModerationService();
