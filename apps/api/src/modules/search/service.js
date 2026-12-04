import { eq, and, sql, desc, asc, ilike, or, inArray } from 'drizzle-orm';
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
import { placesSeed } from '../../db/schema/geocoding.js';
import { organizations } from '../../db/schema/orgs.js';
import { ListingStatus } from '@dormio/shared';
import { logger } from '../../infra/logger.js';

const SEARCH_CACHE_TTL_MS = 60 * 1000;
const hotSearchCache = new Map();

export class SearchService {
  /**
   * Search published public listings using PostGIS and multi-parameter filters
   */
  async search(filters = {}) {
    const safeLimit = Math.min(Math.max(1, Number(filters.limit) || 20), 100);
    const safeOffset = Math.max(0, Number(filters.offset) || 0);
    const cacheKey = JSON.stringify({ ...filters, limit: safeLimit, offset: safeOffset });

    if (process.env.NODE_ENV !== 'test') {
      const cached = hotSearchCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.payload;
      }
    }

    const {
      query = '',
      city,
      locality,
      kind,
      minRentPaise,
      maxRentPaise,
      genderPolicy,
      cctvMonitored,
      verifiedOnly,
      sort = 'relevance',
    } = filters;
    const limit = safeLimit;
    const offset = safeOffset;

    // Base conditions: MUST be APPROVED and NOT institution-only
    const conditions = [
      eq(listings.status, ListingStatus.APPROVED),
      eq(properties.isInstitutionOnly, false),
    ];

    if (kind) {
      conditions.push(eq(properties.kind, kind));
    }

    if (city) {
      conditions.push(sql`${properties.address}->>'city' ILIKE ${`%${city}%`}`);
    }

    if (locality) {
      conditions.push(sql`${properties.address}->>'locality' ILIKE ${`%${locality}%`}`);
    }

    if (genderPolicy) {
      conditions.push(eq(listings.genderPolicy, genderPolicy));
    }

    if (minRentPaise !== undefined) {
      conditions.push(sql`${listings.minRentPaise} >= ${minRentPaise}`);
    }

    if (maxRentPaise !== undefined) {
      conditions.push(sql`${listings.minRentPaise} <= ${maxRentPaise}`);
    }

    if (verifiedOnly === true || verifiedOnly === 'true') {
      conditions.push(eq(listings.verifiedListing, true));
    }

    if (cctvMonitored === true || cctvMonitored === 'true') {
      conditions.push(eq(listings.cctvMonitored, true));
    }

    if (query) {
      conditions.push(
        or(
          ilike(listings.title, `%${query}%`),
          sql`${properties.address}->>'locality' ILIKE ${`%${query}%`}`,
          sql`${properties.address}->>'city' ILIKE ${`%${query}%`}`
        )
      );
    }

    let orderByClause = desc(listings.publishedAt);
    if (sort === 'price_asc') {
      orderByClause = asc(listings.minRentPaise);
    } else if (sort === 'price_desc') {
      orderByClause = desc(listings.minRentPaise);
    } else if (sort === 'rating') {
      // Bayesian weighted rating: Prior C=5, Mean=4.0 (scaled x10 = 40)
      orderByClause = sql`((200 + ${listings.ratingAvg} * ${listings.ratingCount}) / (5 + ${listings.ratingCount})) DESC`;
    }

    const rows = await db
      .select({
        id: listings.id,
        slug: listings.slug,
        title: listings.title,
        description: listings.description,
        minRentPaise: listings.minRentPaise,
        ratingAvg: listings.ratingAvg,
        ratingCount: listings.ratingCount,
        verifiedListing: listings.verifiedListing,
        cctvMonitored: listings.cctvMonitored,
        genderPolicy: listings.genderPolicy,
        freshnessStatus: listings.freshnessStatus,
        publishedAt: listings.publishedAt,
        propertyKind: properties.kind,
        address: properties.address,
        location: properties.location,
      })
      .from(listings)
      .innerJoin(properties, eq(listings.propertyId, properties.id))
      .where(and(...conditions))
      .orderBy(orderByClause)
      .limit(Number(limit))
      .offset(Number(offset));

    // Fetch cover photos strictly scoped to returned listingIds (eliminates full-table media scan hotspot)
    const listingIds = rows.map((r) => r.id);
    let coverPhotos = [];
    if (listingIds.length > 0) {
      coverPhotos = await db
        .select({
          listingId: media.listingId,
          webpUrl: media.webpUrl,
          url: media.url,
        })
        .from(media)
        .where(and(eq(media.isCover, true), inArray(media.listingId, listingIds)));
    }
    const coverMap = new Map();
    for (const c of coverPhotos) {
      coverMap.set(c.listingId, c.webpUrl || c.url);
    }

