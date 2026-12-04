/**
 * @file isolation-all-modules.test.js - Task 15.2 Cross-Module Tenant Isolation & Public-Leak Guard
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/modules/auth/tokens.js';
import { db } from '../src/infra/db.js';
import { searchService } from '../src/modules/search/service.js';
import { reviewsService } from '../src/modules/reviews/service.js';

describe('Task 15.2: Complete Module Isolation & Public-Leak Verification', () => {
  const app = createApp();
  const propA = '11111111-1111-4111-8111-111111111111';
  const propB = '22222222-2222-4222-8222-222222222222';
  const listingA = '44444444-4444-4444-8444-444444444444';

  let seekerToken;
  let guardToken;

  beforeEach(async () => {
    vi.restoreAllMocks();
    seekerToken = await signAccessToken({
      sub: 'user-iso-seeker-1',
      email: 'seeker.iso@dormio.in',
      role: 'SEEKER',
      fullName: 'Seeker Iso',
    });
    guardToken = await signAccessToken({
      sub: 'user-iso-guard-1',
      email: 'guard.iso@dormio.in',
      role: 'SEEKER',
      fullName: 'Guard Iso',
    });
  });

  describe('1. Every Scoped Module Rejects Unauthenticated (401) Requests', () => {
    const protectedEndpoints = [
      ['get', '/api/v1/auth/me'],
      ['get', '/api/v1/users/me/profile'],
      ['get', '/api/v1/orgs/my-orgs'],
      ['get', `/api/v1/properties/${propA}`],
      ['get', `/api/v1/inventory/${propA}/rooms`],
      ['post', `/api/v1/listings/${propA}/${listingA}/submit-review`],
      ['post', `/api/v1/media/${propA}/${listingA}/upload-url`],
      ['get', '/api/v1/moderation/reports'],
      ['get', `/api/v1/institutions/${propA}/allotments`],
      ['get', '/api/v1/leads/saved'],
      ['get', `/api/v1/mess/${propA}/dashboard`],
      ['get', `/api/v1/bookings/properties/${propA}`],
      ['get', `/api/v1/payments/verification-queue/${propA}`],
      ['get', `/api/v1/communication/complaints/property/${propA}`],
      ['post', '/api/v1/security/gate/scan'],
      ['get', `/api/v1/cctv/cameras/property/${propA}`],
      ['post', '/api/v1/reviews/stay'],
      ['get', '/api/v1/analytics/owner'],
      ['post', '/api/v1/ai/chat'],
      ['post', '/api/v1/communication/push/subscribe'],
      ['get', '/api/v1/audit-logs'],
    ];

    it.each(protectedEndpoints)('%s %s returns 401 without credentials', async (method, path) => {
      const res = await request(app)[method](path).send({});
      expect(res.status).toBe(401);
    });
  });

  describe('2. Role & Property Scope Isolation (403) Across Protected Operations', () => {
    it('blocks Guard from payment verification queue, owner analytics, inventory mutations, and resident from mess dashboard', async () => {
      const payQueue = await request(app)
        .get(`/api/v1/payments/verification-queue/${propA}`)
        .set('Authorization', `Bearer ${guardToken}`)
        .set('x-property-id', propA)
        .set('x-property-role', 'GUARD');
      expect(payQueue.status).toBe(403);

      const invCreate = await request(app)
        .post(`/api/v1/inventory/${propA}/rooms`)
        .set('Authorization', `Bearer ${guardToken}`)
        .set('x-property-id', propA)
        .set('x-property-role', 'GUARD')
        .send({ roomNumber: '101', floorNumber: 1, capacity: 2 });
      expect(invCreate.status).toBe(403);

      const messDashboard = await request(app)
        .get(`/api/v1/mess/${propA}/dashboard`)
        .set('Authorization', `Bearer ${seekerToken}`)
        .set('x-property-id', propA)
        .set('x-property-role', 'RESIDENT');
      expect(messDashboard.status).toBe(403);
    });

    it('blocks seeker from moderation queue, institution management, and AI audit endpoints', async () => {
      const modRes = await request(app)
        .get('/api/v1/moderation/reports')
        .set('Authorization', `Bearer ${seekerToken}`);
      expect(modRes.status).toBe(403);

      const instRes = await request(app)
        .patch(`/api/v1/institutions/${propA}/visibility`)
        .set('Authorization', `Bearer ${seekerToken}`)
        .set('x-property-id', propA)
        .set('x-property-role', 'RESIDENT')
        .send({ isInstitutionOnly: true });
      expect(instRes.status).toBe(403);

      const aiAudit = await request(app)
        .get('/api/v1/ai/audit')
        .set('Authorization', `Bearer ${seekerToken}`);
      expect(aiAudit.status).toBe(403);
    });

    it('blocks seeker on Property B from viewing Property B gate logs or leads inbox', async () => {
      vi.spyOn(db, 'select').mockReturnValue({
        from: () => ({
          where: () => ({ limit: async () => [] }),
        }),
      });

      const gateRes = await request(app)
        .get(`/api/v1/security/gate/events/${propB}`)
        .set('Authorization', `Bearer ${seekerToken}`)
        .set('x-property-id', propB);
      expect(gateRes.status).toBe(403);

      const leadRes = await request(app)
        .get(`/api/v1/leads/property/${propB}`)
        .set('Authorization', `Bearer ${seekerToken}`)
        .set('x-property-id', propB);
      expect(leadRes.status).toBe(403);
    });
  });

  describe('3. Public-Leak Matrix Across All Unauthenticated Surfaces', () => {
    it('public search, reviews, and health never return PII, tokens, or CCTV streams', async () => {
      vi.spyOn(searchService, 'search').mockResolvedValueOnce({
        listings: [
          {
            id: 'list-1',
            slug: 'clean-pg-pune',
            title: 'Clean PG Kothrud',
            kind: 'PG',
            minRentPaise: 750000,
            ratingAvg: 4.5,
            ratingCount: 12,
            verifiedListing: true,
            cctvMonitored: true,
          },
        ],
        total: 1,
      });

      const searchRes = await request(app).get('/api/v1/search?city=Pune');
      expect(searchRes.status).toBe(200);
      const searchStr = JSON.stringify(searchRes.body);
      expect(searchStr).not.toMatch(/passwordHash|rtsp:\/\/|@okaxis|aadhaar|panNumber|upiId/i);

      vi.spyOn(reviewsService, 'getPropertyReviews').mockResolvedValueOnce({
        reviews: [
          {
            id: 'rev-1',
            title: 'Quiet study wing',
            comment: 'Very quiet study floor near MIT.',
            overallRating: 5,
            reviewerName: 'Resident A.',
          },
        ],
      });
      const revRes = await request(app).get(`/api/v1/reviews/property/${propA}`);
      expect(revRes.status).toBe(200);
      expect(JSON.stringify(revRes.body)).not.toMatch(/email|passwordHash|\+91\d{10}/i);

      const healthRes = await request(app).get('/health');
      expect([200, 503]).toContain(healthRes.status);
      expect(JSON.stringify(healthRes.body)).not.toMatch(/DATABASE_URL|postgresql:\/\/|password/i);
    });
  });
});
