import { eq, and } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { properties } from '../../db/schema/properties.js';
import { users } from '../../db/schema/users.js';
import { propertyMembers } from '../../db/schema/memberships.js';
import { rooms, beds } from '../../db/schema/units.js';
import { invites } from '../../db/schema/invites.js';
import { PropertyRole, BedStatus } from '@dormio/shared';
import { v4 as uuidv4 } from 'uuid';
import { hashPassword } from '../auth/password.js';

export class InstitutionService {
  /**
   * Toggle institution-only visibility
   */
  async setInstitutionOnly(propertyId, isInstitutionOnly) {
    const [updated] = await db
      .update(properties)
      .set({
        isInstitutionOnly: Boolean(isInstitutionOnly),
        updatedAt: new Date(),
      })
      .where(eq(properties.id, propertyId))
      .returning();

    return updated;
  }

  /**
   * Bulk import residents from parsed CSV rows
   */
  async bulkImportResidents(propertyId, invitedByUserId, rows) {
    const results = {
      imported: 0,
      failed: 0,
      errors: [],
      records: [],
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        if (!row.email || !row.fullName || !row.roomNumber) {
          throw new Error('Missing required fields: email, fullName, roomNumber');
        }

        // 1. Find or create user
        let [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, row.email.toLowerCase()))
          .limit(1);

        let userId = existingUser?.id;

        if (!existingUser) {
          const tempPassword = `Dormio@${Math.floor(1000 + Math.random() * 9000)}`;
          const passwordHash = await hashPassword(tempPassword);

          const [newUser] = await db
            .insert(users)
            .values({
              email: row.email.toLowerCase(),
              phone: row.phone || `+9198000${Math.floor(10000 + Math.random() * 90000)}`,
              fullName: row.fullName,
              passwordHash,
              role: 'RESIDENT',
            })
            .returning();

          userId = newUser.id;
        }

        // 2. Locate or match room
        let [matchedRoom] = await db
          .select()
          .from(rooms)
          .where(and(eq(rooms.propertyId, propertyId), eq(rooms.roomNumber, row.roomNumber)))
          .limit(1);

        if (!matchedRoom) {
          [matchedRoom] = await db
            .insert(rooms)
            .values({
              propertyId,
              roomNumber: row.roomNumber,
              sharingType: 'DOUBLE',
              gender: 'COED',
              rentMonthlyPaise: 800000,
              totalBeds: 2,
              availableBeds: 1,
            })
            .returning();
        }

        // 3. Find or allocate bed
        const availableBeds = await db
          .select()
          .from(beds)
          .where(and(eq(beds.roomId, matchedRoom.id), eq(beds.status, BedStatus.AVAILABLE)))
          .limit(1);

        let bedId = availableBeds[0]?.id;
        if (!bedId) {
          const [newBed] = await db
            .insert(beds)
            .values({
              propertyId,
              roomId: matchedRoom.id,
              bedNumber: row.bedNumber || 'Bed 1',
              status: BedStatus.OCCUPIED,
              currentResidentId: userId,
            })
            .returning();
          bedId = newBed.id;
        } else {
          await db
            .update(beds)
            .set({
              status: BedStatus.OCCUPIED,
              currentResidentId: userId,
              updatedAt: new Date(),
            })
            .where(eq(beds.id, bedId));
        }

        // 4. Assign property membership
        await db
          .insert(propertyMembers)
          .values({
            userId,
            propertyId,
            role: PropertyRole.RESIDENT,
          })
          .onConflictDoNothing();

        // 5. Generate resident welcome invite token
        const inviteToken = uuidv4();
        await db.insert(invites).values({
          propertyId,
          invitedBy: invitedByUserId,
          email: row.email.toLowerCase(),
          role: PropertyRole.RESIDENT,
          token: inviteToken,
          metadata: {
            rollNumber: row.rollNumber || null,
            roomNumber: row.roomNumber,
          },
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
        });

        results.imported++;
        results.records.push({
          email: row.email,
          fullName: row.fullName,
          roomNumber: row.roomNumber,
          inviteToken,
        });
      } catch (err) {
        results.failed++;
        results.errors.push({ row: i + 1, email: row.email, message: err.message });
      }
    }

    return results;
  }

  /**
   * Get all active resident allotments for an institutional property
   */
  async getAllotments(propertyId) {
    const allocations = await db
      .select({
        bed: beds,
        room: rooms,
        resident: users,
      })
      .from(beds)
      .innerJoin(rooms, eq(beds.roomId, rooms.id))
      .leftJoin(users, eq(beds.currentResidentId, users.id))
      .where(eq(beds.propertyId, propertyId));

    return allocations.map((a) => ({
      bedId: a.bed.id,
      bedNumber: a.bed.bedNumber,
      status: a.bed.status,
      roomNumber: a.room.roomNumber,
      sharingType: a.room.sharingType,
      resident: a.resident
        ? {
            id: a.resident.id,
            fullName: a.resident.fullName,
            email: a.resident.email,
            phone: a.resident.phone,
          }
        : null,
    }));
  }
}

export const institutionService = new InstitutionService();
