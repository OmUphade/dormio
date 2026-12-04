/**
 * @file critical-logic.test.js - Task 15.1 Unit Tests for Financial, Curfew, Permissions, and Ranking Rules
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { paymentService } from '../src/modules/payments/service.js';
import { evaluateCurfew } from '../src/modules/security/service.js';
import { defineAbilityFor } from '../src/modules/auth/policies.js';
import { computeBayesianAggregate } from '../src/modules/reviews/service.js';
import { bookingService } from '../src/modules/bookings/service.js';
import { db } from '../src/infra/db.js';
import { Actions, Subjects } from '@dormio/shared';

describe('Task 15.1: Critical Domain Logic Unit Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rent Late-Fee Rules Engine (Paise precision)', () => {
    const invoice = {
      id: 'inv-1',
      baseRentPaise: 1000000, // INR 10,000
      dueDate: new Date('2026-11-05T00:00:00Z'),
    };

    it('returns 0 within due date and grace period', () => {
      const feeConfig = { gracePeriodDays: 3, lateFeeType: 'FIXED', lateFeeAmountPaise: 25000 };
      expect(
        paymentService.calculateLateFee(invoice, feeConfig, new Date('2026-11-08T00:00:00Z'))
      ).toBe(0);
    });

    it('applies FIXED late fee once grace expires', () => {
      const feeConfig = { gracePeriodDays: 3, lateFeeType: 'FIXED', lateFeeAmountPaise: 25000 };
      expect(
        paymentService.calculateLateFee(invoice, feeConfig, new Date('2026-11-09T12:00:00Z'))
      ).toBe(25000);
    });

    it('computes DAILY_FIXED rate and respects lateFeeMaxCapPaise', () => {
      const feeConfig = {
        gracePeriodDays: 2,
        lateFeeType: 'DAILY_FIXED',
        lateFeeDailyPaise: 10000,
        lateFeeMaxCapPaise: 45000,
      };
      // Grace ends Nov 7; Nov 9 = 2 days overdue -> 20,000 paise
      expect(
        paymentService.calculateLateFee(invoice, feeConfig, new Date('2026-11-09T00:00:00Z'))
      ).toBe(20000);
      // Nov 20 = 13 days overdue -> capped at 45,000 paise
      expect(
        paymentService.calculateLateFee(invoice, feeConfig, new Date('2026-11-20T00:00:00Z'))
      ).toBe(45000);
    });

    it('computes PERCENTAGE_DAILY (0.1%/day) and respects cap', () => {
      const feeConfig = {
        gracePeriodDays: 0,
        lateFeeType: 'PERCENTAGE_DAILY',
        lateFeeMaxCapPaise: 50000,
      };
      // Nov 8 = 3 days overdue -> 0.1% * 3 * 10,000 INR = 30 INR = 3,000 paise
      expect(
        paymentService.calculateLateFee(invoice, feeConfig, new Date('2026-11-08T00:00:00Z'))
      ).toBe(3000);
    });
  });

  describe('Curfew Evaluation in IST (UTC+5:30)', () => {
    // 22:00 IST = 16:30 UTC; grace 15 min => cutoff 22:15 IST = 16:45 UTC
    it('allows check-in before curfew and within 15m grace window', () => {
      expect(evaluateCurfew(new Date('2026-11-10T16:20:00Z'), '22:00', '06:00', 15)).toEqual({
        isLate: false,
        minutesLate: 0,
      });
      expect(evaluateCurfew(new Date('2026-11-10T16:40:00Z'), '22:00', '06:00', 15)).toEqual({
        isLate: false,
        minutesLate: 0,
      });
    });

    it('flags late breach after grace and accurately measures minutes past 22:00 IST', () => {
      // 17:15 UTC = 22:45 IST (45m late)
      expect(evaluateCurfew(new Date('2026-11-10T17:15:00Z'), '22:00', '06:00', 15)).toEqual({
        isLate: true,
        minutesLate: 45,
      });
    });

    it('handles midnight rollover correctly before 06:00 IST unlock', () => {
      // 19:30 UTC = 01:00 IST next day -> 180 minutes past 22:00 IST
      expect(evaluateCurfew(new Date('2026-11-10T19:30:00Z'), '22:00', '06:00', 15)).toEqual({
        isLate: true,
        minutesLate: 180,
      });
    });

    it('clears late flag once morning unlock (06:00 IST = 00:30 UTC) is reached', () => {
      expect(evaluateCurfew(new Date('2026-11-11T00:35:00Z'), '22:00', '06:00', 15)).toEqual({
        isLate: false,
        minutesLate: 0,
      });
    });
  });

  describe('Cancellation & Deposit Refund Math', () => {
    it('calculates 100%, 50%, and 0% booking token refund tiers strictly by move-in days', async () => {
      const makeBookingRow = (daysOut) => {
        const target = new Date(Date.now() + daysOut * 24 * 60 * 60 * 1000);
        return {
          id: 'bk-1',
          userId: 'usr-1',
          propertyId: 'prop-1',
          tokenAmountPaise: 500000, // INR 5,000
          status: 'APPROVED',
          moveInDate: target.toISOString().slice(0, 10),
        };
      };

      const runCancelWithDays = async (daysOut) => {
        vi.spyOn(db, 'select')
          .mockReturnValueOnce({
            from: () => ({
              where: () => ({
                limit: async () => [makeBookingRow(daysOut)],
              }),
            }),
          })
          .mockReturnValueOnce({
            from: () => ({
              where: () => ({
                limit: async () => [],
              }),
            }),
          });
        vi.spyOn(db, 'update').mockReturnValueOnce({
          set: () => ({
            where: () => ({
              returning: async () => [{ ...makeBookingRow(daysOut), status: 'CANCELLED' }],
            }),
          }),
        });
        return bookingService.cancelBooking('usr-1', 'bk-1');
      };

      const full = await runCancelWithDays(10);
      expect(full.refundPercentage).toBe(100);
      expect(full.refundPaise).toBe(500000);

      const half = await runCancelWithDays(4);
      expect(half.refundPercentage).toBe(50);
      expect(half.refundPaise).toBe(250000);

      const none = await runCancelWithDays(1);
      expect(none.refundPercentage).toBe(0);
      expect(none.refundPaise).toBe(0);
    });

    it('clamps vacate deposit refund at 0 when deductions exceed security deposit', async () => {
      const stayRow = {
        id: 'stay-1',
        propertyId: 'prop-1',
        bedId: 'bed-1',
        securityDepositPaise: 1000000,
      };
      vi.spyOn(db, 'transaction').mockImplementationOnce(async (cb) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => ({ limit: async () => [stayRow] }),
            }),
          }),
          update: () => ({
            set: (vals) => ({
              where: () => ({
                returning: async () => [{ ...stayRow, ...vals }],
              }),
            }),
          }),
        })
      );

      const vacated = await bookingService.vacateAndRefund('prop-1', 'stay-1', 'staff-1', {
        deductionsPaise: 1500000,
        deductionNotes: 'Damaged AC + unpaid rent',
        refundUtr: 'REF000123456',
      });
      expect(vacated.depositRefundAmountPaise).toBe(0);
    });
  });

  describe('CASL Permission Matrix Across Roles', () => {
    it('restricts guests to published listings only', () => {
      const guestAbility = defineAbilityFor(null);
      expect(guestAbility.can(Actions.READ, Subjects.LISTING)).toBe(true);
      expect(guestAbility.can(Actions.CREATE, Subjects.BOOKING)).toBe(false);
      expect(guestAbility.can(Actions.MANAGE, Subjects.ALL)).toBe(false);
    });

    it('grants PLATFORM_ADMIN universal manage rights and restricts MODERATOR from financials', () => {
      const admin = defineAbilityFor({ id: 'a1', role: 'PLATFORM_ADMIN' });
      const mod = defineAbilityFor({ id: 'm1', role: 'MODERATOR' });
      expect(admin.can(Actions.MANAGE, Subjects.PAYMENT)).toBe(true);
      expect(mod.can(Actions.UPDATE, Subjects.LISTING)).toBe(true);
      expect(mod.can(Actions.VERIFY, Subjects.PAYMENT)).toBe(false);
    });

    it('enforces distinct property roles: OWNER vs GUARD vs ACCOUNTANT vs RESIDENT', () => {
      const guard = defineAbilityFor({ id: 'u1', role: 'SEEKER' }, { propertyRole: 'GUARD' });
      expect(guard.can(Actions.CREATE, Subjects.GATE)).toBe(true);
      expect(guard.can(Actions.UPDATE, Subjects.PAYMENT)).toBe(false);

      const accountant = defineAbilityFor(
        { id: 'u2', role: 'SEEKER' },
        { propertyRole: 'ACCOUNTANT' }
      );
      expect(accountant.can(Actions.UPDATE, Subjects.PAYMENT)).toBe(true);
      expect(accountant.can(Actions.CREATE, Subjects.GATE)).toBe(false);

      const resident = defineAbilityFor({ id: 'u3', role: 'SEEKER' }, { propertyRole: 'RESIDENT' });
      expect(resident.can(Actions.CREATE, Subjects.COMPLAINT)).toBe(true);
      expect(resident.can(Actions.DELETE, Subjects.PROPERTY)).toBe(false);
    });
  });

  describe('Bayesian Rating Ranking Aggregate', () => {
    it('anchors unreviewed properties at prior mean 4.0 (40) and prevents 1-review distortion', () => {
      expect(computeBayesianAggregate([])).toEqual({
        ratingCount: 0,
        ratingAvgScaled: 0,
        bayesianScaled: 40,
      });

      // A single 5.0 (50) review yields (5*40 + 50) / 6 = 41.67 -> 42 (4.2)
      const singleFive = computeBayesianAggregate([50]);
      expect(singleFive.ratingAvgScaled).toBe(50);
      expect(singleFive.bayesianScaled).toBe(42);

      // Twenty 4.8 (48) reviews heavily dominate: (200 + 960) / 25 = 46.4 -> 46 (4.6)
      const twentyHigh = computeBayesianAggregate(new Array(20).fill(48));
      expect(twentyHigh.bayesianScaled).toBeGreaterThan(singleFive.bayesianScaled);
    });
  });
});
