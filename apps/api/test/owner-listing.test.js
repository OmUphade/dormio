import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { geocodingService } from '../src/modules/geocoding/service.js';
import { inventoryService } from '../src/modules/inventory/service.js';
import { listingService } from '../src/modules/listings/service.js';
import { propertyService } from '../src/modules/properties/service.js';
import { institutionService } from '../src/modules/institutions/service.js';
import { moderationService } from '../src/modules/moderation/service.js';
import { BedStatus, ListingStatus } from '@dormio/shared';

describe('Phase 4: Owner Onboarding, Listings & Inventory Suite', () => {
  const mockPropertyId = 'prop-4444-4444-4444-444444444444';
  const mockListingId = 'list-5555-5555-5555-555555555555';
  const mockRoomId = 'room-6666-6666-6666-666666666666';
  const mockBedId = 'bed-7777-7777-7777-777777777777';

  it('calculates occupancy summary accurately from bed status counts', async () => {
    // Mock db.select for beds
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: async () => [
          { status: BedStatus.OCCUPIED },
          { status: BedStatus.OCCUPIED },
          { status: BedStatus.AVAILABLE },
          { status: BedStatus.RESERVED },
        ],
      }),
    });

    const summary = await inventoryService.getOccupancySummary(mockPropertyId);
    expect(summary.totalBeds).toBe(4);
    expect(summary.occupiedBeds).toBe(2);
    expect(summary.availableBeds).toBe(1);
    expect(summary.reservedBeds).toBe(1);
    expect(summary.occupancyRatePercent).toBe(50);
  });

  it('geocoding service returns cached coordinates when available in DB', async () => {
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: async () => [
            {
              query: 'hinjawadi phase 1',
              displayName: 'Hinjawadi Phase 1, Pune, Maharashtra',
              lat: '18.5913',
              lng: '73.7389',
              address: { city: 'Pune' },
            },
          ],
        }),
      }),
    });

    const results = await geocodingService.geocode('Hinjawadi Phase 1');
    expect(results.length).toBe(1);
    expect(results[0].lat).toBe(18.5913);
    expect(results[0].lng).toBe(73.7389);
    expect(results[0].fromCache).toBe(true);
  });

  it('submitting listing for review validates presence of media and rooms', async () => {
    // Mock getListingDetails returning 0 rooms
    vi.spyOn(listingService, 'getListingDetails').mockResolvedValueOnce({
      id: mockListingId,
      media: [{ id: 'm-1' }],
      rooms: [],
    });

    await expect(listingService.submitForReview(mockListingId)).rejects.toThrow(
      'Please configure at least one room type before submitting'
    );
  });

  it('moderating listing updates status and sets published timestamp on approval', async () => {
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              id: mockListingId,
              status: ListingStatus.APPROVED,
              verifiedListing: true,
              publishedAt: new Date(),
            },
          ],
        }),
      }),
    });

    const result = await moderationService.reviewListing(mockListingId, { approved: true });
    expect(result.status).toBe(ListingStatus.APPROVED);
    expect(result.verifiedListing).toBe(true);
  });

  it('institution service toggles private campus visibility', async () => {
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              id: mockPropertyId,
              isInstitutionOnly: true,
            },
          ],
        }),
      }),
    });

    const updated = await institutionService.setInstitutionOnly(mockPropertyId, true);
    expect(updated.isInstitutionOnly).toBe(true);
  });

  it('confirmFreshness updates availabilityConfirmedAt to refresh stale listings', async () => {
    const now = new Date();
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              id: mockPropertyId,
              availabilityConfirmedAt: now,
            },
          ],
        }),
      }),
    });

    const result = await propertyService.confirmFreshness(mockPropertyId);
    expect(result.availabilityConfirmedAt).toBeDefined();
  });
});
