import { eq, and, sql } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { properties } from '../../db/schema/properties.js';
import { messProfiles } from '../../db/schema/mess.js';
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
}

export const messService = new MessService();
