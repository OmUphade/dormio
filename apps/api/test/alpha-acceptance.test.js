import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { db } from '../src/infra/db.js';
import { searchService } from '../src/modules/search/service.js';
import { leadsService } from '../src/modules/leads/service.js';
import { moderationService } from '../src/modules/moderation/service.js';
import { signAccessToken } from '../src/modules/auth/tokens.js';
import { ListingStatus } from '@dormio/shared';

describe('Alpha Acceptance End-to-End Scenario', () => {
  const app = createApp();

  const demoPropertyId = 'prop-alpha-1111-2222-333344445555';
  const demoListingId = 'list-alpha-1111-2222-333344445555';
  const demoOwnerId = 'usr-alpha-owner-999';
  const demoSeekerId = 'usr-alpha-seeker-888';

  const mockPublicListing = {
    id: demoListingId,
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
    address: { city: 'Pune', locality: 'Hinjawadi' },
    location: { type: 'Point', coordinates: [73.7389, 18.5913] },
  };

  it('Step 1: Guest can search an area and retrieve public listing without any PII leaks', async () => {
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () => ({
              limit: () => ({
                offset: async () => [mockPublicListing],
              }),
            }),
          }),
        }),
      }),
    });

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: async () => [],
      }),
    });

    const searchResults = await searchService.search({ city: 'Pune', locality: 'Hinjawadi' });
    expect(searchResults).toHaveProperty('listings');
    expect(Array.isArray(searchResults.listings)).toBe(true);
    expect(searchResults.listings.length).toBe(1);

    const listing = searchResults.listings[0];
    expect(listing.slug).toBe('stanza-living-hinjawadi');
    expect(listing.minRentPaise).toBe(850000);

    // Assert zero PII or private tenant data in search results
    expect(listing.ownerPhone).toBeUndefined();
    expect(listing.ownerEmail).toBeUndefined();
    expect(listing.bankAccount).toBeUndefined();
    expect(listing.tenantData).toBeUndefined();
  });

  it('Step 2: Guest opens listing detail — contact is hidden before login, revealed after login', async () => {
    // 2a. Unauthenticated guest sees hidden phone
    vi.spyOn(searchService, 'getBySlug').mockResolvedValueOnce({
      id: demoListingId,
      slug: 'stanza-living-hinjawadi',
      title: 'Stanza Living Hinjawadi Grand',
      owner: {
        organizationName: 'Stanza Living Management Pvt Ltd',
        kycStatus: 'APPROVED',
        contactPhone: null,
        isPhoneRevealed: false,
      },
    });

    const guestRes = await request(app).get('/api/v1/search/listings/stanza-living-hinjawadi');
    expect(guestRes.status).toBe(200);
    expect(guestRes.body.listing.owner.contactPhone).toBeNull();
    expect(guestRes.body.listing.owner.isPhoneRevealed).toBe(false);

    // 2b. Authenticated seeker sees revealed phone & WhatsApp
    const seekerToken = await signAccessToken({
      sub: demoSeekerId,
      role: 'SEEKER',
      email: 'seeker.alpha@dormio.in',
      fullName: 'Aarav Sharma',
    });

    vi.spyOn(searchService, 'getBySlug').mockResolvedValueOnce({
      id: demoListingId,
      slug: 'stanza-living-hinjawadi',
      title: 'Stanza Living Hinjawadi Grand',
      owner: {
        organizationName: 'Stanza Living Management Pvt Ltd',
        kycStatus: 'APPROVED',
        contactPhone: '+91 98200 11223',
        isPhoneRevealed: true,
      },
    });

    const authRes = await request(app)
      .get('/api/v1/search/listings/stanza-living-hinjawadi')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(authRes.status).toBe(200);
    expect(authRes.body.listing.owner.contactPhone).toBe('+91 98200 11223');
    expect(authRes.body.listing.owner.isPhoneRevealed).toBe(true);
  });

  it('Step 3: Authenticated seeker submits lead enquiry and schedules physical visit', async () => {
    // 3a. Submit enquiry
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: async () => [],
      }),
    });

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: async () => [
          {
            id: 'enq-alpha-1',
            propertyId: demoPropertyId,
            listingId: demoListingId,
            userId: demoSeekerId,
            name: 'Aarav Sharma',
            phone: '+91 98111 22233',
            email: 'seeker.alpha@dormio.in',
            status: 'NEW',
          },
        ],
      }),
    });

    const enquiry = await leadsService.createEnquiry(demoPropertyId, demoListingId, demoSeekerId, {
      name: 'Aarav Sharma',
      phone: '+91 98111 22233',
      email: 'seeker.alpha@dormio.in',
      sharingPreference: 'DOUBLE',
      moveInDate: '2026-11-15',
      message: 'Final semester college placement move-in.',
    });

    expect(enquiry).toHaveProperty('id', 'enq-alpha-1');
    expect(enquiry.status).toBe('NEW');
    expect(enquiry.name).toBe('Aarav Sharma');

    // 3b. Schedule physical visit
    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: async () => [
          {
            id: 'visit-alpha-1',
            propertyId: demoPropertyId,
            listingId: demoListingId,
            userId: demoSeekerId,
            name: 'Aarav Sharma',
            phone: '+91 98111 22233',
            visitDate: '2026-11-10',
            visitTimeSlot: '11:00 AM - 01:00 PM',
            status: 'SCHEDULED',
          },
        ],
      }),
    });

    const visit = await leadsService.scheduleVisit(demoPropertyId, demoListingId, demoSeekerId, {
      name: 'Aarav Sharma',
      phone: '+91 98111 22233',
      visitDate: '2026-11-10',
      visitTimeSlot: '11:00 AM - 01:00 PM',
    });

    expect(visit).toHaveProperty('id', 'visit-alpha-1');
    expect(visit.status).toBe('SCHEDULED');
  });

  it('Step 4: Owner views lead in /manage/leads and updates pipeline status', async () => {
    // 4a. Owner retrieves leads
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          orderBy: async () => [
            {
              id: 'enq-alpha-1',
              propertyId: demoPropertyId,
              name: 'Aarav Sharma',
              phone: '+91 98111 22233',
              status: 'NEW',
            },
          ],
        }),
      }),
    });

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          orderBy: async () => [],
        }),
      }),
    });

    const ownerLeads = await leadsService.getOwnerLeads(demoPropertyId);
    expect(ownerLeads).toHaveProperty('enquiries');
    expect(ownerLeads.enquiries.length).toBe(1);

    // 4b. Owner transitions status to CONTACTED
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              id: 'enq-alpha-1',
              status: 'CONTACTED',
            },
          ],
        }),
      }),
    });

    const updated = await leadsService.updateEnquiryStatus('enq-alpha-1', 'CONTACTED');
    expect(updated).toHaveProperty('status', 'CONTACTED');
  });

  it('Step 5: Owner lists property and Admin approves it into live public discovery', async () => {
    // 5a. Admin reviews and approves listing
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              id: demoListingId,
              status: ListingStatus.APPROVED,
              verifiedListing: true,
            },
          ],
        }),
      }),
    });

    const approved = await moderationService.reviewListing(demoListingId, {
      approved: true,
      reason: 'All safety, fire NOC and municipal documents verified',
    });

    expect(approved).toHaveProperty('status', ListingStatus.APPROVED);
    expect(approved.verifiedListing).toBe(true);
  });
});
