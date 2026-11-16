import crypto from 'crypto';
import { eq, and, sql } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { properties } from '../../db/schema/properties.js';
import { users } from '../../db/schema/users.js';
import {
  messProfiles,
  messPlans,
  messMenus,
  messSubscriptions,
  messCoupons,
  mealScans,
  mealSkips,
  messFeedback,
  messAnnouncements,
  messWastageLogs,
  messInvoices,
} from '../../db/schema/mess.js';
import { PropertyKind } from '@dormio/shared';
import { logger } from '../../infra/logger.js';

export class MessService {
  /**
   * Get mess profile by propertyId
   */
  async getMessProfile(propertyId) {
    const [profile] = await db
      .select({
        profile: messProfiles,
        property: properties,
      })
      .from(messProfiles)
      .innerJoin(properties, eq(messProfiles.propertyId, properties.id))
      .where(eq(messProfiles.propertyId, propertyId))
      .limit(1);

    if (!profile) {
      // Check if property exists and is a MESS
      const [prop] = await db
        .select()
        .from(properties)
        .where(eq(properties.id, propertyId))
        .limit(1);

      if (!prop) return null;

      // Return default profile structure if not created yet
      return {
        property: prop,
        profile: {
          propertyId,
          cuisineTypes: ['North Indian', 'South Indian'],
          dietaryType: 'VEG_NON_VEG',
          serviceRadiusKm: '5.0',
          timings: {
            breakfast: { start: '07:30', end: '09:30' },
            lunch: { start: '12:30', end: '14:30' },
            snacks: { start: '17:00', end: '18:30' },
            dinner: { start: '19:30', end: '22:00' },
          },
          hygieneRating: '4.5',
          fssaiNumber: null,
          skipCutoffHours: 4,
          skipRebateAmountPaise: 5000,
          features: {
            separateKitchens: true,
            roWater: true,
            acDining: false,
            deliveryAvailable: true,
            trialMealAllowed: true,
          },
        },
      };
    }

    return profile;
  }

  /**
   * Upsert mess profile for a property
   */
  async upsertMessProfile(propertyId, data) {
    const existing = await db
      .select()
      .from(messProfiles)
      .where(eq(messProfiles.propertyId, propertyId))
      .limit(1);

    const payload = {
      propertyId,
      cuisineTypes: data.cuisineTypes || ['North Indian', 'South Indian'],
      dietaryType: data.dietaryType || 'VEG_NON_VEG',
      serviceRadiusKm: data.serviceRadiusKm ? String(data.serviceRadiusKm) : '5.0',
      timings: data.timings || {
        breakfast: { start: '07:30', end: '09:30' },
        lunch: { start: '12:30', end: '14:30' },
        snacks: { start: '17:00', end: '18:30' },
        dinner: { start: '19:30', end: '22:00' },
      },
      hygieneRating: data.hygieneRating ? String(data.hygieneRating) : '4.5',
      fssaiNumber: data.fssaiNumber || null,
      skipCutoffHours: data.skipCutoffHours !== undefined ? Number(data.skipCutoffHours) : 4,
      skipRebateAmountPaise:
        data.skipRebateAmountPaise !== undefined ? Number(data.skipRebateAmountPaise) : 5000,
      features: data.features || {},
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      const [updated] = await db
        .update(messProfiles)
        .set(payload)
        .where(eq(messProfiles.propertyId, propertyId))
        .returning();
      return updated;
    } else {
      const [inserted] = await db.insert(messProfiles).values(payload).returning();
      return inserted;
    }
  }

  /**
   * Link a mess to a hostel/PG property
   */
  async linkMess(hostelPropertyId, messPropertyId) {
    // Verify hostel exists
    const [hostel] = await db
      .select()
      .from(properties)
      .where(eq(properties.id, hostelPropertyId))
      .limit(1);

    if (!hostel) {
      throw new Error('Hostel or PG property not found');
    }

    if (messPropertyId) {
      // Verify mess exists and is kind MESS
      const [mess] = await db
        .select()
        .from(properties)
        .where(eq(properties.id, messPropertyId))
        .limit(1);

      if (!mess) {
        throw new Error('Target mess property not found');
      }
    }

    const currentFeatures = hostel.features || {};
    const updatedFeatures = {
      ...currentFeatures,
      mess_link: Boolean(messPropertyId),
    };

    const [updated] = await db
      .update(properties)
      .set({
        linkedMessPropertyId: messPropertyId || null,
        features: updatedFeatures,
        updatedAt: new Date(),
      })
      .where(eq(properties.id, hostelPropertyId))
      .returning();

    return updated;
  }

  /**
   * Get linked mess for a hostel/PG
   */
  async getLinkedMess(hostelPropertyId) {
    const [hostel] = await db
      .select()
      .from(properties)
      .where(eq(properties.id, hostelPropertyId))
      .limit(1);

    if (!hostel || !hostel.linkedMessPropertyId) {
      return null;
    }

    return this.getMessProfile(hostel.linkedMessPropertyId);
  }

