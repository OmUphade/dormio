import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { GenerateMessInvoiceSchema, PayMessInvoiceSchema } from '@dormio/shared';

describe('Phase 6.9: Mess Billing & Invoice Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockResidentId = '88888888-8888-4888-a888-888888888888';
  const mockSubId = 'sub-billing-01';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates GenerateMessInvoiceSchema and PayMessInvoiceSchema', () => {
    const validGenerate = {
      subscriptionId: '11111111-1111-4111-a111-111111111111',
      billingMonth: '2026-11',
    };
    expect(GenerateMessInvoiceSchema.safeParse(validGenerate).success).toBe(true);

    const invalidGenerate = {
      subscriptionId: 'invalid-id',
      billingMonth: '2026/11',
    };
    expect(GenerateMessInvoiceSchema.safeParse(invalidGenerate).success).toBe(false);

    const validPay = {
      upiUtr: 'UTR1234567890',
    };
    expect(PayMessInvoiceSchema.safeParse(validPay).success).toBe(true);
  });

  it('generates monthly invoice deducting approved skip rebates', async () => {
    const mockSubRow = {
      subscription: {
        id: mockSubId,
        propertyId: mockPropertyId,
        userId: mockResidentId,
        planId: 'plan-01',
      },
      plan: {
        id: 'plan-01',
        name: 'Standard Monthly Mess',
        planType: 'MONTHLY',
        pricePaise: 350000, // Rs 3,500
      },
      user: {
        id: mockResidentId,
        fullName: 'Kunal Verma',
      },
    };

    // 1. Mock select subscription + plan + user
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          innerJoin: () => ({
            where: () => ({
              limit: () => Promise.resolve([mockSubRow]),
            }),
          }),
        }),
      }),
    });

    // 2. Mock select approved skips for this month (e.g. 2 skips @ 5000 paise each = 10000 paise rebate)
    const mockSkips = [
      {
        id: 'skip-1',
        subscriptionId: mockSubId,
        skipDate: '2026-11-05',
        mealType: 'LUNCH',
        rebateAmountPaise: 5000,
        status: 'APPROVED',
      },
      {
        id: 'skip-2',
        subscriptionId: mockSubId,
        skipDate: '2026-11-12',
        mealType: 'DINNER',
        rebateAmountPaise: 5000,
        status: 'APPROVED',
      },
    ];

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve(mockSkips),
      }),
    });

    // 3. Mock invoice insert
    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: (val) => {
        expect(val.baseAmountPaise).toBe(350000);
        expect(val.rebateAmountPaise).toBe(10000);
        expect(val.netAmountPaise).toBe(340000); // 350000 - 10000
        expect(val.status).toBe('PENDING');
        return {
          returning: () =>
            Promise.resolve([
              {
                id: 'inv-101',
                ...val,
              },
            ]),
        };
      },
    });

    const invoice = await messService.generateMonthlyInvoice(mockPropertyId, mockSubId, '2026-11');

    expect(invoice.id).toBe('inv-101');
    expect(invoice.netAmountPaise).toBe(340000);
    expect(invoice.breakdown.skipsCount).toBe(2);
  });

  it('calculates mess billing summary metrics correctly', async () => {
    const mockInvoices = [
      {
        invoice: {
          id: 'inv-1',
          baseAmountPaise: 350000,
          rebateAmountPaise: 10000,
          netAmountPaise: 340000,
          status: 'PAID',
        },
        user: { id: 'u1', fullName: 'User 1', phone: '9999999991' },
      },
      {
        invoice: {
          id: 'inv-2',
          baseAmountPaise: 350000,
          rebateAmountPaise: 5000,
          netAmountPaise: 345000,
          status: 'PENDING',
        },
        user: { id: 'u2', fullName: 'User 2', phone: '9999999992' },
      },
    ];

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () => Promise.resolve(mockInvoices),
          }),
        }),
      }),
    });

    const summary = await messService.getMessBillingSummary(mockPropertyId, '2026-11');
    expect(summary.totalInvoices).toBe(2);
    expect(summary.paidCount).toBe(1);
    expect(summary.pendingCount).toBe(1);
    expect(summary.totalGrossPaise).toBe(700000);
    expect(summary.totalRebatesPaise).toBe(15000);
    expect(summary.totalNetPaise).toBe(685000);
    expect(summary.totalCollectedPaise).toBe(340000);
  });

  it('marks invoice as PAID and marks skips as CREDITED when paid', async () => {
    const mockInvoice = {
      id: 'inv-pay-01',
      propertyId: mockPropertyId,
      subscriptionId: mockSubId,
      userId: mockResidentId,
      billingMonth: '2026-11',
      status: 'PENDING',
      netAmountPaise: 340000,
    };

    // 1. Mock invoice lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockInvoice]),
        }),
      }),
    });

    // 2. Mock invoice update to PAID
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: () =>
            Promise.resolve([{ ...mockInvoice, status: 'PAID', upiUtr: 'UTR99887766' }]),
        }),
      }),
    });

    // 3. Mock skips lookup to credit them
    const mockSkips = [
      { id: 'skip-1', subscriptionId: mockSubId, skipDate: '2026-11-05', status: 'APPROVED' },
    ];
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve(mockSkips),
      }),
    });

    // 4. Mock skip update to CREDITED
    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: () => Promise.resolve([]),
      }),
    });

    const paid = await messService.payInvoice('inv-pay-01', mockResidentId, 'UTR99887766');
    expect(paid.status).toBe('PAID');
    expect(paid.upiUtr).toBe('UTR99887766');
  });
});
