import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { reviewsService } from '../src/modules/reviews/service.js';
import { moderationService } from '../src/modules/moderation/service.js';
import { leadsService } from '../src/modules/leads/service.js';
import {
  CreateStayReviewSchema,
  CreateMessReviewSchema,
  CreateReviewReplySchema,
  CreateModerationReportSchema,
  ResolveModerationReportSchema,
} from '@dormio/shared';

describe('Phase 11: Reviews, Ratings & Trust Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockBookingId = '22222222-2222-4222-a222-222222222222';
  const mockStayId = '33333333-3333-4333-a333-333333333333';
  const mockMessSubId = '44444444-4444-4444-a444-444444444444';
  const mockUserId = '88888888-8888-4888-a888-888888888888';
  const mockOwnerId = '99999999-9999-4999-a999-999999999999';
  const mockReviewId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
  const mockReportId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // --- Task 11.1: Verified Reviews Creation & Constraints ---
  describe('11.1 Verified Reviews Creation & DB Constraints', () => {
    it('validates CreateStayReviewSchema correctly', () => {
      const valid = {
        propertyId: mockPropertyId,
        bookingId: mockBookingId,
        dimensions: {
          cleanliness: 5,
          safety: 4,
          food: 4,
          value: 5,
          owner: 5,
        },
        title: 'Outstanding stay for engineering students',
        comment: 'Very quiet study environment with reliable high-speed Wi-Fi and clean washrooms.',
      };
      expect(CreateStayReviewSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: 'bad-uuid',
        dimensions: { cleanliness: 6 }, // out of bounds 1-5
      };
      expect(CreateStayReviewSchema.safeParse(invalid).success).toBe(false);
    });

    it('rejects review when user has NO verified booking or stay at the property', async () => {
      // Mock db queries returning empty
      vi.spyOn(db, 'select').mockReturnValue({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([]),
          }),
        }),
      });

      await expect(
        reviewsService.createStayReview(mockUserId, {
          propertyId: mockPropertyId,
          bookingId: mockBookingId,
          dimensions: { cleanliness: 5, safety: 5, food: 5, value: 5, owner: 5 },
          title: 'Fake Review Attempt',
          comment: 'Trying to review a hostel without staying there.',
        })
      ).rejects.toThrow(
        'Verified Stay Required: Only residents with an authentic booking or stay can leave a review.'
      );
    });

    it('creates verified stay review and computes correct overall rating', async () => {
      // 1. Mock verified booking check
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  { id: mockBookingId, userId: mockUserId, propertyId: mockPropertyId },
                ]),
            }),
          }),
        })
        // 2. Mock duplicate review check (empty)
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        })
        // 3. Mock listing find
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([{ id: 'list-1' }]),
            }),
          }),
        });

      // 4. Mock review insert
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: mockReviewId, ...vals }]),
        }),
      });

      // Mock Bayesian recomputation
      vi.spyOn(reviewsService, 'recalculateListingRatings').mockResolvedValueOnce({
        propertyId: mockPropertyId,
        ratingCount: 1,
        ratingAvg: 4.6,
      });

      const review = await reviewsService.createStayReview(mockUserId, {
        propertyId: mockPropertyId,
        bookingId: mockBookingId,
        dimensions: {
          cleanliness: 5,
          safety: 5,
          food: 4,
          value: 4,
          owner: 5,
        }, // avg = 4.6 -> overallRating = 46
        title: 'Great Experience',
        comment: 'Clean facilities and friendly warden.',
      });

      expect(review.id).toBe(mockReviewId);
      expect(review.overallRating).toBe(46);
      expect(review.isVerifiedStay).toBe(true);
      expect(review.status).toBe('PUBLISHED');
    });

    it('creates verified mess review with 4 dimensions', async () => {
      // 1. Mock verified mess subscription
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  { id: mockMessSubId, userId: mockUserId, propertyId: mockPropertyId },
                ]),
            }),
          }),
        })
        // 2. Mock duplicate check (empty)
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        })
        // 3. Mock listing find
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([{ id: 'list-1' }]),
            }),
          }),
        });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'rev-mess-1', ...vals }]),
        }),
      });

      vi.spyOn(reviewsService, 'recalculateListingRatings').mockResolvedValueOnce({});

      const review = await reviewsService.createMessReview(mockUserId, {
        propertyId: mockPropertyId,
        messSubscriptionId: mockMessSubId,
        dimensions: {
          taste: 4,
          hygiene: 5,
          quantity: 5,
          value: 4,
        }, // avg = 4.5 -> overallRating = 45
        title: 'Authentic Maharashtrian Thali',
        comment: 'Unlimited chapati and fresh dal every single day.',
      });

      expect(review.id).toBe('rev-mess-1');
      expect(review.reviewType).toBe('MESS');
      expect(review.overallRating).toBe(45);
    });
  });

  // --- Task 11.2: Owner Replies ---
  describe('11.2 Owner Replies', () => {
    it('allows property owner to post a public response to a review', async () => {
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  { id: mockReviewId, propertyId: mockPropertyId, title: 'Good Stay' },
                ]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'reply-1', ...vals }]),
        }),
      });

      const reply = await reviewsService.createReply(mockReviewId, mockOwnerId, mockPropertyId, {
        replyText: 'Thank you Rahul! We are glad you enjoyed the study hall.',
      });

      expect(reply.id).toBe('reply-1');
      expect(reply.replyText).toContain('Thank you Rahul');
      expect(reply.repliedByUserId).toBe(mockOwnerId);
    });

    it('rejects duplicate owner reply on the same review', async () => {
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([{ id: mockReviewId, propertyId: mockPropertyId }]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([{ id: 'existing-reply' }]),
            }),
          }),
        });

      await expect(
        reviewsService.createReply(mockReviewId, mockOwnerId, mockPropertyId, {
          replyText: 'Second reply attempt',
        })
      ).rejects.toThrow('You have already replied to this review.');
    });
  });

  // --- Task 11.3: Bayesian Rating Aggregates ---
  describe('11.3 Bayesian Rating Aggregation & Weights', () => {
    it('computes Bayesian average score weighting prior mean appropriately', async () => {
      // 1 single 5.0 star review (scaled = 50)
      // C=5, M=40 -> (5*40 + 50) / (5 + 1) = 250 / 6 = 41.67 -> 4.2 stars (not 5.0)
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => Promise.resolve([{ overallRating: 50 }]),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => Promise.resolve([]),
        }),
      });

      const result = await reviewsService.recalculateListingRatings(mockPropertyId);
      expect(result.ratingCount).toBe(1);
      expect(result.ratingAvg).toBe(5.0);
      expect(result.bayesianRating).toBe(4.2); // Smoothly dampened by prior
    });
  });

  // --- Task 11.4: Moderation Queue & Content Reporting ---
  describe('11.4 Report & Moderation Queue', () => {
    it('validates CreateModerationReportSchema and ResolveModerationReportSchema', () => {
      const valid = {
        targetType: 'REVIEW',
        targetId: mockReviewId,
        reason: 'SPAM',
        details: 'Review contains external advertising link.',
      };
      expect(CreateModerationReportSchema.safeParse(valid).success).toBe(true);

      const validResolve = {
        status: 'RESOLVED',
        actionTaken: 'HIDE_CONTENT',
        resolutionNotes: 'Removed violating link from review feed.',
      };
      expect(ResolveModerationReportSchema.safeParse(validResolve).success).toBe(true);
    });

    it('submits a moderation report for a suspicious review', async () => {
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: mockReportId, ...vals }]),
        }),
      });

      const report = await moderationService.createReport(mockUserId, {
        targetType: 'REVIEW',
        targetId: mockReviewId,
        reason: 'HARASSMENT',
        details: 'Violent language targeted at room resident.',
      });

      expect(report.id).toBe(mockReportId);
      expect(report.status).toBe('PENDING');
      expect(report.reason).toBe('HARASSMENT');
    });

    it('resolves moderation report and automatically hides violating review', async () => {
      vi.spyOn(db, 'update')
        .mockReturnValueOnce({
          set: (vals) => ({
            where: () => ({
              returning: () =>
                Promise.resolve([
                  {
                    id: mockReportId,
                    targetType: 'REVIEW',
                    targetId: mockReviewId,
                    ...vals,
                  },
                ]),
            }),
          }),
        })
        .mockReturnValueOnce({
          set: () => ({
            where: () => Promise.resolve([]),
          }),
        });

      const resolved = await moderationService.resolveReport(mockReportId, mockOwnerId, {
        status: 'RESOLVED',
        actionTaken: 'HIDE_CONTENT',
        resolutionNotes: 'Verified violation and hid content.',
      });

      expect(resolved.status).toBe('RESOLVED');
    });
  });

  // --- Task 11.5: Trust Score & Badges ---
  describe('11.5 Trust Score & Badges Computation', () => {
    it('computes 100/100 Trust Score for a verified, fresh, highly-rated property', async () => {
      vi.spyOn(db, 'select')
        // 1. Property
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([{ id: mockPropertyId, organizationId: 'org-1', features: {} }]),
            }),
          }),
        })
        // 2. Org KYC verified
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([{ kycStatus: 'VERIFIED' }]),
            }),
          }),
        })
        // 3. Listing verified, fresh, >= 3 reviews with avg >= 40
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  {
                    status: 'PUBLISHED',
                    freshnessStatus: 'FRESH',
                    ratingCount: 12,
                    ratingAvg: 48,
                  },
                ]),
            }),
          }),
        });

      const trust = await reviewsService.calculateTrustScore(mockPropertyId);
      expect(trust.trustScore).toBe(100);
      expect(trust.badges).toContain('VERIFIED_OWNER');
      expect(trust.badges).toContain('100%_INSPECTED');
      expect(trust.badges).toContain('AVAILABILITY_CONFIRMED');
      expect(trust.badges).toContain('TOP_RATED_STAY');
      expect(trust.isVerifiedOwner).toBe(true);
      expect(trust.isInspected).toBe(true);
    });
  });

  // --- Task 11.6: Spam, Throttling & Public-Leak Protection ---
  describe('11.6 Spam Controls & Public Leak Protection', () => {
    it('throttles excessive enquiries when a phone exceeds 5 enquiries in 1 hour', async () => {
      // 5 existing enquiries found in last hour
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () =>
            Promise.resolve([{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }, { id: '5' }]),
        }),
      });

      await expect(
        leadsService.createEnquiry(mockPropertyId, 'list-1', mockUserId, {
          name: 'Spam Bot',
          phone: '9876543210',
          email: 'spambot@example.com',
          message: 'Hello buy crypto',
        })
      ).rejects.toThrow(
        'Enquiry rate limit exceeded. You have reached the maximum 5 enquiries per hour'
      );
    });

    it('public reviews endpoint sanitizes reviewer data and never leaks resident phone or email', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          innerJoin: () => ({
            leftJoin: () => ({
              where: () => ({
                orderBy: () => ({
                  limit: () =>
                    Promise.resolve([
                      {
                        review: {
                          id: mockReviewId,
                          propertyId: mockPropertyId,
                          overallRating: 45,
                          title: 'Peaceful stay',
                          comment: 'Great hostel',
                          status: 'PUBLISHED',
                          photos: [],
                          createdAt: new Date(),
                        },
                        author: {
                          fullName: 'Kavita Krishnan',
                        },
                        reply: null,
                      },
                    ]),
                }),
              }),
            }),
          }),
        }),
      });

      const publicReviews = await reviewsService.getPropertyReviews(mockPropertyId);
      expect(publicReviews.length).toBe(1);
      expect(publicReviews[0].authorName).toBe('Kavita Krishnan');
      expect(publicReviews[0].overallRatingStars).toBe(4.5);
      // PII must not be present
      expect(publicReviews[0].email).toBeUndefined();
      expect(publicReviews[0].phone).toBeUndefined();
      expect(publicReviews[0].passwordHash).toBeUndefined();
    });
  });
});
