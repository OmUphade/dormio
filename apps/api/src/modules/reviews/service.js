import { db } from '../../infra/db.js';
import {
  reviews,
  reviewReplies,
  properties,
  listings,
  users,
  bookings,
  stays,
  messSubscriptions,
  organizations,
} from '../../db/schema/index.js';
import { eq, and, sql, desc, or, isNull } from 'drizzle-orm';
import pino from 'pino';

const logger = pino({ name: 'reviews-service' });

// Bayesian average rating parameters
const PRIOR_WEIGHT_C = 5; // Minimum reviews weight
const PRIOR_MEAN_M = 40; // Default prior rating: 4.0 (scaled x10 = 40)

/**
 * Computes raw average and Bayesian weighted aggregate from scaled (x10) ratings.
 * @param {number[]} overallRatings
 */
export function computeBayesianAggregate(overallRatings = []) {
  const n = overallRatings.length;
  if (n === 0) {
    return { ratingCount: 0, ratingAvgScaled: 0, bayesianScaled: PRIOR_MEAN_M };
  }
  const sumRatings = overallRatings.reduce((acc, val) => acc + val, 0);
  const ratingAvgScaled = Math.round(sumRatings / n);
  const bayesianScaled = Math.round(
    (PRIOR_WEIGHT_C * PRIOR_MEAN_M + sumRatings) / (PRIOR_WEIGHT_C + n)
  );
  return { ratingCount: n, ratingAvgScaled, bayesianScaled };
}

