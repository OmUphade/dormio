import { eq, and, sql } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { rooms, beds, blocks, floors } from '../../db/schema/units.js';
import { BedStatus } from '@dormio/shared';

export class InventoryService {
  /**
   * Create a room and initialize its bed inventory
   */
  async createRoom(propertyId, data) {
    const totalBeds = data.totalBeds || 1;
    const availableBeds = data.availableBeds !== undefined ? data.availableBeds : totalBeds;

    const [room] = await db
      .insert(rooms)
      .values({
        propertyId,
        floorId: data.floorId || null,
        roomNumber: data.roomNumber,
        sharingType: data.sharingType || 'DOUBLE',
        gender: data.gender || 'COED',
        rentMonthlyPaise: data.rentMonthlyPaise,
        depositPaise: data.depositPaise || 0,
        hasAttachedWashroom: Boolean(data.hasAttachedWashroom),
        hasAc: Boolean(data.hasAc),
        hasBalcony: Boolean(data.hasBalcony),
        totalBeds,
        availableBeds,
      })
      .returning();

    // Auto-create bed records
    const bedInserts = [];
    for (let i = 1; i <= totalBeds; i++) {
      const isAvailable = i <= availableBeds;
      bedInserts.push({
        propertyId,
        roomId: room.id,
        bedNumber: `Bed ${i}`,
        status: isAvailable ? BedStatus.AVAILABLE : BedStatus.OCCUPIED,
      });
    }

    if (bedInserts.length > 0) {
      await db.insert(beds).values(bedInserts);
    }

    return room;
  }

  /**
   * Update room metadata
   */
  async updateRoom(propertyId, roomId, data) {
    const [updated] = await db
      .update(rooms)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(rooms.id, roomId), eq(rooms.propertyId, propertyId)))
      .returning();

    return updated;
  }

  /**
   * List all rooms and their beds for a property
   */
  async listRooms(propertyId) {
    const roomList = await db
      .select()
      .from(rooms)
      .where(eq(rooms.propertyId, propertyId))
      .orderBy(rooms.roomNumber);

    const bedList = await db.select().from(beds).where(eq(beds.propertyId, propertyId));

    const bedsByRoom = new Map();
    for (const b of bedList) {
      if (!bedsByRoom.has(b.roomId)) bedsByRoom.set(b.roomId, []);
      bedsByRoom.get(b.roomId).push(b);
    }

    return roomList.map((r) => ({
      ...r,
      beds: bedsByRoom.get(r.id) || [],
    }));
  }

  /**
   * Update a specific bed's status and next vacant date
   */
  async updateBed(propertyId, bedId, data) {
    const [updatedBed] = await db
      .update(beds)
      .set({
        status: data.status,
        nextVacantAt: data.nextVacantAt ? new Date(data.nextVacantAt) : null,
        currentResidentId: data.currentResidentId || null,
        updatedAt: new Date(),
      })
      .where(and(eq(beds.id, bedId), eq(beds.propertyId, propertyId)))
      .returning();

    if (!updatedBed) return null;

    // Recalculate available beds for the parent room
    const roomBeds = await db.select().from(beds).where(eq(beds.roomId, updatedBed.roomId));

    const availableCount = roomBeds.filter((b) => b.status === BedStatus.AVAILABLE).length;

    await db
      .update(rooms)
      .set({
        availableBeds: availableCount,
        updatedAt: new Date(),
      })
      .where(eq(rooms.id, updatedBed.roomId));

    return updatedBed;
  }

  /**
   * Get occupancy KPI summary
   */
  async getOccupancySummary(propertyId) {
    const bedList = await db
      .select({ status: beds.status })
      .from(beds)
      .where(eq(beds.propertyId, propertyId));

    const total = bedList.length;
    const occupied = bedList.filter((b) => b.status === BedStatus.OCCUPIED).length;
    const available = bedList.filter((b) => b.status === BedStatus.AVAILABLE).length;
    const reserved = bedList.filter((b) => b.status === BedStatus.RESERVED).length;
    const maintenance = bedList.filter((b) => b.status === BedStatus.MAINTENANCE).length;

    const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;

    return {
      totalBeds: total,
      occupiedBeds: occupied,
      availableBeds: available,
      reservedBeds: reserved,
      maintenanceBeds: maintenance,
      occupancyRatePercent: rate,
    };
  }
}

export const inventoryService = new InventoryService();