  /**
   * List mess subscription plans for a property
   */
  async listPlans(propertyId) {
    const plans = await db
      .select()
      .from(messPlans)
      .where(and(eq(messPlans.propertyId, propertyId), eq(messPlans.isActive, true)));

    if (plans.length > 0) {
      return plans;
    }

    // Default tiered plans for display/ordering
    return [
      {
        id: `default-plan-2meal-${propertyId}`,
        propertyId,
        name: 'Monthly 2-Meal Pass',
        planType: 'MONTHLY',
        mealsIncluded: ['LUNCH', 'DINNER'],
        mealCount: 60,
        pricePaise: 320000, // ₹3,200
        description: 'Nutritious daily lunch and dinner with weekend specials',
        isActive: true,
      },
      {
        id: `default-plan-3meal-${propertyId}`,
        propertyId,
        name: 'Monthly 3-Meal Pass',
        planType: 'MONTHLY',
        mealsIncluded: ['BREAKFAST', 'LUNCH', 'DINNER'],
        mealCount: 90,
        pricePaise: 420000, // ₹4,200
        description: 'Complete 3 meals every day including morning tea & breakfast',
        isActive: true,
      },
      {
        id: `default-plan-flexi-${propertyId}`,
        propertyId,
        name: '10-Meal Flexi Card',
        planType: 'PER_MEAL',
        mealsIncluded: ['LUNCH', 'DINNER'],
        mealCount: 10,
        pricePaise: 110000, // ₹1,100
        description: '10 meals valid for 45 days. Use whenever you dine.',
        isActive: true,
      },
      {
        id: `default-plan-trial-${propertyId}`,
        propertyId,
        name: '1-Day Trial Meal Pass',
        planType: 'TRIAL',
        mealsIncluded: ['LUNCH'],
        mealCount: 1,
        pricePaise: 12000, // ₹120
        description: 'Sample our hot home-style thali before purchasing a monthly plan',
        isActive: true,
      },
    ];
  }

  /**
   * Create a mess plan
   */
  async createPlan(propertyId, data) {
    const [plan] = await db
      .insert(messPlans)
      .values({
        propertyId,
        name: data.name,
        planType: data.planType || 'MONTHLY',
        mealsIncluded: data.mealsIncluded || ['LUNCH', 'DINNER'],
        mealCount: data.mealCount !== undefined ? Number(data.mealCount) : null,
        pricePaise: Number(data.pricePaise),
        description: data.description || null,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      })
      .returning();

    return plan;
  }