export const reviewsService = {
  // ==========================================
  // Task 11.1: Verified Reviews Creation
  // ==========================================

  /**
   * Create a verified hostel/PG stay review
   */
  async createStayReview(userId, data) {
    const { propertyId, bookingId, stayId, dimensions, title, comment, photos = [] } = data;

    // 1. Verify that user has an authentic booking or stay at this property
    let verifiedBooking = null;
    let verifiedStay = null;

    if (bookingId) {
      [verifiedBooking] = await db
        .select()
        .from(bookings)
        .where(
          and(
            eq(bookings.id, bookingId),
            eq(bookings.userId, userId),
            eq(bookings.propertyId, propertyId)
          )
        )
        .limit(1);
    }

    if (stayId) {
      [verifiedStay] = await db
        .select()
        .from(stays)
        .where(
          and(eq(stays.id, stayId), eq(stays.userId, userId), eq(stays.propertyId, propertyId))
        )
        .limit(1);
    }

    if (!verifiedBooking && !verifiedStay) {
      // Check if user has ANY booking or stay for this property
      const [anyBooking] = await db
        .select()
        .from(bookings)
        .where(and(eq(bookings.userId, userId), eq(bookings.propertyId, propertyId)))
        .limit(1);

      if (anyBooking) {
        verifiedBooking = anyBooking;
      } else {
        const [anyStay] = await db
          .select()
          .from(stays)
          .where(and(eq(stays.userId, userId), eq(stays.propertyId, propertyId)))
          .limit(1);
        if (anyStay) {
          verifiedStay = anyStay;
        }
      }
    }

    if (!verifiedBooking && !verifiedStay) {
      throw new Error(
        'Verified Stay Required: Only residents with an authentic booking or stay can leave a review.'
      );
    }

    // Check duplicate review
    const refBookingId = verifiedBooking?.id || bookingId || null;
    if (refBookingId) {
      const [existing] = await db
        .select()
        .from(reviews)
        .where(and(eq(reviews.userId, userId), eq(reviews.bookingId, refBookingId)))
        .limit(1);
      if (existing) {
        throw new Error('Duplicate Review: You have already reviewed this stay.');
      }
    }

    // Compute overall rating from 5 dimensions (scaled 10-50, e.g. 4.6 stars -> 46)
    const { cleanliness, safety, food, value, owner } = dimensions;
    const avgScore = (cleanliness + safety + food + value + owner) / 5;
    const overallRating = Math.round(avgScore * 10);

    // Find listingId if present
    const [listing] = await db
      .select({ id: listings.id })
      .from(listings)
      .where(eq(listings.propertyId, propertyId))
      .limit(1);

    const [review] = await db
      .insert(reviews)
      .values({
        propertyId,
        listingId: listing?.id || null,
        userId,
        bookingId: refBookingId,
        stayId: verifiedStay?.id || stayId || null,
        reviewType: 'STAY',
        overallRating,
        cleanliness,
        safety,
        food,
        value,
        owner,
        title,
        comment,
        photos,
        isVerifiedStay: true,
        status: 'PUBLISHED',
      })
      .returning();

    // Trigger Bayesian aggregate recomputation
    await this.recalculateListingRatings(propertyId);

    return review;
  },

  /**
   * Create a verified dining mess review
   */
  async createMessReview(userId, data) {
    const { propertyId, messSubscriptionId, dimensions, title, comment, photos = [] } = data;

    // 1. Verify user has a real mess subscription
    let verifiedSub = null;
    if (messSubscriptionId) {
      [verifiedSub] = await db
        .select()
        .from(messSubscriptions)
        .where(
          and(
            eq(messSubscriptions.id, messSubscriptionId),
            eq(messSubscriptions.userId, userId),
            eq(messSubscriptions.propertyId, propertyId)
          )
        )
        .limit(1);
    }

    if (!verifiedSub) {
      const [anySub] = await db
        .select()
        .from(messSubscriptions)
        .where(
          and(eq(messSubscriptions.userId, userId), eq(messSubscriptions.propertyId, propertyId))
        )
        .limit(1);
      if (anySub) verifiedSub = anySub;
    }

    if (!verifiedSub) {
      throw new Error(
        'Verified Subscription Required: Only diners with an active or past mess plan can leave a review.'
      );
    }

    // Check duplicate
    const [existing] = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.userId, userId), eq(reviews.messSubscriptionId, verifiedSub.id)))
      .limit(1);

    if (existing) {
      throw new Error('Duplicate Review: You have already reviewed this mess subscription.');
    }

    const { taste, hygiene, quantity, value } = dimensions;
    const avgScore = (taste + hygiene + quantity + value) / 4;
    const overallRating = Math.round(avgScore * 10);

    const [listing] = await db
      .select({ id: listings.id })
      .from(listings)
      .where(eq(listings.propertyId, propertyId))
      .limit(1);

    const [review] = await db
      .insert(reviews)
      .values({
        propertyId,
        listingId: listing?.id || null,
        userId,
        messSubscriptionId: verifiedSub.id,
        reviewType: 'MESS',
        overallRating,
        taste,
        hygiene,
        quantity,
        value,
        title,
        comment,
        photos,
        isVerifiedStay: true,
        status: 'PUBLISHED',
      })
      .returning();

    await this.recalculateListingRatings(propertyId);

    return review;
  },

  // ==========================================
  // Task 11.2: Owner Replies
  // ==========================================

  async createReply(reviewId, repliedByUserId, propertyId, data) {
    const [review] = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.id, reviewId), eq(reviews.propertyId, propertyId)))
      .limit(1);

    if (!review) {
      throw new Error('Review not found at this property');
    }

    const [existingReply] = await db
      .select()
      .from(reviewReplies)
      .where(eq(reviewReplies.reviewId, reviewId))
      .limit(1);

    if (existingReply) {
      throw new Error('You have already replied to this review.');
    }

    const [reply] = await db
      .insert(reviewReplies)
      .values({
        reviewId,
        propertyId,
        repliedByUserId,
        replyText: data.replyText,
      })
      .returning();

    return reply;
  },

  // ==========================================
  // Task 11.3: Bayesian Rating Aggregates
  // ==========================================

  /**
   * Recalculate Bayesian average score and update listing
   */
  async recalculateListingRatings(propertyId) {
    const publishedReviews = await db
      .select({ overallRating: reviews.overallRating })
      .from(reviews)
      .where(and(eq(reviews.propertyId, propertyId), eq(reviews.status, 'PUBLISHED')));

    const {
      ratingCount: n,
      ratingAvgScaled: actualAvgScaled,
      bayesianScaled,
    } = computeBayesianAggregate(publishedReviews.map((r) => r.overallRating));

    // Update listing
    await db
      .update(listings)
      .set({
        ratingAvg: actualAvgScaled,
        ratingCount: n,
        updatedAt: new Date(),
      })
      .where(eq(listings.propertyId, propertyId));

    return {
      propertyId,
      ratingCount: n,
      ratingAvg: actualAvgScaled / 10,
      bayesianRating: bayesianScaled / 10,
    };
  },

  // ==========================================
  // Task 11.3 & 11.5: Review Listing & Trust Score
  // ==========================================

  async getPropertyReviews(propertyId, query = {}) {
    const limit = Math.min(Number(query.limit) || 20, 100);

    const rows = await db
      .select({
        review: reviews,
        author: {
          fullName: users.fullName,
        },
        reply: reviewReplies,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .leftJoin(reviewReplies, eq(reviews.id, reviewReplies.reviewId))
      .where(and(eq(reviews.propertyId, propertyId), eq(reviews.status, 'PUBLISHED')))
      .orderBy(desc(reviews.createdAt))
      .limit(limit);

    return rows.map((r) => ({
      ...r.review,
      overallRatingStars: r.review.overallRating / 10,
      authorName: r.author.fullName || 'Verified Resident',
      reply: r.reply
        ? {
            id: r.reply.id,
            replyText: r.reply.replyText,
            repliedAt: r.reply.createdAt,
          }
        : null,
    }));
  },

  /**
   * Calculate 0-100 Trust Score and Badges for a property
   */
  async calculateTrustScore(propertyId) {
    const [property] = await db
      .select({
        id: properties.id,
        organizationId: properties.organizationId,
        features: properties.features,
      })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);

    if (!property) throw new Error('Property not found');

    const [org] = await db
      .select({ kycStatus: organizations.kycStatus })
      .from(organizations)
      .where(eq(organizations.id, property.organizationId))
      .limit(1);

    const [listing] = await db
      .select({
        status: listings.status,
        ratingAvg: listings.ratingAvg,
        ratingCount: listings.ratingCount,
        freshnessStatus: listings.freshnessStatus,
      })
      .from(listings)
      .where(eq(listings.propertyId, propertyId))
      .limit(1);

    let score = 0;
    const badges = [];

    // 1. Owner KYC: +40 pts
    if (org?.kycStatus === 'VERIFIED') {
      score += 40;
      badges.push('VERIFIED_OWNER');
    }

    // 2. Listing Verified / Admin Approved: +30 pts
    if (listing?.status === 'PUBLISHED') {
      score += 30;
      badges.push('100%_INSPECTED');
    }

    // 3. Freshness in last 7 days: +15 pts
    if (listing?.freshnessStatus === 'FRESH' || listing?.freshnessStatus === 'VERIFIED_RECENTLY') {
      score += 15;
      badges.push('AVAILABILITY_CONFIRMED');
    }

    // 4. Positive verified reviews: +15 pts
    if ((listing?.ratingCount || 0) >= 3 && (listing?.ratingAvg || 0) >= 40) {
      score += 15;
      badges.push('TOP_RATED_STAY');
    }

    return {
      propertyId,
      trustScore: score,
      badges,
      isVerifiedOwner: badges.includes('VERIFIED_OWNER'),
      isInspected: badges.includes('100%_INSPECTED'),
    };
  },

  async voteHelpful(reviewId) {
    const [updated] = await db
      .update(reviews)
      .set({
        helpfulCount: sql`${reviews.helpfulCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(reviews.id, reviewId))
      .returning();

    if (!updated) throw new Error('Review not found');
    return { reviewId, helpfulCount: updated.helpfulCount };
  },
};
