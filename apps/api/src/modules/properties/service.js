import { eq, and } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { properties } from '../../db/schema/properties.js';
import { propertyMembers, orgMembers } from '../../db/schema/memberships.js';
import { PropertyRole } from '@dormio/shared';
import { logger } from '../../infra/logger.js';

export class PropertyService {
  /**
   * Create a property and assign creator as PROPERTY_MANAGER
   */
  async createProperty(userId, data) {
    const [property] = await db
      .insert(properties)
      .values({
        organizationId: data.organizationId,
        name: data.name,
        kind: data.kind,
        address: data.address,
        location: data.location
          ? `POINT(${data.location.longitude} ${data.location.latitude})`
          : null,
        features: data.features || {
          mess_link: false,
          cctv: false,
          visitors: true,
          outpass: true,
          reviews: true,
        },
        upiId: data.upiId || null,
        upiQrUrl: data.upiQrUrl || null,
        isInstitutionOnly: Boolean(data.isInstitutionOnly),
        availabilityConfirmedAt: new Date(),
      })
      .returning();

    // Grant PROPERTY_MANAGER role to the creator
    await db
      .insert(propertyMembers)
      .values({
        userId,
        propertyId: property.id,
        role: PropertyRole.MANAGER,
      })
      .onConflictDoNothing();

    return property;
  }

  /**
   * Update property details
   */
  async updateProperty(propertyId, data) {
    const updatePayload = {
      updatedAt: new Date(),
    };

    if (data.name !== undefined) updatePayload.name = data.name;
    if (data.kind !== undefined) updatePayload.kind = data.kind;
    if (data.address !== undefined) updatePayload.address = data.address;
    if (data.features !== undefined) updatePayload.features = data.features;
    if (data.upiId !== undefined) updatePayload.upiId = data.upiId;
    if (data.upiQrUrl !== undefined) updatePayload.upiQrUrl = data.upiQrUrl;
    if (data.isInstitutionOnly !== undefined)
      updatePayload.isInstitutionOnly = data.isInstitutionOnly;
    if (data.linkedMessPropertyId !== undefined)
      updatePayload.linkedMessPropertyId = data.linkedMessPropertyId;

    const [updated] = await db
      .update(properties)
      .set(updatePayload)
      .where(eq(properties.id, propertyId))
      .returning();

    return updated;
  }

  /**
   * Update property feature flags
   */
  async updateFeatures(propertyId, features) {
    const [updated] = await db
      .update(properties)
      .set({
        features,
        updatedAt: new Date(),
      })
      .where(eq(properties.id, propertyId))
      .returning();

    return updated;
  }

  /**
   * Confirm freshness of inventory (weekly nudge)
   */
  async confirmFreshness(propertyId) {
    const now = new Date();
    const [updated] = await db
      .update(properties)
      .set({
        availabilityConfirmedAt: now,
        updatedAt: now,
      })
      .where(eq(properties.id, propertyId))
      .returning();

    return updated;
  }

  /**
   * Get property details with features and stats
   */
  async getProperty(propertyId) {
    const [prop] = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);

    return prop;
  }

  /**
   * List properties for a user (via property_members or org_members)
   */
  async listUserProperties(userId) {
    const directProps = await db
      .select({
        property: properties,
        role: propertyMembers.role,
      })
      .from(propertyMembers)
      .innerJoin(properties, eq(propertyMembers.propertyId, properties.id))
      .where(eq(propertyMembers.userId, userId));

    return directProps.map((r) => ({
      ...r.property,
      role: r.role,
    }));
  }
}

export const propertyService = new PropertyService();