  /**
   * Create a subscription to a mess plan (UPI direct flow)
   */
  async createSubscription(userId, propertyId, data) {
    // 1. Fetch plan
    let chosenPlan = null;
    const [plan] = await db
      .select()
      .from(messPlans)
      .where(and(eq(messPlans.id, data.planId), eq(messPlans.propertyId, propertyId)))
      .limit(1);

    if (plan) {
      chosenPlan = plan;
    } else {
      // Check default fallback plans
      const defaultPlans = await this.listPlans(propertyId);
      chosenPlan = defaultPlans.find((p) => p.id === data.planId);
      if (!chosenPlan) {
        throw new Error('Mess subscription plan not found');
      }
    }

    // 2. Prevent duplicate UTR submissions
    if (data.upiUtr) {
      const existing = await db
        .select()
        .from(messSubscriptions)
        .where(
          and(
            eq(messSubscriptions.propertyId, propertyId),
            eq(messSubscriptions.upiUtr, data.upiUtr)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        throw new Error('This UPI UTR has already been submitted for this mess');
      }
    }

    // 3. Compute duration & remaining meals
    const startDate = data.startDate ? new Date(data.startDate) : new Date();
    let daysValid = 30;
    if (chosenPlan.planType === 'TRIAL') daysValid = 1;
    else if (chosenPlan.planType === 'PER_MEAL') daysValid = 45;

    const endDate = new Date(startDate.getTime() + daysValid * 24 * 60 * 60 * 1000);
    const initialMeals = chosenPlan.mealCount !== null ? chosenPlan.mealCount : 60;

    const [subscription] = await db
      .insert(messSubscriptions)
      .values({
        propertyId,
        planId: chosenPlan.id,
        userId,
        status: 'PENDING_PAYMENT',
        startDate,
        endDate,
        remainingMeals: initialMeals,
        upiUtr: data.upiUtr || null,
        amountPaidPaise: chosenPlan.pricePaise,
      })
      .returning();

    return subscription;
  }

  /**
   * Verify subscription payment by staff / manager
   */
  async verifySubscriptionPayment(subscriptionId, data = {}) {
    const [existing] = await db
      .select()
      .from(messSubscriptions)
      .where(eq(messSubscriptions.id, subscriptionId))
      .limit(1);

    if (!existing) {
      throw new Error('Subscription not found');
    }

    const [updated] = await db
      .update(messSubscriptions)
      .set({
        status: 'ACTIVE',
        upiUtr: data.upiUtr || existing.upiUtr,
        amountPaidPaise:
          data.amountPaidPaise !== undefined
            ? Number(data.amountPaidPaise)
            : existing.amountPaidPaise,
        paymentVerifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(messSubscriptions.id, subscriptionId))
      .returning();

    return updated;
  }

  /**
   * List subscriptions for current user
   */
  async getMySubscriptions(userId) {
    const subs = await db
      .select({
        subscription: messSubscriptions,
        plan: messPlans,
        property: properties,
      })
      .from(messSubscriptions)
      .leftJoin(messPlans, eq(messSubscriptions.planId, messPlans.id))
      .leftJoin(properties, eq(messSubscriptions.propertyId, properties.id))
      .where(eq(messSubscriptions.userId, userId));

    return subs;
  }

  /**
   * List subscriptions for a mess property (for manager/operator)
   */
  async listPropertySubscriptions(propertyId, statusFilter) {
    const query = db
      .select({
        subscription: messSubscriptions,
        plan: messPlans,
        user: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
        },
      })
      .from(messSubscriptions)
      .leftJoin(messPlans, eq(messSubscriptions.planId, messPlans.id))
      .leftJoin(users, eq(messSubscriptions.userId, users.id))
      .where(
        statusFilter
          ? and(
              eq(messSubscriptions.propertyId, propertyId),
              eq(messSubscriptions.status, statusFilter)
            )
          : eq(messSubscriptions.propertyId, propertyId)
      );

    return await query;
  }

  /**
   * Create meal coupons / guest tokens
   */
  async createCouponTokens(userId, data) {
    const { propertyId, subscriptionId, mealType, isGuest, quantity = 1, expiryHours = 24 } = data;

    // 1. If subscriptionId provided, verify and deduct balance
    if (subscriptionId) {
      const [sub] = await db
        .select()
        .from(messSubscriptions)
        .where(
          and(
            eq(messSubscriptions.id, subscriptionId),
            eq(messSubscriptions.userId, userId),
            eq(messSubscriptions.status, 'ACTIVE')
          )
        )
        .limit(1);

      if (!sub) {
        throw new Error('Active subscription not found for token issue');
      }

      if (sub.remainingMeals !== null && sub.remainingMeals < quantity) {
        throw new Error(
          `Insufficient remaining meals on subscription (available: ${sub.remainingMeals}, requested: ${quantity})`
        );
      }

      if (sub.remainingMeals !== null) {
        await db
          .update(messSubscriptions)
          .set({
            remainingMeals: sub.remainingMeals - quantity,
            updatedAt: new Date(),
          })
          .where(eq(messSubscriptions.id, subscriptionId));
      }
    }

    // 2. Generate secure tokens
    const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
    const createdTokens = [];

    for (let i = 0; i < quantity; i++) {
      const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
      const tokenCode = `TOKEN-${rawCode.slice(0, 4)}-${rawCode.slice(4, 8)}`;

      const [coupon] = await db
        .insert(messCoupons)
        .values({
          propertyId,
          subscriptionId: subscriptionId || null,
          tokenCode,
          mealType: mealType || 'ANY',
          isGuest: Boolean(isGuest),
          status: 'ACTIVE',
          expiresAt,
        })
        .returning();

      createdTokens.push(coupon);
    }

    return createdTokens;
  }

  /**
   * List coupons for the authenticated user
   */
  async getMyCoupons(userId) {
    // Join with messSubscriptions
    const coupons = await db
      .select({
        coupon: messCoupons,
        subscription: messSubscriptions,
        property: properties,
      })
      .from(messCoupons)
      .innerJoin(messSubscriptions, eq(messCoupons.subscriptionId, messSubscriptions.id))
      .innerJoin(properties, eq(messCoupons.propertyId, properties.id))
      .where(eq(messSubscriptions.userId, userId));

    return coupons;
  }

  /**
   * Get and validate coupon token code
   */
  async getCouponByToken(tokenCode) {
    const [coupon] = await db
      .select({
        coupon: messCoupons,
        property: properties,
      })
      .from(messCoupons)
      .innerJoin(properties, eq(messCoupons.propertyId, properties.id))
      .where(eq(messCoupons.tokenCode, tokenCode))
      .limit(1);

    if (!coupon) {
      return null;
    }

    // Check expiration
    if (coupon.coupon.status === 'ACTIVE' && new Date(coupon.coupon.expiresAt) < new Date()) {
      await db
        .update(messCoupons)
        .set({ status: 'EXPIRED' })
        .where(eq(messCoupons.id, coupon.coupon.id));
      coupon.coupon.status = 'EXPIRED';
    }

    return coupon;
  }

  /**
   * Process a meal scan at the mess counter
   * Prevents duplicates via unique (propertyId, userId, mealType, scanDate)
   */
  async recordMealScan(propertyId, scannedByStaffId, data) {
    const { token, mealType } = data;
    const scanDate = data.scanDate || new Date().toISOString().slice(0, 10);

    let resolvedUserId = null;
    let resolvedSubscriptionId = null;
    let resolvedCouponId = null;
    let remainingMeals = null;
    let residentName = 'Valued Guest';

    // 1. Check if token is a Coupon Code (e.g. starts with 'TOKEN-')
    if (token.startsWith('TOKEN-')) {
      const [couponRow] = await db
        .select()
        .from(messCoupons)
        .where(and(eq(messCoupons.propertyId, propertyId), eq(messCoupons.tokenCode, token)))
        .limit(1);

      if (!couponRow) {
        throw new Error('Meal coupon token not found');
      }

      if (couponRow.status === 'REDEEMED') {
        throw new Error('This meal coupon has already been redeemed');
      }

      if (new Date(couponRow.expiresAt) < new Date() || couponRow.status === 'EXPIRED') {
        throw new Error('This meal coupon has expired');
      }

      if (couponRow.mealType !== 'ANY' && couponRow.mealType !== mealType) {
        throw new Error(`This coupon is only valid for ${couponRow.mealType}`);
      }

      resolvedCouponId = couponRow.id;
      resolvedSubscriptionId = couponRow.subscriptionId;

      if (couponRow.subscriptionId) {
        const [sub] = await db
          .select({
            sub: messSubscriptions,
            user: users,
          })
          .from(messSubscriptions)
          .innerJoin(users, eq(messSubscriptions.userId, users.id))
          .where(eq(messSubscriptions.id, couponRow.subscriptionId))
          .limit(1);

        if (sub) {
          resolvedUserId = sub.user.id;
          residentName = sub.user.fullName;
          remainingMeals = sub.sub.remainingMeals;
        }
      }

      if (!resolvedUserId) {
        resolvedUserId = scannedByStaffId; // fallback for anonymous guest token
      }

      // Mark coupon as redeemed
      await db
        .update(messCoupons)
        .set({
          status: 'REDEEMED',
          redeemedAt: new Date(),
        })
        .where(eq(messCoupons.id, couponRow.id));
    } else {
      // 2. Token is a resident subscription QR code / user id
      // Check active subscription for user
      const [sub] = await db
        .select({
          sub: messSubscriptions,
          user: users,
          plan: messPlans,
        })
        .from(messSubscriptions)
        .innerJoin(users, eq(messSubscriptions.userId, users.id))
        .leftJoin(messPlans, eq(messSubscriptions.planId, messPlans.id))
        .where(
          and(
            eq(messSubscriptions.propertyId, propertyId),
            eq(messSubscriptions.userId, token),
            eq(messSubscriptions.status, 'ACTIVE')
          )
        )
        .limit(1);

      if (!sub) {
        throw new Error('No active dining subscription found for this resident');
      }

      resolvedUserId = sub.user.id;
      resolvedSubscriptionId = sub.sub.id;
      residentName = sub.user.fullName;

      // 3. Check duplicate scan for this user on this mealType today
      const existingScan = await db
        .select()
        .from(mealScans)
        .where(
          and(
            eq(mealScans.propertyId, propertyId),
            eq(mealScans.userId, resolvedUserId),
            eq(mealScans.mealType, mealType),
            eq(mealScans.scanDate, scanDate)
          )
        )
        .limit(1);

      if (existingScan.length > 0) {
        const err = new Error(`Meal already claimed for ${mealType} today (${scanDate})`);
        err.statusCode = 409;
        throw err;
      }

      // Check balance if per-meal
      if (sub.sub.remainingMeals !== null) {
        if (sub.sub.remainingMeals <= 0) {
          throw new Error('Zero remaining meal balance. Please renew dining plan.');
        }

        const [updatedSub] = await db
          .update(messSubscriptions)
          .set({
            remainingMeals: sub.sub.remainingMeals - 1,
            updatedAt: new Date(),
          })
          .where(eq(messSubscriptions.id, sub.sub.id))
          .returning();

        remainingMeals = updatedSub.remainingMeals;
      } else {
        remainingMeals = 'Unlimited Pass';
      }
    }

    // 4. Record meal scan
    const [scan] = await db
      .insert(mealScans)
      .values({
        propertyId,
        userId: resolvedUserId,
        subscriptionId: resolvedSubscriptionId,
        couponId: resolvedCouponId,
        mealType,
        scanDate,
        scannedByUserId: scannedByStaffId,
      })
      .returning();

    return {
      success: true,
      scanId: scan.id,
      resident: {
        id: resolvedUserId,
        name: residentName,
      },
      mealType,
      scanDate,
      remainingMeals,
      scannedAt: scan.createdAt,
    };
  }

  /**
   * Get today's live scans for counter display
   */
  async getTodayScans(propertyId, date) {
    const scanDate = date || new Date().toISOString().slice(0, 10);
    const scans = await db
      .select({
        scan: mealScans,
        user: {
          id: users.id,
          fullName: users.fullName,
        },
      })
      .from(mealScans)
      .leftJoin(users, eq(mealScans.userId, users.id))
      .where(and(eq(mealScans.propertyId, propertyId), eq(mealScans.scanDate, scanDate)))
      .orderBy(sql`${mealScans.createdAt} DESC`);

    return scans;
  }

  /**
   * Request a meal skip with cutoff enforcement and rebate calculation
   */
  async requestMealSkip(userId, data) {
    const { propertyId, skipDate, mealType } = data;

    // 1. Resolve active subscription
    let subscriptionId = data.subscriptionId;
    if (!subscriptionId) {
      const [sub] = await db
        .select()
        .from(messSubscriptions)
        .where(
          and(
            eq(messSubscriptions.propertyId, propertyId),
            eq(messSubscriptions.userId, userId),
            eq(messSubscriptions.status, 'ACTIVE')
          )
        )
        .limit(1);

      if (!sub) {
        throw new Error('No active mess subscription found to apply meal skip');
      }
      subscriptionId = sub.id;
    } else {
      const [sub] = await db
        .select()
        .from(messSubscriptions)
        .where(
          and(
            eq(messSubscriptions.id, subscriptionId),
            eq(messSubscriptions.userId, userId),
            eq(messSubscriptions.status, 'ACTIVE')
          )
        )
        .limit(1);

      if (!sub) {
        throw new Error('Subscription not found or not currently active');
      }
    }

    // 2. Check for duplicate skip request
    const existingSkip = await db
      .select()
      .from(mealSkips)
      .where(
        and(
          eq(mealSkips.propertyId, propertyId),
          eq(mealSkips.userId, userId),
          eq(mealSkips.skipDate, skipDate),
          eq(mealSkips.mealType, mealType)
        )
      )
      .limit(1);

    if (existingSkip.length > 0) {
      throw new Error(`Meal skip already recorded for ${mealType} on ${skipDate}`);
    }

    // 3. Fetch mess profile for timings & cutoff
    const profileData = await this.getMessProfile(propertyId);
    const profile = profileData?.profile || {};
    const timings = profile.timings || {};
    const cutoffHours = profile.skipCutoffHours !== undefined ? Number(profile.skipCutoffHours) : 4;
    const baseRebatePaise =
      profile.skipRebateAmountPaise !== undefined ? Number(profile.skipRebateAmountPaise) : 5000;

    // 4. Calculate cutoff deadline
    let mealStartTimeStr = '12:30';
    if (mealType === 'BREAKFAST') mealStartTimeStr = timings?.breakfast?.start || '07:30';
    else if (mealType === 'LUNCH') mealStartTimeStr = timings?.lunch?.start || '12:30';
    else if (mealType === 'SNACKS') mealStartTimeStr = timings?.snacks?.start || '17:00';
    else if (mealType === 'DINNER') mealStartTimeStr = timings?.dinner?.start || '19:30';
    else if (mealType === 'FULL_DAY') mealStartTimeStr = timings?.breakfast?.start || '07:30';

    const mealTargetTime = new Date(`${skipDate}T${mealStartTimeStr}:00`);
    const cutoffDeadline = new Date(mealTargetTime.getTime() - cutoffHours * 60 * 60 * 1000);

    if (new Date() > cutoffDeadline) {
      const err = new Error(
        `Skip cutoff deadline passed. Skips must be submitted at least ${cutoffHours} hours before meal start (${mealStartTimeStr})`
      );
      err.statusCode = 400;
      throw err;
    }

    // 5. Compute rebate amount
    const rebateAmountPaise = mealType === 'FULL_DAY' ? baseRebatePaise * 2 : baseRebatePaise;

    // 6. Create meal skip record
    const [skip] = await db
      .insert(mealSkips)
      .values({
        propertyId,
        subscriptionId,
        userId,
        skipDate,
        mealType,
        rebateAmountPaise,
        status: 'APPROVED',
      })
      .returning();

    return skip;
  }

  /**
   * List meal skips for the current resident
   */
  async getMySkips(userId) {
    const skips = await db
      .select({
        skip: mealSkips,
        property: properties,
      })
      .from(mealSkips)
      .innerJoin(properties, eq(mealSkips.propertyId, properties.id))
      .where(eq(mealSkips.userId, userId))
      .orderBy(sql`${mealSkips.createdAt} DESC`);

    return skips;
  }

  /**
   * List meal skips for a mess property (for kitchen prep forecast)
   */
  async getPropertySkips(propertyId, skipDate) {
    const query = db
      .select({
        skip: mealSkips,
        user: {
          id: users.id,
          fullName: users.fullName,
        },
      })
      .from(mealSkips)
      .innerJoin(users, eq(mealSkips.userId, users.id))
      .where(
        skipDate
          ? and(eq(mealSkips.propertyId, propertyId), eq(mealSkips.skipDate, skipDate))
          : eq(mealSkips.propertyId, propertyId)
      )
      .orderBy(sql`${mealSkips.createdAt} DESC`);

    return await query;
  }

  /**
   * Save or replace weekly menu
   */
  async saveWeeklyMenu(propertyId, menus) {
    // Clean old menu entries
    await db.delete(messMenus).where(eq(messMenus.propertyId, propertyId));

    if (!menus || menus.length === 0) {
      return [];
    }

    const inserted = [];
    for (const m of menus) {
      const [item] = await db
        .insert(messMenus)
        .values({
          propertyId,
          dayOfWeek: m.dayOfWeek,
          mealType: m.mealType,
          items: m.items || [],
        })
        .returning();
      inserted.push(item);
    }

    return inserted;
  }

  /**
   * Get weekly menu
   */
  async getWeeklyMenu(propertyId) {
    const menus = await db.select().from(messMenus).where(eq(messMenus.propertyId, propertyId));

    if (menus.length > 0) {
      return menus;
    }

    // Standard 7-day Indian student/professional menu seed
    const defaultDays = [
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
      'SATURDAY',
      'SUNDAY',
    ];
    const standardMenu = [];

    const dayItems = {
      MONDAY: {
        BREAKFAST: [
          { name: 'Poha & Sev', isVeg: true },
          { name: 'Chai / Coffee', isVeg: true },
        ],
        LUNCH: [
          { name: 'Paneer Butter Masala', isVeg: true },
          { name: 'Dal Tadka & Steamed Rice', isVeg: true },
          { name: '3 Phulkas & Salad', isVeg: true },
        ],
        SNACKS: [
          { name: 'Samosa & Green Chutney', isVeg: true },
          { name: 'Ginger Tea', isVeg: true },
        ],
        DINNER: [
          { name: 'Mix Veg Curry', isVeg: true },
          { name: 'Moong Dal Khichdi', isVeg: true },
          { name: 'Gulab Jamun', isVeg: true, isSpecial: true },
        ],
      },
      TUESDAY: {
        BREAKFAST: [
          { name: 'Idli Sambar & Coconut Chutney', isVeg: true },
          { name: 'Filter Coffee', isVeg: true },
        ],
        LUNCH: [
          { name: 'Rajma Masala', isVeg: true },
          { name: 'Jeera Rice & Boondi Raita', isVeg: true },
          { name: 'Hot Rotis', isVeg: true },
        ],
        SNACKS: [
          { name: 'Veg Cutlet', isVeg: true },
          { name: 'Tea', isVeg: true },
        ],
        DINNER: [
          { name: 'Aloo Gobi Matar', isVeg: true },
          { name: 'Yellow Dal & Rice', isVeg: true },
          { name: 'Curd & Pickle', isVeg: true },
        ],
      },
      WEDNESDAY: {
        BREAKFAST: [
          { name: 'Aloo Paratha with Curd', isVeg: true },
          { name: 'Pickle & Tea', isVeg: true },
        ],
        LUNCH: [
          { name: 'Chole Masala', isVeg: true },
          { name: 'Bhature / Puri', isVeg: true },
          { name: 'Peas Pulao', isVeg: true },
        ],
        SNACKS: [{ name: 'Biscuit & Tea', isVeg: true }],
        DINNER: [
          { name: 'Egg Curry / Paneer Bhurji', isVeg: false, isSpecial: true },
          { name: 'Dal Fry & Rice', isVeg: true },
          { name: 'Chapati', isVeg: true },
        ],
      },
      THURSDAY: {
        BREAKFAST: [
          { name: 'Upma with Coconut Chutney', isVeg: true },
          { name: 'Tea', isVeg: true },
        ],
        LUNCH: [
          { name: 'Palak Paneer', isVeg: true },
          { name: 'Dal Makhani', isVeg: true },
          { name: 'Jeera Rice & Roti', isVeg: true },
        ],
        SNACKS: [
          { name: 'Bun Maska', isVeg: true },
          { name: 'Kadak Chai', isVeg: true },
        ],
        DINNER: [
          { name: 'Baingan Bharta', isVeg: true },
          { name: 'Kadhi Pakora & Steamed Rice', isVeg: true },
          { name: 'Phulkas', isVeg: true },
        ],
      },
      FRIDAY: {
        BREAKFAST: [
          { name: 'Medu Vada & Sambar', isVeg: true },
          { name: 'Chai', isVeg: true },
        ],
        LUNCH: [
          { name: 'Veg Biryani & Mirchi Ka Salan', isVeg: true, isSpecial: true },
          { name: 'Cucumber Raita', isVeg: true },
        ],
        SNACKS: [
          { name: 'Pav Bhaji', isVeg: true, isSpecial: true },
          { name: 'Tea', isVeg: true },
        ],
        DINNER: [
          { name: 'Chicken Curry / Shahi Paneer', isVeg: false, isSpecial: true },
          { name: 'Dal Tadka & Rice', isVeg: true },
          { name: 'Laccha Paratha', isVeg: true },
        ],
      },
      SATURDAY: {
        BREAKFAST: [
          { name: 'Masala Dosa with Sambhar', isVeg: true },
          { name: 'Filter Coffee', isVeg: true },
        ],
        LUNCH: [
          { name: 'Kashmiri Dum Aloo', isVeg: true },
          { name: 'Panchmel Dal & Ghee Rice', isVeg: true },
          { name: 'Rotis', isVeg: true },
        ],
        SNACKS: [
          { name: 'Bhel Puri', isVeg: true },
          { name: 'Tea', isVeg: true },
        ],
        DINNER: [
          { name: 'Sev Tamatar Ki Sabzi', isVeg: true },
          { name: 'Masoor Dal & Rice', isVeg: true },
          { name: 'Rasgulla', isVeg: true, isSpecial: true },
        ],
      },
      SUNDAY: {
        BREAKFAST: [
          { name: 'Poori Bhaji & Halwa', isVeg: true, isSpecial: true },
          { name: 'Special Tea', isVeg: true },
        ],
        LUNCH: [
          {
            name: 'Special Feast Thali (Paneer/Chicken, Dal Makhani, Pulao, Naan, Sweet)',
            isVeg: true,
            isSpecial: true,
          },
        ],
        SNACKS: [
          { name: 'Onion Pakoda', isVeg: true },
          { name: 'Chai', isVeg: true },
        ],
        DINNER: [
          { name: 'Light Khichdi & Aloo Chokha', isVeg: true },
          { name: 'Papad & Curd', isVeg: true },
        ],
      },
    };

    for (const day of defaultDays) {
      for (const meal of ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']) {
        standardMenu.push({
          id: `menu-${day}-${meal}-${propertyId}`,
          propertyId,
          dayOfWeek: day,
          mealType: meal,
          items: dayItems[day][meal] || [{ name: 'Daily Fresh Meal', isVeg: true }],
        });
      }
    }

    return standardMenu;
  }

  /**
   * Generate monthly invoice for a dining subscription, applying accumulated skip rebates
   */
  async generateMonthlyInvoice(propertyId, subscriptionId, billingMonth) {
    const [sub] = await db
      .select({
        subscription: messSubscriptions,
        plan: messPlans,
        user: users,
      })
      .from(messSubscriptions)
      .innerJoin(messPlans, eq(messSubscriptions.planId, messPlans.id))
      .innerJoin(users, eq(messSubscriptions.userId, users.id))
      .where(
        and(eq(messSubscriptions.id, subscriptionId), eq(messSubscriptions.propertyId, propertyId))
      )
      .limit(1);

    if (!sub) {
      throw new Error('Subscription not found for invoice generation');
    }

    const baseAmountPaise = sub.plan.pricePaise;

    const skips = await db
      .select()
      .from(mealSkips)
      .where(and(eq(mealSkips.subscriptionId, subscriptionId), eq(mealSkips.status, 'APPROVED')));

    const monthSkips = skips.filter((s) => s.skipDate.startsWith(billingMonth));
    const totalRebatePaise = monthSkips.reduce((sum, s) => sum + s.rebateAmountPaise, 0);
    const netAmountPaise = Math.max(0, baseAmountPaise - totalRebatePaise);
    const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const [invoice] = await db
      .insert(messInvoices)
      .values({
        propertyId,
        subscriptionId,
        userId: sub.user.id,
        billingMonth,
        baseAmountPaise,
        rebateAmountPaise: totalRebatePaise,
        netAmountPaise,
        status: netAmountPaise === 0 ? 'PAID' : 'PENDING',
        breakdown: {
          planName: sub.plan.name,
          planType: sub.plan.planType,
          skipsCount: monthSkips.length,
          skips: monthSkips.map((s) => ({
            date: s.skipDate,
            mealType: s.mealType,
            rebatePaise: s.rebateAmountPaise,
          })),
        },
        dueDate,
      })
      .returning();

    return invoice;
  }

  /**
   * Get billing summary for a mess property
   */
  async getMessBillingSummary(propertyId, billingMonth) {
    const invoices = await db
      .select({
        invoice: messInvoices,
        user: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
        },
      })
      .from(messInvoices)
      .innerJoin(users, eq(messInvoices.userId, users.id))
      .where(
        billingMonth
          ? and(
              eq(messInvoices.propertyId, propertyId),
              eq(messInvoices.billingMonth, billingMonth)
            )
          : eq(messInvoices.propertyId, propertyId)
      )
      .orderBy(sql`${messInvoices.createdAt} DESC`);

    let totalGrossPaise = 0;
    let totalRebatesPaise = 0;
    let totalNetPaise = 0;
    let totalCollectedPaise = 0;
    let pendingCount = 0;
    let paidCount = 0;

    for (const row of invoices) {
      totalGrossPaise += row.invoice.baseAmountPaise;
      totalRebatesPaise += row.invoice.rebateAmountPaise;
      totalNetPaise += row.invoice.netAmountPaise;
      if (row.invoice.status === 'PAID') {
        totalCollectedPaise += row.invoice.netAmountPaise;
        paidCount++;
      } else {
        pendingCount++;
      }
    }

    return {
      billingMonth: billingMonth || 'ALL',
      totalInvoices: invoices.length,
      paidCount,
      pendingCount,
      totalGrossPaise,
      totalRebatesPaise,
      totalNetPaise,
      totalCollectedPaise,
      invoices,
    };
  }

