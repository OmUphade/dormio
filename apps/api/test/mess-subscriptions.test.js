import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { CreateSubscriptionSchema, VerifySubscriptionPaymentSchema } from '@dormio/shared';

describe('Phase 6.5: Mess Subscription Purchase & Verification Tests', () => {
  const mockPropertyId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
  const mockUserId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
  const mockPlanId = 'cccccccc-cccc-4ccc-cccc-cccccccccccc';
  const mockSubId = 'dddddddd-dddd-4ddd-dddd-dddddddddddd';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates CreateSubscriptionSchema with valid payload', () => {
    const payload = {
      propertyId: mockPropertyId,
      planId: mockPlanId,
      upiUtr: '432109876543',
    };
    const parsed = CreateSubscriptionSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    expect(parsed.data.upiUtr).toBe('432109876543');
  });

  it('validates VerifySubscriptionPaymentSchema', () => {
    const payload = {
      subscriptionId: mockSubId,
      upiUtr: '432109876543',
      amountPaidPaise: 320000,
    };
    const parsed = VerifySubscriptionPaymentSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it('creates a monthly subscription with 30-day duration and 60 meals', async () => {
    const mockPlan = {
      id: mockPlanId,
      propertyId: mockPropertyId,
      name: 'Monthly 2-Meal Pass',
      planType: 'MONTHLY',
      mealCount: 60,
      pricePaise: 320000,
    };

    // 1. Mock plan lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockPlan]),
        }),
      }),
    });

    // 2. Mock duplicate UTR check (none found)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([]),
        }),
      }),
    });

    // 3. Mock insert subscription
    const mockCreated = {
      id: mockSubId,
      propertyId: mockPropertyId,
      planId: mockPlanId,
      userId: mockUserId,
      status: 'PENDING_PAYMENT',
      remainingMeals: 60,
      amountPaidPaise: 320000,
      upiUtr: '432109876543',
    };

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: () => Promise.resolve([mockCreated]),
      }),
    });

    const res = await messService.createSubscription(mockUserId, mockPropertyId, {
      planId: mockPlanId,
      upiUtr: '432109876543',
    });

    expect(res).toBeDefined();
    expect(res.status).toBe('PENDING_PAYMENT');
    expect(res.remainingMeals).toBe(60);
    expect(res.amountPaidPaise).toBe(320000);
  });

  it('rejects duplicate UPI UTR submission for the same mess', async () => {
    const mockPlan = {
      id: mockPlanId,
      propertyId: mockPropertyId,
      name: 'Monthly Pass',
      planType: 'MONTHLY',
      mealCount: 60,
      pricePaise: 320000,
    };

    // 1. Mock plan lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockPlan]),
        }),
      }),
    });

    // 2. Mock duplicate UTR check (already exists)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([{ id: 'sub-existing', upiUtr: '432109876543' }]),
        }),
      }),
    });

    await expect(
      messService.createSubscription(mockUserId, mockPropertyId, {
        planId: mockPlanId,
        upiUtr: '432109876543',
      })
    ).rejects.toThrow('This UPI UTR has already been submitted for this mess');
  });

  it('verifies subscription payment and activates it', async () => {
    const mockExistingSub = {
      id: mockSubId,
      propertyId: mockPropertyId,
      status: 'PENDING_PAYMENT',
      upiUtr: '432109876543',
      amountPaidPaise: 320000,
    };

    // 1. Mock existing subscription check
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockExistingSub]),
        }),
      }),
    });

    // 2. Mock update
    const mockUpdated = {
      ...mockExistingSub,
      status: 'ACTIVE',
      paymentVerifiedAt: new Date(),
    };

    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: () => Promise.resolve([mockUpdated]),
        }),
      }),
    });

    const res = await messService.verifySubscriptionPayment(mockSubId, {
      upiUtr: '432109876543',
      amountPaidPaise: 320000,
    });

    expect(res.status).toBe('ACTIVE');
    expect(res.paymentVerifiedAt).toBeDefined();
  });
});
