import { db } from '../../infra/db.js';
import {
  curfewRules,
  gateEvents,
  walkInVisitors,
  incidents,
  stays,
  users,
  rooms,
  outpasses,
  visitorPreRegistrations,
  cameras,
} from '../../db/schema/index.js';
import { eq, and, sql, desc, or, isNull } from 'drizzle-orm';
import crypto from 'crypto';
import { env } from '../../config/env.js';
import pino from 'pino';
import { communicationService } from '../communication/service.js';

const logger = pino({ name: 'security-service' });

const TOKEN_SECRET = env.JWT_SECRET || 'dormio-secret-signing-key-for-gate-tokens-32b';
const TOKEN_VALIDITY_SECONDS = 60; // 60s rotation for dynamic QR

/**
 * Calculates whether a scan time breaches property curfew in IST
 * @param {Date} scanDate
 * @param {string} curfewTime - e.g. "22:00"
 * @param {string} morningUnlockTime - e.g. "06:00"
 * @param {number} graceMinutes - e.g. 15
 * @returns {{ isLate: boolean, minutesLate: number }}
 */
export function evaluateCurfew(
  scanDate,
  curfewTime = '22:00',
  morningUnlockTime = '06:00',
  graceMinutes = 15
) {
  // Convert scanDate to IST (UTC+5:30)
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(scanDate.getTime() + istOffsetMs);
  const hours = istDate.getUTCHours();
  const minutes = istDate.getUTCMinutes();
  const currentTotalMinutes = hours * 60 + minutes;

  const [cHours, cMinutes] = curfewTime.split(':').map(Number);
  const curfewTotalMinutes = cHours * 60 + cMinutes;

  const [mHours, mMinutes] = morningUnlockTime.split(':').map(Number);
  const morningTotalMinutes = mHours * 60 + mMinutes;

  // Curfew is typically late night e.g. 22:00 (1320m) to 06:00 (360m)
  // If scan is after curfew + grace:
  if (curfewTotalMinutes > morningTotalMinutes) {
    // Standard night curfew: e.g. 22:00 to 06:00
    if (currentTotalMinutes >= curfewTotalMinutes + graceMinutes) {
      const minutesLate = currentTotalMinutes - curfewTotalMinutes;
      return { isLate: true, minutesLate };
    }
    if (currentTotalMinutes < morningTotalMinutes) {
      // Past midnight before unlock: late by (24*60 - curfewTotalMinutes + currentTotalMinutes)
      const minutesLate = 24 * 60 - curfewTotalMinutes + currentTotalMinutes;
      return { isLate: true, minutesLate };
    }
  } else {
    // Single-day window
    if (currentTotalMinutes >= curfewTotalMinutes + graceMinutes) {
      const minutesLate = currentTotalMinutes - curfewTotalMinutes;
      return { isLate: true, minutesLate };
    }
  }

  return { isLate: false, minutesLate: 0 };
}