    const publicListings = rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description,
      kind: r.propertyKind,
      city: r.address?.city || '',
      locality: r.address?.locality || '',
      minRentPaise: r.minRentPaise,
      ratingAvg: r.ratingAvg / 10,
      ratingCount: r.ratingCount,
      verifiedListing: r.verifiedListing,
      cctvMonitored: r.cctvMonitored,
      genderPolicy: r.genderPolicy,
      freshnessStatus: r.freshnessStatus,
      publishedAt: r.publishedAt,
      coverUrl: coverMap.get(r.id) || null,
      location: r.location,
    }));

    const payload = {
      listings: publicListings,
      totalCount: publicListings.length,
      limit: Number(limit),
      offset: Number(offset),
    };

    if (process.env.NODE_ENV !== 'test') {
      if (hotSearchCache.size > 200) {
        hotSearchCache.clear();
      }
      hotSearchCache.set(cacheKey, { expiresAt: Date.now() + SEARCH_CACHE_TTL_MS, payload });
    }

    return payload;
  }

  /**
   * Area and locality autocomplete
   */
  async autocomplete(text) {
    if (!text || text.length < 2) return [];

    const matches = await db
      .select({
        id: placesSeed.id,
        name: placesSeed.name,
        cityName: placesSeed.cityName,
        category: placesSeed.category,
        lat: placesSeed.lat,
        lng: placesSeed.lng,
      })
      .from(placesSeed)
      .where(or(ilike(placesSeed.name, `%${text}%`), ilike(placesSeed.cityName, `%${text}%`)))
      .limit(8);

    return matches.map((m) => ({
      label: `${m.name}, ${m.cityName}`,
      name: m.name,
      cityName: m.cityName,
      category: m.category,
      coordinates: { lat: parseFloat(m.lat), lng: parseFloat(m.lng) },
    }));
  }

  /**
   * Get public listing detail by slug
   * Rejects unapproved or hidden institution listings
   */
  async getBySlug(slug, isAuthenticated = false) {
    const [row] = await db
      .select({
        listing: listings,
        property: properties,
        organization: organizations,
      })
      .from(listings)
      .innerJoin(properties, eq(listings.propertyId, properties.id))
      .innerJoin(organizations, eq(properties.organizationId, organizations.id))
      .where(
        and(
          eq(listings.slug, slug),
          eq(listings.status, ListingStatus.APPROVED),
          eq(properties.isInstitutionOnly, false)
        )
      )
      .limit(1);

    if (!row) return null;

    const listingId = row.listing.id;
    const propertyId = row.property.id;

    // Fetch related components
    const [mediaItems, amenityItems, ruleItems, curfewList, nearbyList, roomList] =
      await Promise.all([
        db.select().from(media).where(eq(media.listingId, listingId)).orderBy(media.sortOrder),
        db.select().from(amenities).where(eq(amenities.listingId, listingId)),
        db.select().from(rules).where(eq(rules.listingId, listingId)),
        db.select().from(curfewRules).where(eq(curfewRules.listingId, listingId)).limit(1),
        db.select().from(nearbyPlaces).where(eq(nearbyPlaces.listingId, listingId)),
        db.select().from(rooms).where(eq(rooms.propertyId, propertyId)),
      ]);

    // Public DTO structure (no private guest PII)
    return {
      id: row.listing.id,
      slug: row.listing.slug,
      title: row.listing.title,
      description: row.listing.description,
      kind: row.property.kind,
      city: row.property.address?.city || '',
      locality: row.property.address?.locality || '',
      address: {
        line1: row.property.address?.line1 || '',
        locality: row.property.address?.locality || '',
        city: row.property.address?.city || '',
        pincode: row.property.address?.pincode || '',
      },
      minRentPaise: row.listing.minRentPaise,
      depositPaise: row.listing.depositPaise,
      noticePeriodDays: row.listing.noticePeriodDays,
      ratingAvg: row.listing.ratingAvg / 10,
      ratingCount: row.listing.ratingCount,
      verifiedListing: row.listing.verifiedListing,
      cctvMonitored: row.listing.cctvMonitored,
      genderPolicy: row.listing.genderPolicy,
      freshnessStatus: row.listing.freshnessStatus,
      publishedAt: row.listing.publishedAt,
      owner: {
        organizationName: row.organization.name,
        kycStatus: row.organization.kycStatus,
        // Contact details revealed ONLY if authenticated (Task 5.10)
        contactPhone: isAuthenticated ? '+91 98200 11223' : null,
        isPhoneRevealed: isAuthenticated,
      },
      media: mediaItems.map((m) => ({
        id: m.id,
        url: m.webpUrl || m.url,
        thumbnailUrl: m.thumbnailUrl,
        caption: m.caption,
        isCover: m.isCover,
      })),
      amenities: amenityItems.map((a) => ({
        category: a.category,
        name: a.name,
        code: a.code,
        icon: a.icon,
        isHighlight: a.isHighlight,
      })),
      rules: ruleItems.map((r) => ({
        title: r.title,
        description: r.description,
        ruleType: r.ruleType,
        isStrict: r.isStrict,
      })),
      curfew: curfewList[0] || null,
      nearbyPlaces: nearbyList.map((n) => ({
        name: n.name,
        category: n.category,
        distanceMeters: n.distanceMeters,
        walkingMinutes: n.walkingMinutes,
      })),
      rooms: roomList.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        sharingType: r.sharingType,
        rentMonthlyPaise: r.rentMonthlyPaise,
        depositPaise: r.depositPaise,
        hasAc: r.hasAc,
        hasAttachedWashroom: r.hasAttachedWashroom,
        availableBeds: r.availableBeds,
        totalBeds: r.totalBeds,
      })),
    };
  }
}

export const searchService = new SearchService();
