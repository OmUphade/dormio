import { eq, and, desc } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { enquiries, visitRequests, savedListings } from '../../db/schema/leads.js';
import { listings } from '../../db/schema/listings.js';
import { properties } from '../../db/schema/properties.js';

export class LeadsService {
  /**
   * Submit an enquiry for a property listing
   */
  async createEnquiry(propertyId, listingId, userId, data) {
    // Spam Throttle: Max 5 enquiries from same phone/email for same property in 1 hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await db
      .select({ id: enquiries.id })
      .from(enquiries)
      .where(and(eq(enquiries.propertyId, propertyId), eq(enquiries.phone, data.phone)));

    if (recent.length >= 5) {
      throw new Error(
        'Enquiry rate limit exceeded. You have reached the maximum 5 enquiries per hour for this property.'
      );
    }

    const [enquiry] = await db
      .insert(enquiries)
      .values({
        propertyId,
        listingId,
        userId: userId || null,
        name: data.name,
        phone: data.phone,
        email: data.email,
        message: data.message || '',
        sharingPreference: data.sharingPreference || null,
        moveInDate: data.moveInDate || null,
        status: 'NEW',
      })
      .returning();

    return enquiry;
  }

  /**
   * Schedule a visit request
   */
  async scheduleVisit(propertyId, listingId, userId, data) {
    const [visit] = await db
      .insert(visitRequests)
      .values({
        propertyId,
        listingId,
        userId: userId || null,
        name: data.name,
        phone: data.phone,
        visitDate: data.visitDate,
        visitTimeSlot: data.visitTimeSlot || 'MORNING',
        status: 'SCHEDULED',
      })
      .returning();

    return visit;
  }

  /**
   * Get owner lead inbox (enquiries and visit requests)
   */
  async getOwnerLeads(propertyId) {
    const [enquiryList, visitList] = await Promise.all([
      db
        .select()
        .from(enquiries)
        .where(eq(enquiries.propertyId, propertyId))
        .orderBy(desc(enquiries.createdAt)),
      db
        .select()
        .from(visitRequests)
        .where(eq(visitRequests.propertyId, propertyId))
        .orderBy(desc(visitRequests.createdAt)),
    ]);

    return {
      enquiries: enquiryList,
      visits: visitList,
    };
  }

  /**
   * Update enquiry status
   */
  async updateEnquiryStatus(enquiryId, status) {
    const [updated] = await db
      .update(enquiries)
      .set({ status })
      .where(eq(enquiries.id, enquiryId))
      .returning();

    return updated;
  }

  /**
   * Toggle saved listing
   */
  async toggleSaveListing(userId, listingId) {
    const [existing] = await db
      .select()
      .from(savedListings)
      .where(and(eq(savedListings.userId, userId), eq(savedListings.listingId, listingId)))
      .limit(1);

    if (existing) {
      await db
        .delete(savedListings)
        .where(and(eq(savedListings.userId, userId), eq(savedListings.listingId, listingId)));
      return { saved: false, action: 'REMOVED' };
    } else {
      await db.insert(savedListings).values({ userId, listingId });
      return { saved: true, action: 'SAVED' };
    }
  }

  /**
   * Get user's saved listings
   */
  async getSavedListings(userId) {
    const rows = await db
      .select({
        saved: savedListings,
        listing: listings,
        property: properties,
      })
      .from(savedListings)
      .innerJoin(listings, eq(savedListings.listingId, listings.id))
      .innerJoin(properties, eq(listings.propertyId, properties.id))
      .where(eq(savedListings.userId, userId))
      .orderBy(desc(savedListings.createdAt));

    return rows.map((r) => ({
      id: r.listing.id,
      slug: r.listing.slug,
      title: r.listing.title,
      kind: r.property.kind,
      city: r.property.address?.city || '',
      locality: r.property.address?.locality || '',
      minRentPaise: r.listing.minRentPaise,
      ratingAvg: r.listing.ratingAvg / 10,
      ratingCount: r.listing.ratingCount,
      verifiedListing: r.listing.verifiedListing,
      savedAt: r.saved.createdAt,
    }));
  }
}

export const leadsService = new LeadsService();
