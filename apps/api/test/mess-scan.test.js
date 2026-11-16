import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { CreateMealScanSchema } from '@dormio/shared';

describe('Phase 6.7: Meal Counter Scan & Duplicate Prevention Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockStaffId = '99999999-9999-4999-a999-999999999999';
  const mockResidentId = '88888888-8888-4888-a888-888888888888';
  const mockSubId = 'sub-12345';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates CreateMealScanSchema with compliant token and mealType', () => {
    const payload = {
      token: mockResidentId,
      mealType: 'LUNCH',
    };
    const parsed = CreateMealScanSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it('approves scan for active resident and decrements balance', async () => {
    const mockSubRow = {
      sub: {
        id: mockSubId,
        propertyId: mockPropertyId,
        userId: mockResidentId,
        status: 'ACTIVE',
        remainingMeals: 20,
      },
      user: {
        id: mockResidentId,
        fullName: 'Rohan Sharma',
      },
      plan: {
        name: 'Flexi 30-Meal',
      },
    };

    // 1. Mock active subscription query
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          leftJoin: () => ({
            where: () => ({
              limit: () => Promise.resolve([mockSubRow]),
            }),
          }),
        }),
      }),
    });

    // 2. Mock duplicate scan query (no duplicate found)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([]),
        }),
      }),
    });

    // 3. Mock subscription balance update
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: () => Promise.resolve([{ ...mockSubRow.sub, remainingMeals: 19 }]),
        }),
      }),
    });

    // 4. Mock insert into mealScans
    const mockScan = {
      id: 'scan-001',
      createdAt: new Date(),
    };
    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: () => Promise.resolve([mockScan]),
      }),
    });

    const res = await messService.recordMealScan(mockPropertyId, mockStaffId, {
      token: mockResidentId,
      mealType: 'LUNCH',
      scanDate: '2026-11-16',
    });

    expect(res.success).toBe(true);
    expect(res.resident.name).toBe('Rohan Sharma');
    expect(res.remainingMeals).toBe(19);
    expect(res.mealType).toBe('LUNCH');
  });

  it('blocks duplicate scan on the same date for the same meal slot', async () => {
    const mockSubRow = {
      sub: {
        id: mockSubId,
        propertyId: mockPropertyId,
        userId: mockResidentId,
        status: 'ACTIVE',
        remainingMeals: 19,
      },
      user: {
        id: mockResidentId,
        fullName: 'Rohan Sharma',
      },
      plan: {
        name: 'Flexi 30-Meal',
      },
    };

    // 1. Mock active subscription query
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          leftJoin: () => ({
            where: () => ({
              limit: () => Promise.resolve([mockSubRow]),
            }),
          }),
        }),
      }),
    });

    // 2. Mock duplicate scan query (already scanned for lunch today!)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: 'existing-scan-99',
                propertyId: mockPropertyId,
                userId: mockResidentId,
                mealType: 'LUNCH',
                scanDate: '2026-11-16',
              },
            ]),
        }),
      }),
    });

    await expect(
      messService.recordMealScan(mockPropertyId, mockStaffId, {
        token: mockResidentId,
        mealType: 'LUNCH',
        scanDate: '2026-11-16',
      })
    ).rejects.toThrow('Meal already claimed for LUNCH today (2026-11-16)');
  });

  it('approves scan with coupon token and marks coupon as REDEEMED', async () => {
    const mockCoupon = {
      id: 'coupon-1',
      propertyId: mockPropertyId,
      tokenCode: 'TOKEN-ABCD-5678',
      status: 'ACTIVE',
      mealType: 'ANY',
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 12),
      subscriptionId: null,
    };

    // 1. Mock coupon lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockCoupon]),
        }),
      }),
    });

    // 2. Mock coupon update to REDEEMED
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => Promise.resolve([{ ...mockCoupon, status: 'REDEEMED' }]),
      }),
    });

    // 3. Mock insert meal scan
    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: () => Promise.resolve([{ id: 'scan-coupon-1', createdAt: new Date() }]),
      }),
    });

    const res = await messService.recordMealScan(mockPropertyId, mockStaffId, {
      token: 'TOKEN-ABCD-5678',
      mealType: 'DINNER',
      scanDate: '2026-11-16',
    });

    expect(res.success).toBe(true);
    expect(res.mealType).toBe('DINNER');
  });

  it('rejects coupon that has already been redeemed', async () => {
    const mockRedeemedCoupon = {
      id: 'coupon-redeemed-2',
      propertyId: mockPropertyId,
      tokenCode: 'TOKEN-ABCD-9999',
      status: 'REDEEMED',
      expiresAt: new Date(Date.now() + 1000 * 60 * 60),
    };

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockRedeemedCoupon]),
        }),
      }),
    });

    await expect(
      messService.recordMealScan(mockPropertyId, mockStaffId, {
        token: 'TOKEN-ABCD-9999',
        mealType: 'LUNCH',
      })
    ).rejects.toThrow('This meal coupon has already been redeemed');
  });
});
