import { eq, and, desc, sql } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { listings } from '../../db/schema/listings.js';
import { properties } from '../../db/schema/properties.js';
import { rooms, beds } from '../../db/schema/units.js';
import {
  media,
  amenities,
  rules,
  curfewRules,
  nearbyPlaces,
} from '../../db/schema/listing-details.js';
import { ListingStatus } from '@dormio/shared';
import { logger } from '../../infra/logger.js';

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .concat('-', Math.random().toString(36).substring(2, 7));
}

export class ListingService {
  /**
   * Create a listing draft for a property
   */
  async createDraft(propertyId, data) {
    const slug = slugify(data.title);

    const [listing] = await db
      .insert(listings)
      .values({
        propertyId,
        slug,
        title: data.title,
        description: data.description || '',
        genderPolicy: data.genderPolicy || 'COED',
        minRentPaise: data.minRentPaise || 0,
        depositPaise: data.depositPaise || 0,
        noticePeriodDays: data.noticePeriodDays || 30,
        status: ListingStatus.DRAFT,
      })
      .returning();

    return listing;
  }

  /**
   * Update listing details
   */
  async updateListing(listingId, data) {
    const updatePayload = {
      updatedAt: new Date(),
    };

    if (data.title !== undefined) updatePayload.title = data.title;
    if (data.description !== undefined) updatePayload.description = data.description;
    if (data.genderPolicy !== undefined) updatePayload.genderPolicy = data.genderPolicy;
    if (data.minRentPaise !== undefined) updatePayload.minRentPaise = data.minRentPaise;
    if (data.depositPaise !== undefined) updatePayload.depositPaise = data.depositPaise;
    if (data.noticePeriodDays !== undefined) updatePayload.noticePeriodDays = data.noticePeriodDays;
    if (data.status !== undefined) updatePayload.status = data.status;

    const [updated] = await db
      .update(listings)
      .set(updatePayload)
      .where(eq(listings.id, listingId))
      .returning();

    return updated;
  }

  /**
   * Get listing by ID with full details (media, rooms, amenities, rules, curfew, nearby places)
   */
  async getListingDetails(listingId) {
    const [listing] = await db.select().from(listings).where(eq(listings.id, listingId)).limit(1);

    if (!listing) return null;

    const [property] = await db
      .select()
      .from(properties)
      .where(eq(properties.id, listing.propertyId))
      .limit(1);

    const [mediaItems, amenityItems, ruleItems, curfewList, nearbyList, roomList] =
      await Promise.all([
        db.select().from(media).where(eq(media.listingId, listingId)).orderBy(media.sortOrder),
        db.select().from(amenities).where(eq(amenities.listingId, listingId)),
        db.select().from(rules).where(eq(rules.listingId, listingId)),
        db.select().from(curfewRules).where(eq(curfewRules.listingId, listingId)).limit(1),
        db.select().from(nearbyPlaces).where(eq(nearbyPlaces.listingId, listingId)),
        db.select().from(rooms).where(eq(rooms.propertyId, listing.propertyId)),
      ]);

    return {
      ...listing,
      property,
      media: mediaItems,
      amenities: amenityItems,
      rules: ruleItems,
      curfew: curfewList[0] || null,
      nearbyPlaces: nearbyList,
      rooms: roomList,
    };
  }

  /**
   * Submit listing for platform verification
   */
  async submitForReview(listingId) {
    const details = await this.getListingDetails(listingId);
    if (!details) {
      throw new Error('Listing not found');
    }

    if (!details.media || details.media.length === 0) {
      throw new Error('Please upload at least one photo before submitting for review');
    }

    if (!details.rooms || details.rooms.length === 0) {
      throw new Error('Please configure at least one room type before submitting');
    }

    const [updated] = await db
      .update(listings)
      .set({
        status: ListingStatus.PENDING_REVIEW,
        rejectionReason: null,
        updatedAt: new Date(),
      })
      .where(eq(listings.id, listingId))
      .returning();

    return updated;
  }

  /**
   * Admin moderation: approve or reject listing
   */
  async moderateListing(listingId, { approved, reason }) {
    const now = new Date();
    const updatePayload = {
      status: approved ? ListingStatus.APPROVED : ListingStatus.REJECTED,
      rejectionReason: approved ? null : reason || 'Listing does not meet verification guidelines',
      updatedAt: now,
    };

    if (approved) {
      updatePayload.publishedAt = now;
      updatePayload.verifiedListing = true;
    }

    const [updated] = await db
      .update(listings)
      .set(updatePayload)
      .where(eq(listings.id, listingId))
      .returning();

    return updated;
  }

  /**
   * Helper: Add amenity
   */
  async addAmenity(listingId, propertyId, data) {
    const [item] = await db
      .insert(amenities)
      .values({
        listingId,
        propertyId,
        category: data.category,
        name: data.name,
        code: data.code,
        icon: data.icon || null,
        isHighlight: Boolean(data.isHighlight),
      })
      .returning();
    return item;
  }

  /**
   * Helper: Add rule
   */
  async addRule(listingId, propertyId, data) {
    const [item] = await db
      .insert(rules)
      .values({
        listingId,
        propertyId,
        title: data.title,
        description: data.description || null,
        ruleType: data.ruleType || 'HOUSE',
        isStrict: Boolean(data.isStrict),
      })
      .returning();
    return item;
  }

  /**
   * Helper: Set curfew rule
   */
  async setCurfewRule(listingId, propertyId, data) {
    await db.delete(curfewRules).where(eq(curfewRules.listingId, listingId));

    const [item] = await db
      .insert(curfewRules)
      .values({
        listingId,
        propertyId,
        hasCurfew: Boolean(data.hasCurfew),
        curfewTime: data.curfewTime || '22:00',
        entryRestrictions: data.entryRestrictions || null,
        guardianApprovalRequired: Boolean(data.guardianApprovalRequired),
      })
      .returning();
    return item;
  }

  /**
   * Helper: Add nearby place
   */
  async addNearbyPlace(listingId, propertyId, data) {
    const [item] = await db
      .insert(nearbyPlaces)
      .values({
        listingId,
        propertyId,
        name: data.name,
        category: data.category || 'COLLEGE',
        distanceMeters: data.distanceMeters || 0,
        walkingMinutes: data.walkingMinutes || 0,
        location:
          data.latitude && data.longitude ? `POINT(${data.longitude} ${data.latitude})` : null,
      })
      .returning();
    return item;
  }
}

export const listingService = new ListingService();
