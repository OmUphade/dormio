import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { CreateMealSkipSchema } from '@dormio/shared';

describe('Phase 6.8: Meal Skip & Cutoff Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockResidentId = '88888888-8888-4888-a888-888888888888';
  const mockSubId = 'sub-12345';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates CreateMealSkipSchema correctly', () => {
    const validPayload = {
      propertyId: mockPropertyId,
      skipDate: '2026-12-01',
      mealType: 'LUNCH',
      reason: 'Traveling home for weekend',
    };
    const parsed = CreateMealSkipSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);

    const invalidPayload = {
      propertyId: 'invalid-id',
      skipDate: 'not-a-date',
      mealType: 'MIDNIGHT_SNACK',
    };
    const invalidParsed = CreateMealSkipSchema.safeParse(invalidPayload);
    expect(invalidParsed.success).toBe(false);
  });

  it('approves future meal skip and credits correct rebate amount', async () => {
    // 1. Mock active subscription lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: mockSubId,
                propertyId: mockPropertyId,
                userId: mockResidentId,
                status: 'ACTIVE',
              },
            ]),
        }),
      }),
    });

    // 2. Mock duplicate skip check (none exists)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([]),
        }),
      }),
    });

    // 3. Mock getMessProfile for timings and rebate rules
    vi.spyOn(messService, 'getMessProfile').mockResolvedValueOnce({
      profile: {
        timings: {
          lunch: { start: '12:30', end: '14:30' },
        },
        skipCutoffHours: 4,
        skipRebateAmountPaise: 4500,
      },
    });

    // 4. Mock insert into mealSkips
    const mockCreatedSkip = {
      id: 'skip-001',
      propertyId: mockPropertyId,
      subscriptionId: mockSubId,
      userId: mockResidentId,
      skipDate: '2026-12-25',
      mealType: 'LUNCH',
      rebateAmountPaise: 4500,
      status: 'APPROVED',
      createdAt: new Date(),
    };

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: () => Promise.resolve([mockCreatedSkip]),
      }),
    });

    const result = await messService.requestMealSkip(mockResidentId, {
      propertyId: mockPropertyId,
      skipDate: '2026-12-25',
      mealType: 'LUNCH',
    });

    expect(result.id).toBe('skip-001');
    expect(result.status).toBe('APPROVED');
    expect(result.rebateAmountPaise).toBe(4500);
  });

  it('doubles rebate for FULL_DAY meal skips', async () => {
    // 1. Mock subscription
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: mockSubId,
                propertyId: mockPropertyId,
                userId: mockResidentId,
                status: 'ACTIVE',
              },
            ]),
        }),
      }),
    });

    // 2. Mock duplicate check
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([]),
        }),
      }),
    });

    // 3. Mock getMessProfile
    vi.spyOn(messService, 'getMessProfile').mockResolvedValueOnce({
      profile: {
        timings: {
          breakfast: { start: '07:30', end: '09:30' },
        },
        skipCutoffHours: 4,
        skipRebateAmountPaise: 5000,
      },
    });

    // 4. Mock insert
    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: (val) => {
        expect(val.rebateAmountPaise).toBe(10000);
        return {
          returning: () =>
            Promise.resolve([
              {
                id: 'skip-full-001',
                ...val,
              },
            ]),
        };
      },
    });

    const result = await messService.requestMealSkip(mockResidentId, {
      propertyId: mockPropertyId,
      skipDate: '2026-12-30',
      mealType: 'FULL_DAY',
    });

    expect(result.rebateAmountPaise).toBe(10000);
  });

  it('rejects meal skip when cutoff window has expired', async () => {
    // 1. Mock subscription
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: mockSubId,
                propertyId: mockPropertyId,
                userId: mockResidentId,
                status: 'ACTIVE',
              },
            ]),
        }),
      }),
    });

    // 2. Mock duplicate check
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([]),
        }),
      }),
    });

    // 3. Mock mess profile with 4 hour cutoff
    vi.spyOn(messService, 'getMessProfile').mockResolvedValueOnce({
      profile: {
        timings: {
          lunch: { start: '12:00', end: '14:00' },
        },
        skipCutoffHours: 4,
      },
    });

    // Attempt to skip a meal that occurred yesterday
    await expect(
      messService.requestMealSkip(mockResidentId, {
        propertyId: mockPropertyId,
        skipDate: '2020-01-01',
        mealType: 'LUNCH',
      })
    ).rejects.toThrow(/cutoff deadline passed/i);
  });

  it('rejects duplicate skip request for same date and meal', async () => {
    // 1. Mock subscription
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: mockSubId,
                propertyId: mockPropertyId,
                userId: mockResidentId,
                status: 'ACTIVE',
              },
            ]),
        }),
      }),
    });

    // 2. Mock duplicate check returning an existing skip
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: 'existing-skip',
                skipDate: '2026-12-15',
                mealType: 'LUNCH',
              },
            ]),
        }),
      }),
    });

    await expect(
      messService.requestMealSkip(mockResidentId, {
        propertyId: mockPropertyId,
        skipDate: '2026-12-15',
        mealType: 'LUNCH',
      })
    ).rejects.toThrow(/already recorded/i);
  });
});
