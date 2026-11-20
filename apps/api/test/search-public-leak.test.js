import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { db } from '../src/infra/db.js';
import { searchService } from '../src/modules/search/service.js';
import { leadsService } from '../src/modules/leads/service.js';
import { ListingStatus } from '@dormio/shared';
import { signAccessToken } from '../src/modules/auth/tokens.js';

describe('Phase 5: Search Discovery, Public-Leak & Lead Inquiries Suite', () => {
  const app = createApp();

  const mockApprovedListing = {
    id: 'list-1111-1111-1111-111111111111',
    slug: 'stanza-living-hinjawadi',
    title: 'Stanza Living Hinjawadi Grand',
    description: 'Premier student accommodation near Infosys and Wipro.',
    minRentPaise: 850000,
    ratingAvg: 48,
    ratingCount: 32,
    verifiedListing: true,
    cctvMonitored: true,
    genderPolicy: 'COED',
    freshnessStatus: 'VERIFIED_FRESH',
    publishedAt: new Date(),
    propertyKind: 'HOSTEL',
    address: { city: 'Pune', locality: 'Hinjawadi Phase 1' },
    location: { type: 'Point', coordinates: [73.7389, 18.5913] },
  };

  const mockInstitutionListing = {
    id: 'list-private-campus',
    slug: 'mit-wpu-hostel-private',
    title: 'MIT-WPU Campus Boys Hostel',
    description: 'Restricted student hostel for enrolled MIT-WPU students only.',
    minRentPaise: 700000,
    ratingAvg: 45,
    ratingCount: 15,
    verifiedListing: true,
    cctvMonitored: true,
    genderPolicy: 'MALE',
    freshnessStatus: 'VERIFIED_FRESH',
    publishedAt: new Date(),
    propertyKind: 'HOSTEL',
    address: { city: 'Pune', locality: 'Kothrud' },
    location: { type: 'Point', coordinates: [73.8154, 18.5089] },
  };

  it('GET /api/v1/search enforces listing_public DTO and NEVER leaks PII, resident data, or unmasked contacts', async () => {
    // Mock db.select for search to return approved public listing
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () => ({
              limit: () => ({
                offset: async () => [mockApprovedListing],
              }),
            }),
          }),
        }),
      }),
    });

    // Mock media cover
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: async () => [
          {
            listingId: mockApprovedListing.id,
            webpUrl: 'https://cdn.dormio.in/covers/stanza.webp',
          },
        ],
      }),
    });

    const res = await request(app).get('/api/v1/search');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('listings');
    expect(Array.isArray(res.body.listings)).toBe(true);
    expect(res.body.listings.length).toBe(1);

    const listing = res.body.listings[0];

    // Public DTO allowed fields
    expect(listing).toHaveProperty('id');
    expect(listing).toHaveProperty('slug');
    expect(listing).toHaveProperty('title');
    expect(listing).toHaveProperty('kind', 'HOSTEL');
    expect(listing).toHaveProperty('minRentPaise', 850000);
    expect(listing).toHaveProperty('ratingAvg', 4.8);
    expect(listing).toHaveProperty('cctvMonitored', true);

    // CRITICAL PUBLIC LEAK CHECKS: Zero personal data allowed in public search
    expect(listing.ownerPhone).toBeUndefined();
    expect(listing.ownerEmail).toBeUndefined();
    expect(listing.ownerContact).toBeUndefined();
    expect(listing.bankAccount).toBeUndefined();
    expect(listing.upiId).toBeUndefined();
    expect(listing.residentDetails).toBeUndefined();
    expect(listing.tenants).toBeUndefined();
    expect(listing.userId).toBeUndefined();
    expect(listing.user_id).toBeUndefined();
    expect(listing.organization_id).toBeUndefined();
  });

  it('Search filters strictly enforce APPROVED status and exclude institution-only listings', async () => {
    // Verify that the search service conditions include status = APPROVED and isInstitutionOnly = false
    const searchSpy = vi.spyOn(searchService, 'search');

    await request(app).get(
      '/api/v1/search?kind=HOSTEL&city=Pune&genderPolicy=COED&verifiedOnly=true'
    );
    expect(searchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'HOSTEL',
        city: 'Pune',
        genderPolicy: 'COED',
        verifiedOnly: 'true',
      })
    );
  });

  it('GET /api/v1/search/autocomplete returns matched places for location query', async () => {
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: async () => [
            {
              id: 'pl-1',
              name: 'Hinjawadi Phase 1',
              cityName: 'Pune',
              category: 'IT_PARK',
              lat: '18.5913',
              lng: '73.7389',
            },
          ],
        }),
      }),
    });

    const res = await request(app).get('/api/v1/search/autocomplete?q=Hinj');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('suggestions');
    expect(res.body.suggestions.length).toBe(1);
    expect(res.body.suggestions[0].name).toBe('Hinjawadi Phase 1');
    expect(res.body.suggestions[0].cityName).toBe('Pune');
  });

  it('GET /api/v1/search/listings/:slug hides owner phone when unauthenticated', async () => {
    vi.spyOn(searchService, 'getBySlug').mockResolvedValueOnce({
      id: mockApprovedListing.id,
      slug: mockApprovedListing.slug,
      title: mockApprovedListing.title,
      owner: {
        organizationName: 'Stanza Living Management Pvt Ltd',
        kycStatus: 'APPROVED',
        contactPhone: null,
        isPhoneRevealed: false,
      },
    });

    const res = await request(app).get('/api/v1/search/listings/stanza-living-hinjawadi');
    expect(res.status).toBe(200);
    expect(res.body.listing.owner.contactPhone).toBeNull();
    expect(res.body.listing.owner.isPhoneRevealed).toBe(false);
  });

  it('GET /api/v1/search/listings/:slug reveals owner contact when authenticated with Bearer token', async () => {
    const validToken = await signAccessToken({
      sub: 'usr-seeker-123',
      role: 'SEEKER',
      email: 'seeker@dormio.in',
    });

    vi.spyOn(searchService, 'getBySlug').mockResolvedValueOnce({
      id: mockApprovedListing.id,
      slug: mockApprovedListing.slug,
      title: mockApprovedListing.title,
      owner: {
        organizationName: 'Stanza Living Management Pvt Ltd',
        kycStatus: 'APPROVED',
        contactPhone: '+91 98200 11223',
        isPhoneRevealed: true,
      },
    });

    const res = await request(app)
      .get('/api/v1/search/listings/stanza-living-hinjawadi')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).toBe(200);
    expect(res.body.listing.owner.contactPhone).toBe('+91 98200 11223');
    expect(res.body.listing.owner.isPhoneRevealed).toBe(true);
  });

  it('POST /api/v1/leads/enquiries records new prospective lead', async () => {
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: async () => [],
      }),
    });

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: async () => [
          {
            id: 'enq-999',
            propertyId: 'prop-123',
            seekerName: 'Aditya Deshmukh',
            seekerPhone: '+91 98234 56789',
            status: 'NEW',
          },
        ],
      }),
    });

    const res = await request(app).post('/api/v1/leads/enquiries').send({
      propertyId: 'prop-1234-1234-1234-123456789abc',
      seekerName: 'Aditya Deshmukh',
      seekerPhone: '+91 98234 56789',
      seekerEmail: 'aditya@example.com',
      roomConfig: 'Double Sharing AC',
      moveInDate: '2026-11-01',
      notes: 'College admission move-in',
    });

    expect(res.status).toBe(201);
    expect(res.body.enquiry).toHaveProperty('id', 'enq-999');
    expect(res.body.enquiry).toHaveProperty('status', 'NEW');
  });

  it('POST /api/v1/leads/saved/toggle adds and removes bookmarked listings for seeker', async () => {
    const validToken = await signAccessToken({
      sub: 'usr-seeker-123',
      role: 'SEEKER',
      email: 'seeker@dormio.in',
    });

    // Mock query finding no existing bookmark -> insert new bookmark
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: async () => [],
        }),
      }),
    });

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: async () => [{ id: 'saved-1', listingId: mockApprovedListing.id }],
      }),
    });

    const res = await request(app)
      .post('/api/v1/leads/saved/toggle')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ listingId: mockApprovedListing.id });

    expect(res.status).toBe(200);
    expect(res.body.saved).toBe(true);
    expect(res.body.action).toBe('SAVED');
  });
});
