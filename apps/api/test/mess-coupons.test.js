import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { CreateCouponTokenSchema } from '@dormio/shared';

describe('Phase 6.6: Mess Meal Coupons & Guest Tokens Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockUserId = '66666666-7777-8888-9999-000000000000';
  const mockSubId = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates CreateCouponTokenSchema with compliant parameters', () => {
    const payload = {
      propertyId: mockPropertyId,
      subscriptionId: mockSubId,
      mealType: 'LUNCH',
      isGuest: true,
      quantity: 2,
      expiryHours: 48,
    };

    const parsed = CreateCouponTokenSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    expect(parsed.data.quantity).toBe(2);
    expect(parsed.data.expiryHours).toBe(48);
  });

  it('generates guest meal tokens and decrements subscription balance', async () => {
    const mockSub = {
      id: mockSubId,
      userId: mockUserId,
      propertyId: mockPropertyId,
      status: 'ACTIVE',
      remainingMeals: 15,
    };

    // 1. Mock subscription lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockSub]),
        }),
      }),
    });

    // 2. Mock subscription update (decrement balance)
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => Promise.resolve([{ ...mockSub, remainingMeals: 13 }]),
      }),
    });

    // 3. Mock insert coupon tokens
    let insertCount = 0;
    vi.spyOn(db, 'insert').mockImplementation(() => ({
      values: (val) => ({
        returning: () => {
          insertCount++;
          return Promise.resolve([
            {
              id: `coupon-${insertCount}`,
              propertyId: mockPropertyId,
              subscriptionId: mockSubId,
              tokenCode: val.tokenCode,
              mealType: val.mealType,
              isGuest: val.isGuest,
              status: 'ACTIVE',
              expiresAt: val.expiresAt,
            },
          ]);
        },
      }),
    }));

    const coupons = await messService.createCouponTokens(mockUserId, {
      propertyId: mockPropertyId,
      subscriptionId: mockSubId,
      mealType: 'LUNCH',
      isGuest: true,
      quantity: 2,
      expiryHours: 24,
    });

    expect(coupons).toHaveLength(2);
    expect(coupons[0].tokenCode).toMatch(/^TOKEN-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(coupons[1].tokenCode).toMatch(/^TOKEN-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(coupons[0].tokenCode).not.toBe(coupons[1].tokenCode);
    expect(coupons[0].isGuest).toBe(true);
  });

  it('throws error when subscription has insufficient meals', async () => {
    const mockSub = {
      id: mockSubId,
      userId: mockUserId,
      propertyId: mockPropertyId,
      status: 'ACTIVE',
      remainingMeals: 1, // Only 1 meal available
    };

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockSub]),
        }),
      }),
    });

    await expect(
      messService.createCouponTokens(mockUserId, {
        propertyId: mockPropertyId,
        subscriptionId: mockSubId,
        mealType: 'LUNCH',
        quantity: 3, // Requests 3 meals
      })
    ).rejects.toThrow('Insufficient remaining meals on subscription');
  });

  it('detects and marks expired coupon token upon lookup', async () => {
    const expiredDate = new Date(Date.now() - 1000 * 60 * 60 * 2); // 2 hours in past
    const mockCouponRow = {
      coupon: {
        id: 'coupon-exp-1',
        tokenCode: 'TOKEN-ABCD-1234',
        status: 'ACTIVE',
        expiresAt: expiredDate,
      },
      property: {
        id: mockPropertyId,
        name: 'Annapurna Mess',
      },
    };

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            limit: () => Promise.resolve([mockCouponRow]),
          }),
        }),
      }),
    });

    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => Promise.resolve([{ ...mockCouponRow.coupon, status: 'EXPIRED' }]),
      }),
    });

    const res = await messService.getCouponByToken('TOKEN-ABCD-1234');
    expect(res).toBeDefined();
    expect(res.coupon.status).toBe('EXPIRED');
  });
});
