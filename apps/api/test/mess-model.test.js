import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { DietaryType, MealType, CreateMessProfileSchema, LinkMessSchema } from '@dormio/shared';

describe('Phase 6.1: Mess Property Model, Service Area, Timings & Linking Suite', () => {
  const mockHostelId = '11111111-1111-4111-a111-111111111111';
  const mockMessId = '22222222-2222-4222-a222-222222222222';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates CreateMessProfileSchema with dietary type, cuisine, radius, and timing slots', () => {
    const validData = {
      propertyId: mockMessId,
      cuisineTypes: ['North Indian', 'Maharashtrian', 'South Indian'],
      dietaryType: DietaryType.VEG_NON_VEG,
      serviceRadiusKm: 6.5,
      timings: {
        breakfast: { start: '07:30', end: '09:30' },
        lunch: { start: '12:30', end: '14:30' },
        snacks: { start: '17:00', end: '18:30' },
        dinner: { start: '19:30', end: '22:00' },
      },
      hygieneRating: 4.8,
      skipCutoffHours: 4,
      skipRebateAmountPaise: 5000,
    };

    const parsed = CreateMessProfileSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
    expect(parsed.data.skipRebateAmountPaise).toBe(5000);
    expect(parsed.data.serviceRadiusKm).toBe(6.5);
  });

  it('rejects invalid timing formats or invalid dietary flags', () => {
    const invalidData = {
      propertyId: mockMessId,
      dietaryType: 'INVALID_DIET',
      timings: {
        lunch: { start: '12:99', end: '25:00' },
      },
    };

    const parsed = CreateMessProfileSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });

  it('upserts a mess profile returning updated fields', async () => {
    const mockExisting = [
      {
        id: 'prof-1',
        propertyId: mockMessId,
      },
    ];

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: async () => mockExisting,
        }),
      }),
    });

    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              propertyId: mockMessId,
              cuisineTypes: ['Pure Veg Jain', 'Gujarati'],
              dietaryType: DietaryType.PURE_VEG,
              serviceRadiusKm: '4.0',
              hygieneRating: '4.9',
            },
          ],
        }),
      }),
    });

    const result = await messService.upsertMessProfile(mockMessId, {
      cuisineTypes: ['Pure Veg Jain', 'Gujarati'],
      dietaryType: DietaryType.PURE_VEG,
      serviceRadiusKm: 4.0,
      hygieneRating: 4.9,
    });

    expect(result.dietaryType).toBe(DietaryType.PURE_VEG);
    expect(result.cuisineTypes).toContain('Gujarati');
  });

  it('links a mess to a hostel property and enables mess_link feature flag', async () => {
    const mockHostel = {
      id: mockHostelId,
      name: 'Greenfield Boys Hostel',
      features: { mess_link: false, cctv: true },
    };
    const mockMess = {
      id: mockMessId,
      name: 'Annapurna Dining Hall',
      kind: 'MESS',
    };

    vi.spyOn(db, 'select')
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [mockHostel],
          }),
        }),
      })
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [mockMess],
          }),
        }),
      });

    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              ...mockHostel,
              linkedMessPropertyId: mockMessId,
              features: { mess_link: true, cctv: true },
            },
          ],
        }),
      }),
    });

    const linked = await messService.linkMess(mockHostelId, mockMessId);
    expect(linked.linkedMessPropertyId).toBe(mockMessId);
    expect(linked.features.mess_link).toBe(true);
  });

  it('unlinks a mess from a hostel and disables mess_link flag', async () => {
    const mockHostel = {
      id: mockHostelId,
      name: 'Greenfield Boys Hostel',
      linkedMessPropertyId: mockMessId,
      features: { mess_link: true, cctv: true },
    };

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: async () => [mockHostel],
        }),
      }),
    });

    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              ...mockHostel,
              linkedMessPropertyId: null,
              features: { mess_link: false, cctv: true },
            },
          ],
        }),
      }),
    });

    const unlinked = await messService.linkMess(mockHostelId, null);
    expect(unlinked.linkedMessPropertyId).toBeNull();
    expect(unlinked.features.mess_link).toBe(false);
  });
});
