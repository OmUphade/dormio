import { eq, and, sql } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { bookings, stays, bookingPolicies } from '../../db/schema/bookings.js';
import { properties } from '../../db/schema/properties.js';
import { rooms, beds } from '../../db/schema/units.js';
import { users } from '../../db/schema/users.js';
import { propertyMembers } from '../../db/schema/memberships.js';

export class BookingService {
  /**
   * Create a new booking request (with idempotency support)
   */
  async createBookingRequest(userId, data) {
    const {
      propertyId,
      roomId,
      bedId,
      moveInDate,
      durationMonths = 11,
      idempotencyKey,
      notes,
    } = data;

    // 1. Idempotency check
    if (idempotencyKey) {
      const [existing] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.idempotencyKey, idempotencyKey))
        .limit(1);

      if (existing) {
        return existing;
      }
    }

    // 2. Validate property
    const [property] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, propertyId), sql`${properties.deletedAt} IS NULL`))
      .limit(1);

    if (!property) {
      throw new Error('Property not found or inactive');
    }

    if (property.kind === 'MESS') {
      throw new Error('Bookings cannot be requested for a standalone Mess property');
    }

    // 3. Validate room
    const [room] = await db
      .select()
      .from(rooms)
      .where(and(eq(rooms.id, roomId), eq(rooms.propertyId, propertyId)))
      .limit(1);

    if (!room) {
      throw new Error('Selected room not found in this property');
    }

    // 4. Validate bed if provided
    if (bedId) {
      const [bed] = await db
        .select()
        .from(beds)
        .where(and(eq(beds.id, bedId), eq(beds.roomId, roomId)))
        .limit(1);

      if (!bed) {
        throw new Error('Selected bed not found in this room');
      }

      if (bed.status !== 'AVAILABLE') {
        throw new Error(`Selected bed is currently ${bed.status}`);
      }
    }

    // 5. Fetch property policies for token amount
    const [policy] = await db
      .select()
      .from(bookingPolicies)
      .where(eq(bookingPolicies.propertyId, propertyId))
      .limit(1);

    const tokenAmountPaise = policy?.tokenAmountPaise || 200000; // Default ₹2,000

    // 6. Create booking record
    const [newBooking] = await db
      .insert(bookings)
      .values({
        propertyId,
        userId,
        roomId,
        bedId: bedId || null,
        moveInDate,
        durationMonths,
        tokenAmountPaise,
        rentMonthlyPaise: room.rentMonthlyPaise,
        depositPaise: room.depositPaise,
        status: 'REQUESTED',
        idempotencyKey: idempotencyKey || null,
        details: { notes: notes || '' },
      })
      .returning();

    return newBooking;
  }

  /**
   * Owner decision on booking request (APPROVE, WAITLIST, REJECT)
   */
  async decideBooking(propertyId, bookingId, staffUserId, data) {
    const { decision, rejectionReason } = data;

    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.propertyId, propertyId)))
      .limit(1);

    if (!booking) {
      throw new Error('Booking request not found');
    }

    let nextStatus = 'REQUESTED';
    if (decision === 'APPROVE') {
      nextStatus = 'TOKEN_PENDING';
    } else if (decision === 'WAITLIST') {
      nextStatus = 'WAITLISTED';
    } else if (decision === 'REJECT') {
      nextStatus = 'REJECTED';
    } else {
      throw new Error(`Invalid decision: ${decision}`);
    }

    const [updated] = await db
      .update(bookings)
      .set({
        status: nextStatus,
        rejectionReason: decision === 'REJECT' ? rejectionReason || 'Owner declined request' : null,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    return updated;
  }

  /**
   * Seeker submits token payment UTR code
   */
  async submitTokenPayment(userId, bookingId, data) {
    const { upiUtr } = data;

    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!booking) {
      throw new Error('Booking not found or unauthorized');
    }

    if (
      booking.status !== 'TOKEN_PENDING' &&
      booking.status !== 'REQUESTED' &&
      booking.status !== 'APPROVED'
    ) {
      throw new Error(`Token payment not eligible in current status (${booking.status})`);
    }

    // Duplicate UTR check on this property
    const [existingUtr] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.propertyId, booking.propertyId), eq(bookings.upiUtr, upiUtr)))
      .limit(1);

    if (existingUtr && existingUtr.id !== bookingId) {
      throw new Error(
        'This UPI UTR has already been submitted for another booking at this property'
      );
    }

    const [updated] = await db
      .update(bookings)
      .set({
        upiUtr,
        status: 'TOKEN_PAID',
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    return updated;
  }

  /**
   * Operator verifies token payment
   */
  async verifyTokenPayment(propertyId, bookingId, staffUserId, data) {
    const { approved, notes } = data;

    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.propertyId, propertyId)))
      .limit(1);

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.status !== 'TOKEN_PAID') {
      throw new Error(`Cannot verify payment for booking in status ${booking.status}`);
    }

    if (approved) {
      const [updated] = await db
        .update(bookings)
        .set({
          status: 'CONFIRMED',
          tokenPaidAt: new Date(),
          tokenVerifiedBy: staffUserId,
          details: { ...booking.details, verificationNotes: notes || '' },
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId))
        .returning();

      return updated;
    } else {
      const [updated] = await db
        .update(bookings)
        .set({
          status: 'TOKEN_PENDING',
          upiUtr: null,
          details: { ...booking.details, rejectionNotes: notes || 'UTR verification failed' },
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId))
        .returning();

      return updated;
    }
  }

  /**
   * Allot bed to confirmed booking in a database transaction
   */
  async allotBed(propertyId, bookingId, staffUserId, data) {
    const { roomId, bedId, agreementUrl } = data;

    return await db.transaction(async (tx) => {
      // 1. Fetch booking
      const [booking] = await tx
        .select()
        .from(bookings)
        .where(and(eq(bookings.id, bookingId), eq(bookings.propertyId, propertyId)))
        .limit(1);

      if (!booking) {
        throw new Error('Booking not found');
      }

      if (booking.status !== 'CONFIRMED') {
        throw new Error(
          `Bed cannot be allotted to booking in ${booking.status} status (must be CONFIRMED)`
        );
      }

      // 2. Fetch target bed
      const [bed] = await tx
        .select()
        .from(beds)
        .where(and(eq(beds.id, bedId), eq(beds.roomId, roomId), eq(beds.propertyId, propertyId)))
        .limit(1);

      if (!bed) {
        throw new Error('Target bed not found');
      }

      if (bed.status !== 'AVAILABLE') {
        throw new Error(`Target bed ${bed.bedNumber} is not available (status: ${bed.status})`);
      }

      // 3. Mark bed OCCUPIED
      await tx
        .update(beds)
        .set({
          status: 'OCCUPIED',
          currentResidentId: booking.userId,
          updatedAt: new Date(),
        })
        .where(eq(beds.id, bedId));

      // 4. Update room availableBeds count
      const [room] = await tx.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
      if (room && room.availableBeds > 0) {
        await tx
          .update(rooms)
          .set({
            availableBeds: room.availableBeds - 1,
            updatedAt: new Date(),
          })
          .where(eq(rooms.id, roomId));
      }

      // 5. Update booking with bed/room
      await tx
        .update(bookings)
        .set({
          roomId,
          bedId,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId));

      // 6. Create or return Stay record
      const [existingStay] = await tx
        .select()
        .from(stays)
        .where(eq(stays.bookingId, bookingId))
        .limit(1);

      if (existingStay) {
        return existingStay;
      }

      const generatedAgreement =
        agreementUrl ||
        `/docs/agreements/AGR-${propertyId.slice(0, 8)}-${booking.id.slice(0, 8)}.pdf`;

      const [stay] = await tx
        .insert(stays)
        .values({
          propertyId,
          userId: booking.userId,
          bookingId: booking.id,
          roomId,
          bedId,
          status: 'PENDING_CHECKIN',
          agreementUrl: generatedAgreement,
          agreementSignedAt: new Date(),
        })
        .returning();

      return stay;
    });
  }

  /**
   * Check in resident, execute checklist, and activate residency
   */
  async checkInResident(propertyId, stayId, staffUserId, checklist = {}) {
    return await db.transaction(async (tx) => {
      const [stay] = await tx
        .select()
        .from(stays)
        .where(and(eq(stays.id, stayId), eq(stays.propertyId, propertyId)))
        .limit(1);

      if (!stay) {
        throw new Error('Stay record not found');
      }

      // Update stay to ACTIVE
      const [updatedStay] = await tx
        .update(stays)
        .set({
          status: 'ACTIVE',
          checkInDate: new Date(),
          checkInChecklist: checklist,
          updatedAt: new Date(),
        })
        .where(eq(stays.id, stayId))
        .returning();

      // Ensure user has propertyMember role RESIDENT
      const [existingMember] = await tx
        .select()
        .from(propertyMembers)
        .where(
          and(eq(propertyMembers.propertyId, propertyId), eq(propertyMembers.userId, stay.userId))
        )
        .limit(1);

      if (!existingMember) {
        await tx.insert(propertyMembers).values({
          propertyId,
          userId: stay.userId,
          role: 'RESIDENT',
        });
      }

      return updatedStay;
    });
  }

  /**
   * My Stay hub data for resident
   */
  async getStayHub(userId, propertyId) {
    const query = db
      .select({
        stay: stays,
        booking: bookings,
        property: properties,
        room: rooms,
        bed: beds,
      })
      .from(stays)
      .innerJoin(bookings, eq(stays.bookingId, bookings.id))
      .innerJoin(properties, eq(stays.propertyId, properties.id))
      .leftJoin(rooms, eq(stays.roomId, rooms.id))
      .leftJoin(beds, eq(stays.bedId, beds.id))
      .where(
        propertyId
          ? and(eq(stays.userId, userId), eq(stays.propertyId, propertyId))
          : eq(stays.userId, userId)
      )
      .orderBy(sql`${stays.createdAt} DESC`)
      .limit(1);

    const [activeStay] = await query;

    if (!activeStay) {
      return null;
    }

    // Generate deterministic digital gate QR token
    const gateQrToken = `GATE-${activeStay.property.id.slice(0, 8)}-${userId.slice(0, 8)}`;

    return {
      stay: activeStay.stay,
      booking: activeStay.booking,
      property: {
        id: activeStay.property.id,
        name: activeStay.property.name,
        address: activeStay.property.address,
        linkedMessPropertyId: activeStay.property.linkedMessPropertyId,
      },
      room: activeStay.room,
      bed: activeStay.bed,
      gateQrToken,
    };
  }

  /**
   * Request room / bed transfer
   */
  async requestTransfer(userId, stayId, data) {
    const { targetRoomId, targetBedId, reason } = data;

    const [stay] = await db
      .select()
      .from(stays)
      .where(and(eq(stays.id, stayId), eq(stays.userId, userId)))
      .limit(1);

    if (!stay) {
      throw new Error('Stay record not found or unauthorized');
    }

    const [updated] = await db
      .update(stays)
      .set({
        status: 'TRANSFER_REQUESTED',
        vacateReason: `Transfer to Room ${targetRoomId}: ${reason}`,
        updatedAt: new Date(),
      })
      .where(eq(stays.id, stayId))
      .returning();

    return updated;
  }

  /**
   * Submit vacate notice period
   */
  async submitVacateNotice(userId, stayId, data) {
    const { vacateDate, reason } = data;

    const [stay] = await db
      .select()
      .from(stays)
      .where(and(eq(stays.id, stayId), eq(stays.userId, userId)))
      .limit(1);

    if (!stay) {
      throw new Error('Stay record not found or unauthorized');
    }

    const [updated] = await db
      .update(stays)
      .set({
        status: 'NOTICE_SERVED',
        vacateNoticeDate: new Date(),
        vacateDate: new Date(vacateDate),
        vacateReason: reason,
        updatedAt: new Date(),
      })
      .where(eq(stays.id, stayId))
      .returning();

    return updated;
  }

  /**
   * Vacate stay, free bed, and settle deposit refund
   */
  async vacateAndRefund(propertyId, stayId, staffUserId, data) {
    const { deductionsPaise = 0, deductionNotes, refundUtr } = data;

    return await db.transaction(async (tx) => {
      const [stay] = await tx
        .select()
        .from(stays)
        .where(and(eq(stays.id, stayId), eq(stays.propertyId, propertyId)))
        .limit(1);

      if (!stay) {
        throw new Error('Stay record not found');
      }

      // Fetch room deposit
      let baseDepositPaise = 0;
      if (stay.roomId) {
        const [room] = await tx.select().from(rooms).where(eq(rooms.id, stay.roomId)).limit(1);
        if (room) {
          baseDepositPaise = room.depositPaise;
          // Increment room available beds
          await tx
            .update(rooms)
            .set({ availableBeds: room.availableBeds + 1, updatedAt: new Date() })
            .where(eq(rooms.id, room.id));
        }
      }

      // Free bed
      if (stay.bedId) {
        await tx
          .update(beds)
          .set({
            status: 'AVAILABLE',
            currentResidentId: null,
            updatedAt: new Date(),
          })
          .where(eq(beds.id, stay.bedId));
      }

      const refundAmountPaise = Math.max(0, baseDepositPaise - deductionsPaise);

      // Settle stay
      const [settled] = await tx
        .update(stays)
        .set({
          status: 'VACATED',
          checkOutDate: new Date(),
          depositDeductionsPaise: deductionsPaise,
          depositDeductionNotes: deductionNotes || null,
          depositRefundAmountPaise: refundAmountPaise,
          depositRefundStatus: 'SETTLED',
          depositRefundUtr: refundUtr,
          updatedAt: new Date(),
        })
        .where(eq(stays.id, stayId))
        .returning();

      return settled;
    });
  }

  /**
   * Cancel booking with refund calculation
   */
  async cancelBooking(userId, bookingId) {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!booking) {
      throw new Error('Booking not found or unauthorized');
    }

    if (booking.status === 'CANCELLED') {
      return { booking, refundPercentage: 0, refundPaise: 0 };
    }

    // Fetch policies
    const [policy] = await db
      .select()
      .from(bookingPolicies)
      .where(eq(bookingPolicies.propertyId, booking.propertyId))
      .limit(1);

    const rules = policy?.cancellationRules || [
      { daysBeforeMoveIn: 7, refundPercentage: 100 },
      { daysBeforeMoveIn: 3, refundPercentage: 50 },
      { daysBeforeMoveIn: 0, refundPercentage: 0 },
    ];

    // Calculate days between now and moveInDate
    const moveInTime = new Date(`${booking.moveInDate}T00:00:00Z`).getTime();
    const nowTime = Date.now();
    const daysBeforeMoveIn = Math.floor((moveInTime - nowTime) / (1000 * 60 * 60 * 24));

    let refundPercentage = 0;
    for (const rule of rules) {
      if (daysBeforeMoveIn >= rule.daysBeforeMoveIn) {
        refundPercentage = rule.refundPercentage;
        break;
      }
    }

    const refundPaise = Math.round((booking.tokenAmountPaise * refundPercentage) / 100);

    const [cancelled] = await db
      .update(bookings)
      .set({
        status: 'CANCELLED',
        details: {
          ...booking.details,
          cancellationRefundPercentage: refundPercentage,
          cancellationRefundPaise: refundPaise,
          cancelledAt: new Date().toISOString(),
        },
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    return { booking: cancelled, refundPercentage, refundPaise };
  }

  /**
   * List seeker's bookings history
   */
  async getMyBookings(userId) {
    const rows = await db
      .select({
        booking: bookings,
        property: {
          id: properties.id,
          name: properties.name,
          address: properties.address,
        },
        room: rooms,
      })
      .from(bookings)
      .innerJoin(properties, eq(bookings.propertyId, properties.id))
      .leftJoin(rooms, eq(bookings.roomId, rooms.id))
      .where(eq(bookings.userId, userId))
      .orderBy(sql`${bookings.createdAt} DESC`);

    return rows;
  }

  /**
   * List seeker's stays history
   */
  async getMyStays(userId) {
    const rows = await db
      .select({
        stay: stays,
        property: {
          id: properties.id,
          name: properties.name,
          address: properties.address,
        },
        room: rooms,
        bed: beds,
      })
      .from(stays)
      .innerJoin(properties, eq(stays.propertyId, properties.id))
      .leftJoin(rooms, eq(stays.roomId, rooms.id))
      .leftJoin(beds, eq(stays.bedId, beds.id))
      .where(eq(stays.userId, userId))
      .orderBy(sql`${stays.createdAt} DESC`);

    return rows;
  }

  /**
   * Rebook past booking with new move-in date
   */
  async rebook(userId, bookingId, newMoveInDate) {
    const [pastBooking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!pastBooking) {
      throw new Error('Past booking not found');
    }

    return await this.createBookingRequest(userId, {
      propertyId: pastBooking.propertyId,
      roomId: pastBooking.roomId,
      moveInDate: newMoveInDate,
      durationMonths: pastBooking.durationMonths,
      notes: 'Rebook from past booking ' + pastBooking.id,
    });
  }

  /**
   * Operator: List bookings for property
   */
  async getPropertyBookings(propertyId, statusFilter) {
    const query = db
      .select({
        booking: bookings,
        user: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
          email: users.email,
        },
        room: rooms,
        bed: beds,
      })
      .from(bookings)
      .innerJoin(users, eq(bookings.userId, users.id))
      .leftJoin(rooms, eq(bookings.roomId, rooms.id))
      .leftJoin(beds, eq(bookings.bedId, beds.id))
      .where(
        statusFilter
          ? and(eq(bookings.propertyId, propertyId), eq(bookings.status, statusFilter))
          : eq(bookings.propertyId, propertyId)
      )
      .orderBy(sql`${bookings.createdAt} DESC`);

    return await query;
  }

  /**
   * Operator: List stays for property
   */
  async getPropertyStays(propertyId, statusFilter) {
    const query = db
      .select({
        stay: stays,
        user: {
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
          email: users.email,
        },
        room: rooms,
        bed: beds,
      })
      .from(stays)
      .innerJoin(users, eq(stays.userId, users.id))
      .leftJoin(rooms, eq(stays.roomId, rooms.id))
      .leftJoin(beds, eq(stays.bedId, beds.id))
      .where(
        statusFilter
          ? and(eq(stays.propertyId, propertyId), eq(stays.status, statusFilter))
          : eq(stays.propertyId, propertyId)
      )
      .orderBy(sql`${stays.createdAt} DESC`);

    return await query;
  }

  /**
   * Booking policies
   */
  async getBookingPolicies(propertyId) {
    const [policy] = await db
      .select()
      .from(bookingPolicies)
      .where(eq(bookingPolicies.propertyId, propertyId))
      .limit(1);

    return policy || null;
  }

  async upsertBookingPolicies(propertyId, data) {
    const [existing] = await db
      .select()
      .from(bookingPolicies)
      .where(eq(bookingPolicies.propertyId, propertyId))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(bookingPolicies)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(bookingPolicies.propertyId, propertyId))
        .returning();
      return updated;
    } else {
      const [inserted] = await db
        .insert(bookingPolicies)
        .values({
          propertyId,
          ...data,
        })
        .returning();
      return inserted;
    }
  }
}

export const bookingService = new BookingService();