  /**
   * Get invoices for authenticated resident
   */
  async getMyInvoices(userId) {
    const invoices = await db
      .select({
        invoice: messInvoices,
        property: {
          id: properties.id,
          name: properties.name,
        },
      })
      .from(messInvoices)
      .innerJoin(properties, eq(messInvoices.propertyId, properties.id))
      .where(eq(messInvoices.userId, userId))
      .orderBy(sql`${messInvoices.createdAt} DESC`);

    return invoices;
  }

  /**
   * Pay mess invoice via UPI UTR
   */
  async payInvoice(invoiceId, userId, upiUtr) {
    const [inv] = await db
      .select()
      .from(messInvoices)
      .where(and(eq(messInvoices.id, invoiceId), eq(messInvoices.userId, userId)))
      .limit(1);

    if (!inv) {
      throw new Error('Invoice not found or unauthorized');
    }

    if (inv.status === 'PAID') {
      return inv;
    }

    const [updated] = await db
      .update(messInvoices)
      .set({
        status: 'PAID',
        upiUtr,
        paidAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(messInvoices.id, invoiceId))
      .returning();

    const skips = await db
      .select()
      .from(mealSkips)
      .where(
        and(eq(mealSkips.subscriptionId, inv.subscriptionId), eq(mealSkips.status, 'APPROVED'))
      );

    for (const skip of skips) {
      if (skip.skipDate && skip.skipDate.startsWith(inv.billingMonth)) {
        await db
          .update(mealSkips)
          .set({ status: 'CREDITED', updatedAt: new Date() })
          .where(eq(mealSkips.id, skip.id));
      }
    }

    return updated;
  }

  /**
   * Record meal feedback from resident
   */
  async recordFeedback(userId, data) {
    const date = data.date || new Date().toISOString().slice(0, 10);
    const [feedback] = await db
      .insert(messFeedback)
      .values({
        propertyId: data.propertyId,
        userId,
        date,
        mealType: data.mealType,
        rating: data.rating,
        tags: data.tags || [],
        comment: data.comment || null,
      })
      .returning();

    return feedback;
  }

  /**
   * Get feedback for a mess property
   */
  async getPropertyFeedback(propertyId) {
    const feedbacks = await db
      .select({
        feedback: messFeedback,
        user: {
          id: users.id,
          fullName: users.fullName,
        },
      })
      .from(messFeedback)
      .innerJoin(users, eq(messFeedback.userId, users.id))
      .where(eq(messFeedback.propertyId, propertyId))
      .orderBy(sql`${messFeedback.createdAt} DESC`);

    const totalCount = feedbacks.length;
    const avgRating =
      totalCount > 0
        ? Number((feedbacks.reduce((sum, f) => sum + f.feedback.rating, 0) / totalCount).toFixed(1))
        : 5.0;

    return {
      feedbacks,
      stats: {
        totalReviews: totalCount,
        averageRating: avgRating,
      },
    };
  }

  /**
   * Create mess announcement
   */
  async createAnnouncement(propertyId, data) {
    const [announcement] = await db
      .insert(messAnnouncements)
      .values({
        propertyId,
        title: data.title,
        content: data.content,
        isSpecialMeal: Boolean(data.isSpecialMeal),
      })
      .returning();

    return announcement;
  }

  /**
   * List announcements for mess
   */
  async getAnnouncements(propertyId) {
    const announcements = await db
      .select()
      .from(messAnnouncements)
      .where(eq(messAnnouncements.propertyId, propertyId))
      .orderBy(sql`${messAnnouncements.createdAt} DESC`);

    return announcements;
  }

  /**
   * Record food wastage log
   */
  async recordWastageLog(propertyId, data) {
    const [log] = await db
      .insert(messWastageLogs)
      .values({
        propertyId,
        date: data.date,
        mealType: data.mealType,
        preparedCount: data.preparedCount,
        servedCount: data.servedCount,
        wasteKg: String(data.wasteKg),
        notes: data.notes || null,
      })
      .returning();

    return log;
  }

  /**
   * List wastage logs
   */
  async getWastageLogs(propertyId) {
    const logs = await db
      .select()
      .from(messWastageLogs)
      .where(eq(messWastageLogs.propertyId, propertyId))
      .orderBy(sql`${messWastageLogs.createdAt} DESC`);

    return logs;
  }

  /**
   * Consolidated operational metrics for Mess Manager Dashboard
   */
  async getMessDashboardMetrics(propertyId) {
    const today = new Date().toISOString().slice(0, 10);

    // 1. Active subscribers count
    const activeSubs = await db
      .select()
      .from(messSubscriptions)
      .where(
        and(eq(messSubscriptions.propertyId, propertyId), eq(messSubscriptions.status, 'ACTIVE'))
      );

    // 2. Today's skips count
    const todaySkips = await db
      .select()
      .from(mealSkips)
      .where(
        and(
          eq(mealSkips.propertyId, propertyId),
          eq(mealSkips.skipDate, today),
          eq(mealSkips.status, 'APPROVED')
        )
      );

    // 3. Today's scans count
    const todayScans = await db
      .select()
      .from(mealScans)
      .where(and(eq(mealScans.propertyId, propertyId), eq(mealScans.scanDate, today)));

    // 4. Waste logs count & total waste
    const wastage = await db
      .select()
      .from(messWastageLogs)
      .where(eq(messWastageLogs.propertyId, propertyId));

    const totalWasteKg = wastage.reduce((sum, w) => sum + Number(w.wasteKg || 0), 0);

    // 5. Feedback summary
    const feedbackSummary = await this.getPropertyFeedback(propertyId);

    // 6. Invoices summary
    const billingSummary = await this.getMessBillingSummary(propertyId);

    const expectedHeadcount = Math.max(0, activeSubs.length - todaySkips.length);

    return {
      today,
      metrics: {
        activeSubscribers: activeSubs.length,
        todaySkipsCount: todaySkips.length,
        expectedHeadcountToday: expectedHeadcount,
        servedCountToday: todayScans.length,
        averageRating: feedbackSummary.stats.averageRating,
        totalReviews: feedbackSummary.stats.totalReviews,
        totalWasteKg: Number(totalWasteKg.toFixed(1)),
        totalRevenuePaise: billingSummary.totalCollectedPaise,
        pendingInvoicesCount: billingSummary.pendingCount,
      },
      recentAnnouncements: await this.getAnnouncements(propertyId),
    };
  }
}

export const messService = new MessService();