export const securityService = {
  // ==========================================
  // Task 10.1: Rotating Signed QR Token
  // ==========================================

  /**
   * Generates a 60-second rotating signed pass token for a resident
   */
  async generateResidentPassToken(userId) {
    // 1. Fetch resident's active stay
    const [stay] = await db
      .select({
        id: stays.id,
        propertyId: stays.propertyId,
        status: stays.status,
        roomId: stays.roomId,
      })
      .from(stays)
      .where(and(eq(stays.userId, userId), eq(stays.status, 'ACTIVE'), isNull(stays.deletedAt)))
      .limit(1);

    if (!stay) {
      throw new Error('No active stay found for resident');
    }

    const [user] = await db
      .select({
        fullName: users.fullName,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    let roomNumber = 'N/A';
    if (stay.roomId) {
      const [room] = await db
        .select({ roomNumber: rooms.roomNumber })
        .from(rooms)
        .where(eq(rooms.id, stay.roomId))
        .limit(1);
      if (room) roomNumber = room.roomNumber;
    }

    const issuedAt = Math.floor(Date.now() / 1000);
    const expiresAt = issuedAt + TOKEN_VALIDITY_SECONDS;

    // Create HMAC signature
    const payload = `${stay.id}:${stay.propertyId}:${userId}:${issuedAt}:${expiresAt}`;
    const hmac = crypto.createHmac('sha256', TOKEN_SECRET);
    hmac.update(payload);
    const signature = hmac.digest('hex');

    const token = Buffer.from(
      JSON.stringify({
        stayId: stay.id,
        propertyId: stay.propertyId,
        userId,
        userName: user?.fullName || 'Resident',
        roomNumber,
        issuedAt,
        expiresAt,
        sig: signature,
      })
    ).toString('base64url');

    return {
      token,
      propertyId: stay.propertyId,
      stayId: stay.id,
      residentName: user?.fullName || 'Resident',
      roomNumber,
      issuedAt: new Date(issuedAt * 1000).toISOString(),
      expiresAt: new Date(expiresAt * 1000).toISOString(),
      secondsRemaining: TOKEN_VALIDITY_SECONDS,
    };
  },

  /**
   * Validates a scanned QR pass token
   */
  verifyPassToken(tokenString) {
    try {
      const decoded = JSON.parse(Buffer.from(tokenString, 'base64url').toString('utf8'));
      const { stayId, propertyId, userId, userName, roomNumber, issuedAt, expiresAt, sig } =
        decoded;

      // Check signature
      const payload = `${stayId}:${propertyId}:${userId}:${issuedAt}:${expiresAt}`;
      const hmac = crypto.createHmac('sha256', TOKEN_SECRET);
      hmac.update(payload);
      const expectedSig = hmac.digest('hex');

      if (sig !== expectedSig) {
        return { valid: false, reason: 'INVALID_SIGNATURE' };
      }

      // 30s grace window for network transmission delay
      const now = Math.floor(Date.now() / 1000);
      if (now > expiresAt + 30) {
        return { valid: false, reason: 'TOKEN_EXPIRED' };
      }

      return {
        valid: true,
        data: { stayId, propertyId, userId, userName, roomNumber, issuedAt, expiresAt },
      };
    } catch {
      return { valid: false, reason: 'MALFORMED_TOKEN' };
    }
  },

  // ==========================================
  // Task 10.1 & 10.2: Gate Scan with Curfew & Late Flags
  // ==========================================

  async scanPass(guardUserId, guardPropertyId, data) {
    const { scannedToken, direction, idempotencyKey, notes, overrideAllow } = data;

    // Check idempotency if key provided
    if (idempotencyKey) {
      const [existing] = await db
        .select()
        .from(gateEvents)
        .where(
          and(
            eq(gateEvents.propertyId, guardPropertyId),
            eq(gateEvents.idempotencyKey, idempotencyKey)
          )
        )
        .limit(1);
      if (existing) {
        return { ...existing, isDuplicateSubmission: true };
      }
    }

    // Verify token
    const tokenVerification = this.verifyPassToken(scannedToken);
    if (!tokenVerification.valid) {
      const deniedEvent = {
        propertyId: guardPropertyId,
        guardUserId,
        direction,
        passType: 'ROTATING_QR',
        status: 'DENIED',
        minutesLate: 0,
        notes: `Invalid scan: ${tokenVerification.reason}`,
        idempotencyKey: idempotencyKey || null,
        scannedAt: new Date(),
      };
      const [saved] = await db.insert(gateEvents).values(deniedEvent).returning();
      return {
        ...saved,
        verdict: 'DENIED',
        reason: `Pass invalid: ${tokenVerification.reason}`,
      };
    }

    const { stayId, propertyId, userId, userName, roomNumber } = tokenVerification.data;

    // Check property match
    if (propertyId !== guardPropertyId) {
      const deniedEvent = {
        propertyId: guardPropertyId,
        guardUserId,
        userId,
        stayId,
        direction,
        passType: 'ROTATING_QR',
        status: 'DENIED',
        minutesLate: 0,
        notes: 'Resident belongs to different property',
        idempotencyKey: idempotencyKey || null,
        scannedAt: new Date(),
      };
      const [saved] = await db.insert(gateEvents).values(deniedEvent).returning();
      return {
        ...saved,
        verdict: 'DENIED',
        reason: 'Resident is registered to a different property.',
      };
    }

    // Check stay status
    const [stay] = await db
      .select({
        id: stays.id,
        status: stays.status,
        emergencyContactPhone: stays.emergencyContactPhone,
      })
      .from(stays)
      .where(and(eq(stays.id, stayId), isNull(stays.deletedAt)))
      .limit(1);

    if (!stay || stay.status !== 'ACTIVE') {
      const deniedEvent = {
        propertyId: guardPropertyId,
        guardUserId,
        userId,
        stayId,
        direction,
        passType: 'ROTATING_QR',
        status: 'BLOCKED',
        minutesLate: 0,
        notes: `Resident stay is ${stay?.status || 'NOT_FOUND'}`,
        idempotencyKey: idempotencyKey || null,
        scannedAt: new Date(),
      };
      const [saved] = await db.insert(gateEvents).values(deniedEvent).returning();
      return {
        ...saved,
        verdict: 'BLOCKED',
        reason: 'Resident stay is inactive or blocked. Report to warden.',
      };
    }

    // Anti-replay / anti-passback: check if the resident scanned in the same direction in the last 60 seconds
    const [lastScan] = await db
      .select()
      .from(gateEvents)
      .where(and(eq(gateEvents.propertyId, guardPropertyId), eq(gateEvents.userId, userId)))
      .orderBy(desc(gateEvents.scannedAt))
      .limit(1);

    if (lastScan) {
      const secondsSinceLastScan = (Date.now() - new Date(lastScan.scannedAt).getTime()) / 1000;
      if (lastScan.direction === direction && secondsSinceLastScan < 30) {
        return {
          ...lastScan,
          verdict: lastScan.status,
          residentName: userName,
          roomNumber,
          isRecentDuplicate: true,
          reason: `Duplicate ${direction} scan within 30 seconds.`,
        };
      }
    }

    // Fetch curfew rules
    const [curfew] = await db
      .select()
      .from(curfewRules)
      .where(eq(curfewRules.propertyId, guardPropertyId))
      .limit(1);

    const now = new Date();
    let scanStatus = 'APPROVED';
    let minutesLate = 0;

    // Check Curfew on ENTRY
    if (direction === 'ENTRY' && curfew && curfew.isEnabled) {
      const curfewEval = evaluateCurfew(
        now,
        curfew.curfewTime,
        curfew.morningUnlockTime,
        curfew.graceMinutes
      );
      if (curfewEval.isLate) {
        minutesLate = curfewEval.minutesLate;
        if (curfew.lateAction === 'BLOCK' && !overrideAllow) {
          scanStatus = 'BLOCKED';
        } else {
          scanStatus = 'LATE';
        }
      }
    }

    // Outpass checking
    let linkedOutpassId = null;
    const [activeOutpass] = await db
      .select()
      .from(outpasses)
      .where(
        and(
          eq(outpasses.propertyId, guardPropertyId),
          eq(outpasses.userId, userId),
          or(eq(outpasses.status, 'APPROVED'), eq(outpasses.status, 'ACTIVE_OUT'))
        )
      )
      .orderBy(desc(outpasses.createdAt))
      .limit(1);

    if (activeOutpass) {
      linkedOutpassId = activeOutpass.id;
      if (direction === 'EXIT' && activeOutpass.status === 'APPROVED') {
        await db
          .update(outpasses)
          .set({ status: 'ACTIVE_OUT', updatedAt: now })
          .where(eq(outpasses.id, activeOutpass.id));
      } else if (direction === 'ENTRY' && activeOutpass.status === 'ACTIVE_OUT') {
        await db
          .update(outpasses)
          .set({ status: 'RETURNED', actualReturnTime: now, updatedAt: now })
          .where(eq(outpasses.id, activeOutpass.id));
      }
    }

    // Record Gate Event
    const [gateEvent] = await db
      .insert(gateEvents)
      .values({
        propertyId: guardPropertyId,
        userId,
        stayId,
        direction,
        passType: 'ROTATING_QR',
        status: scanStatus,
        minutesLate,
        outpassId: linkedOutpassId,
        guardUserId,
        idempotencyKey: idempotencyKey || null,
        notes: notes || null,
        scannedAt: now,
      })
      .returning();

    // Trigger Guardian Notifications (Task 10.4)
    if (stay.emergencyContactPhone) {
      if (
        scanStatus === 'LATE' ||
        (direction === 'EXIT' && curfew?.notifyGuardianOnExit) ||
        (curfew?.notifyGuardianOnLate && scanStatus === 'LATE')
      ) {
        const title =
          scanStatus === 'LATE'
            ? `⚠️ Curfew Alert: ${userName} entered ${minutesLate}m late`
            : `Gate Event: ${userName} marked ${direction}`;
        const message =
          scanStatus === 'LATE'
            ? `${userName} (Room ${roomNumber}) checked in at ${now.toLocaleTimeString()} (${minutesLate} minutes past curfew).`
            : `${userName} checked ${direction.toLowerCase()} at gate at ${now.toLocaleTimeString()}.`;

        try {
          await communicationService.sendNotification({
            userId,
            propertyId: guardPropertyId,
            type: scanStatus === 'LATE' ? 'CURFEW_ALERT' : 'GATE_ALERT',
            title,
            message,
            channel: 'IN_APP',
            data: {
              gateEventId: gateEvent.id,
              direction,
              status: scanStatus,
              minutesLate,
              guardianContact: stay.emergencyContactPhone,
            },
          });
        } catch (err) {
          logger.warn({ err }, 'Failed to dispatch gate notification');
        }
      }
    }

    return {
      ...gateEvent,
      residentName: userName,
      roomNumber,
      verdict: scanStatus,
      minutesLate,
      outpass: activeOutpass ? { id: activeOutpass.id, status: activeOutpass.status } : null,
    };
  },

  /**
   * Manual Gate Scan for guards (looking up room / stay directly)
   */
  async manualScan(guardUserId, guardPropertyId, data) {
    const { stayId, userId, roomNumber, direction, idempotencyKey, notes } = data;

    let targetStay = null;

    if (stayId) {
      [targetStay] = await db
        .select()
        .from(stays)
        .where(and(eq(stays.id, stayId), eq(stays.propertyId, guardPropertyId)))
        .limit(1);
    } else if (userId) {
      [targetStay] = await db
        .select()
        .from(stays)
        .where(
          and(
            eq(stays.userId, userId),
            eq(stays.propertyId, guardPropertyId),
            eq(stays.status, 'ACTIVE')
          )
        )
        .limit(1);
    } else if (roomNumber) {
      const [room] = await db
        .select({ id: rooms.id })
        .from(rooms)
        .where(and(eq(rooms.propertyId, guardPropertyId), eq(rooms.roomNumber, roomNumber)))
        .limit(1);

      if (room) {
        [targetStay] = await db
          .select()
          .from(stays)
          .where(
            and(
              eq(stays.roomId, room.id),
              eq(stays.propertyId, guardPropertyId),
              eq(stays.status, 'ACTIVE')
            )
          )
          .limit(1);
      }
    }

    if (!targetStay) {
      throw new Error('Resident or room not found at this property');
    }

    const [user] = await db
      .select({ fullName: users.fullName })
      .from(users)
      .where(eq(users.id, targetStay.userId))
      .limit(1);

    const now = new Date();
    const [curfew] = await db
      .select()
      .from(curfewRules)
      .where(eq(curfewRules.propertyId, guardPropertyId))
      .limit(1);

    let scanStatus = 'APPROVED';
    let minutesLate = 0;

    if (direction === 'ENTRY' && curfew && curfew.isEnabled) {
      const curfewEval = evaluateCurfew(
        now,
        curfew.curfewTime,
        curfew.morningUnlockTime,
        curfew.graceMinutes
      );
      if (curfewEval.isLate) {
        minutesLate = curfewEval.minutesLate;
        scanStatus = curfew.lateAction === 'BLOCK' ? 'BLOCKED' : 'LATE';
      }
    }

    const [gateEvent] = await db
      .insert(gateEvents)
      .values({
        propertyId: guardPropertyId,
        userId: targetStay.userId,
        stayId: targetStay.id,
        direction,
        passType: 'MANUAL_ROOM',
        status: scanStatus,
        minutesLate,
        guardUserId,
        idempotencyKey: idempotencyKey || null,
        notes: notes || `Manual entry by guard for Room ${roomNumber || 'N/A'}`,
        scannedAt: now,
      })
      .returning();

    return {
      ...gateEvent,
      residentName: user?.fullName || 'Resident',
      roomNumber: roomNumber || 'N/A',
      verdict: scanStatus,
    };
  },

  // ==========================================
  // Task 10.2: Curfew Rules Configuration
  // ==========================================

  async getCurfewConfig(propertyId) {
    let [config] = await db
      .select()
      .from(curfewRules)
      .where(eq(curfewRules.propertyId, propertyId))
      .limit(1);

    if (!config) {
      [config] = await db
        .insert(curfewRules)
        .values({
          propertyId,
          curfewTime: '22:00',
          morningUnlockTime: '06:00',
          graceMinutes: 15,
          lateAction: 'FLAG_LATE',
          notifyGuardianOnExit: true,
          notifyGuardianOnLate: true,
          isEnabled: true,
        })
        .returning();
    }

    return config;
  },

  async updateCurfewConfig(propertyId, data) {
    const existing = await this.getCurfewConfig(propertyId);
    const [updated] = await db
      .update(curfewRules)
      .set({
        curfewTime: data.curfewTime ?? existing.curfewTime,
        morningUnlockTime: data.morningUnlockTime ?? existing.morningUnlockTime,
        graceMinutes: data.graceMinutes ?? existing.graceMinutes,
        lateAction: data.lateAction ?? existing.lateAction,
        notifyGuardianOnExit: data.notifyGuardianOnExit ?? existing.notifyGuardianOnExit,
        notifyGuardianOnLate: data.notifyGuardianOnLate ?? existing.notifyGuardianOnLate,
        isEnabled: data.isEnabled ?? existing.isEnabled,
        updatedAt: new Date(),
      })
      .where(eq(curfewRules.id, existing.id))
      .returning();

    return updated;
  },

  // ==========================================
  // Task 10.3: Visitor Management at Gate
  // ==========================================

  /**
   * Verify and approve a pre-registered visitor pass code at gate
   */
  async verifyVisitorPass(guardUserId, guardPropertyId, data) {
    const { passCode, direction = 'ENTRY', idempotencyKey } = data;

    const [visitor] = await db
      .select()
      .from(visitorPreRegistrations)
      .where(
        and(
          eq(visitorPreRegistrations.propertyId, guardPropertyId),
          eq(visitorPreRegistrations.passCode, passCode.trim().toUpperCase())
        )
      )
      .limit(1);

    if (!visitor) {
      return {
        verdict: 'DENIED',
        reason: 'Visitor pass code not found or expired',
      };
    }

    const now = new Date();

    if (direction === 'ENTRY') {
      if (visitor.status === 'CHECKED_IN') {
        return {
          verdict: 'APPROVED',
          isAlreadyCheckedIn: true,
          visitorName: visitor.visitorName,
          visitorPhone: visitor.visitorPhone,
          purpose: visitor.purpose,
          actualCheckInTime: visitor.actualCheckInTime,
        };
      }

      await db
        .update(visitorPreRegistrations)
        .set({
          status: 'CHECKED_IN',
          actualCheckInTime: now,
          gateApprovedBy: guardUserId,
          updatedAt: now,
        })
        .where(eq(visitorPreRegistrations.id, visitor.id));

      const [gateEvent] = await db
        .insert(gateEvents)
        .values({
          propertyId: guardPropertyId,
          userId: visitor.residentUserId,
          stayId: visitor.stayId,
          direction: 'ENTRY',
          passType: 'VISITOR_PASS',
          status: 'APPROVED',
          minutesLate: 0,
          visitorRegistrationId: visitor.id,
          visitorName: visitor.visitorName,
          visitorPhone: visitor.visitorPhone,
          guardUserId,
          idempotencyKey: idempotencyKey || null,
          notes: `Visitor pass verified: ${visitor.purpose}`,
          scannedAt: now,
        })
        .returning();

      return {
        ...gateEvent,
        verdict: 'APPROVED',
        visitorName: visitor.visitorName,
        visitorPhone: visitor.visitorPhone,
        purpose: visitor.purpose,
      };
    } else {
      // EXIT
      await db
        .update(visitorPreRegistrations)
        .set({
          status: 'CHECKED_OUT',
          actualCheckOutTime: now,
          updatedAt: now,
        })
        .where(eq(visitorPreRegistrations.id, visitor.id));

      const [gateEvent] = await db
        .insert(gateEvents)
        .values({
          propertyId: guardPropertyId,
          userId: visitor.residentUserId,
          stayId: visitor.stayId,
          direction: 'EXIT',
          passType: 'VISITOR_PASS',
          status: 'APPROVED',
          minutesLate: 0,
          visitorRegistrationId: visitor.id,
          visitorName: visitor.visitorName,
          visitorPhone: visitor.visitorPhone,
          guardUserId,
          idempotencyKey: idempotencyKey || null,
          notes: 'Visitor checked out',
          scannedAt: now,
        })
        .returning();

      return {
        ...gateEvent,
        verdict: 'APPROVED',
        visitorName: visitor.visitorName,
      };
    }
  },

  /**
   * Register a walk-in visitor at gate
   */
  async registerWalkInVisitor(guardUserId, guardPropertyId, data) {
    const now = new Date();
    const [visitor] = await db
      .insert(walkInVisitors)
      .values({
        propertyId: guardPropertyId,
        residentUserId: data.residentUserId || null,
        residentStayId: data.residentStayId || null,
        visitorName: data.visitorName,
        visitorPhone: data.visitorPhone,
        purpose: data.purpose,
        idProofType: data.idProofType || 'OTHER',
        idPhotoUrl: data.idPhotoUrl || null,
        checkInTime: now,
        guardUserId,
        status: 'CHECKED_IN',
      })
      .returning();

    // Log gate event
    await db.insert(gateEvents).values({
      propertyId: guardPropertyId,
      userId: data.residentUserId || null,
      stayId: data.residentStayId || null,
      direction: 'ENTRY',
      passType: 'WALK_IN_VISITOR',
      status: 'APPROVED',
      minutesLate: 0,
      visitorName: data.visitorName,
      visitorPhone: data.visitorPhone,
      guardUserId,
      idempotencyKey: data.idempotencyKey || null,
      notes: `Walk-in visitor: ${data.purpose} (ID: ${data.idProofType})`,
      scannedAt: now,
    });

    return visitor;
  },

  /**
   * Check out a walk-in visitor
   */
  async checkoutWalkInVisitor(visitorId, guardUserId, guardPropertyId) {
    const now = new Date();
    const [visitor] = await db
      .update(walkInVisitors)
      .set({
        status: 'CHECKED_OUT',
        checkOutTime: now,
        updatedAt: now,
      })
      .where(and(eq(walkInVisitors.id, visitorId), eq(walkInVisitors.propertyId, guardPropertyId)))
      .returning();

    if (!visitor) {
      throw new Error('Walk-in visitor record not found');
    }

    await db.insert(gateEvents).values({
      propertyId: guardPropertyId,
      direction: 'EXIT',
      passType: 'WALK_IN_VISITOR',
      status: 'APPROVED',
      minutesLate: 0,
      visitorName: visitor.visitorName,
      visitorPhone: visitor.visitorPhone,
      guardUserId,
      notes: 'Walk-in visitor checked out',
      scannedAt: now,
    });

    return visitor;
  },

  /**
   * Retrieve active visitors currently on campus
   */
  async getActiveVisitors(propertyId) {
    const preRegActive = await db
      .select()
      .from(visitorPreRegistrations)
      .where(
        and(
          eq(visitorPreRegistrations.propertyId, propertyId),
          eq(visitorPreRegistrations.status, 'CHECKED_IN')
        )
      );

    const walkInsActive = await db
      .select()
      .from(walkInVisitors)
      .where(
        and(eq(walkInVisitors.propertyId, propertyId), eq(walkInVisitors.status, 'CHECKED_IN'))
      );

    return {
      preRegistered: preRegActive,
      walkIns: walkInsActive,
      totalActive: preRegActive.length + walkInsActive.length,
    };
  },

  // ==========================================
  // Task 10.1: Gate Scans Feed
  // ==========================================

  async getGateEvents(propertyId, query = {}) {
    const limit = Math.min(Number(query.limit) || 20, 100);
    const conditions = [eq(gateEvents.propertyId, propertyId)];

    if (query.direction) {
      conditions.push(eq(gateEvents.direction, query.direction));
    }
    if (query.status) {
      conditions.push(eq(gateEvents.status, query.status));
    }

    const events = await db
      .select({
        id: gateEvents.id,
        direction: gateEvents.direction,
        passType: gateEvents.passType,
        status: gateEvents.status,
        minutesLate: gateEvents.minutesLate,
        visitorName: gateEvents.visitorName,
        visitorPhone: gateEvents.visitorPhone,
        notes: gateEvents.notes,
        scannedAt: gateEvents.scannedAt,
        userId: gateEvents.userId,
        stayId: gateEvents.stayId,
      })
      .from(gateEvents)
      .where(and(...conditions))
      .orderBy(desc(gateEvents.scannedAt))
      .limit(limit);

    return events;
  },

  // ==========================================
  // Task 10.9: Incidents & Theft Reporting
  // ==========================================

  async createIncident(propertyId, reporterUserId, data) {
    const [incident] = await db
      .insert(incidents)
      .values({
        propertyId,
        reporterUserId,
        title: data.title,
        description: data.description,
        category: data.category,
        severity: data.severity || 'MEDIUM',
        status: 'REPORTED',
        occurredAt: new Date(data.occurredAt),
        location: data.location || null,
        evidenceUrls: data.evidenceUrls || [],
        linkedCameraId: data.linkedCameraId || null,
        linkedGateEventId: data.linkedGateEventId || null,
      })
      .returning();

    return incident;
  },

  async getIncidents(propertyId, query = {}) {
    const conditions = [eq(incidents.propertyId, propertyId)];

    if (query.category) {
      conditions.push(eq(incidents.category, query.category));
    }
    if (query.severity) {
      conditions.push(eq(incidents.severity, query.severity));
    }
    if (query.status) {
      conditions.push(eq(incidents.status, query.status));
    }

    const list = await db
      .select()
      .from(incidents)
      .where(and(...conditions))
      .orderBy(desc(incidents.occurredAt));

    return list;
  },

  async getIncidentById(incidentId) {
    const [incident] = await db
      .select()
      .from(incidents)
      .where(eq(incidents.id, incidentId))
      .limit(1);
    if (!incident) throw new Error('Incident not found');
    return incident;
  },

  async updateIncidentStatus(incidentId, resolverUserId, data) {
    const now = new Date();
    const [updated] = await db
      .update(incidents)
      .set({
        status: data.status,
        resolutionNotes: data.resolutionNotes || null,
        resolvedBy: resolverUserId,
        resolvedAt: data.status === 'RESOLVED' || data.status === 'DISMISSED' ? now : null,
        updatedAt: now,
      })
      .where(eq(incidents.id, incidentId))
      .returning();

    if (!updated) throw new Error('Incident not found');
    return updated;
  },
};
