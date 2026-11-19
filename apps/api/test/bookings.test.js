import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { bookingService } from '../src/modules/bookings/service.js';
import {
  CreateBookingRequestSchema,
  BookingDecisionSchema,
  SubmitTokenPaymentSchema,
  VerifyTokenPaymentSchema,
  AllotBedSchema,
  CheckInChecklistSchema,
  StayTransferRequestSchema,
  VacateNoticeSchema,
  DepositRefundSettlementSchema,
} from '@dormio/shared';

describe('Phase 7: Booking & Stay Lifecycle Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockUserId = '88888888-8888-4888-a888-888888888888';
  const mockRoomId = '33333333-3333-4333-a333-333333333333';
  const mockBedId = '44444444-4444-4444-a444-444444444444';
  const mockStaffId = '99999999-9999-4999-a999-999999999999';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // --- Task 7.1: Booking Request Flow & Idempotency ---
  describe('7.1 Booking Request & Idempotency', () => {
    it('validates CreateBookingRequestSchema correctly', () => {
      const valid = {
        propertyId: mockPropertyId,
        roomId: mockRoomId,
        moveInDate: '2026-12-01',
        durationMonths: 11,
        idempotencyKey: 'IDEMP-BOOK-001',
      };
      expect(CreateBookingRequestSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: 'not-a-uuid',
        moveInDate: 'invalid-date',
      };
      expect(CreateBookingRequestSchema.safeParse(invalid).success).toBe(false);
    });

    it('returns existing booking if idempotencyKey already exists', async () => {
      const existingBooking = {
        id: 'book-001',
        idempotencyKey: 'IDEMP-BOOK-001',
        status: 'REQUESTED',
      };

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([existingBooking]),
          }),
        }),
      });

      const res = await bookingService.createBookingRequest(mockUserId, {
        propertyId: mockPropertyId,
        roomId: mockRoomId,
        moveInDate: '2026-12-01',
        idempotencyKey: 'IDEMP-BOOK-001',
      });

      expect(res.id).toBe('book-001');
    });

    it('creates new booking request when property and room are valid', async () => {
      // 1. Mock idempotency check (none)
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([]),
          }),
        }),
      });

      // 2. Mock property lookup
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([{ id: mockPropertyId, kind: 'PG' }]),
          }),
        }),
      });

      // 3. Mock room lookup
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                { id: mockRoomId, rentMonthlyPaise: 900000, depositPaise: 1800000 },
              ]),
          }),
        }),
      });

      // 4. Mock booking policies lookup
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([{ tokenAmountPaise: 200000 }]),
          }),
        }),
      });

      // 5. Mock insert into bookings
      const mockCreated = {
        id: 'book-new-01',
        propertyId: mockPropertyId,
        userId: mockUserId,
        roomId: mockRoomId,
        moveInDate: '2026-12-01',
        tokenAmountPaise: 200000,
        status: 'REQUESTED',
      };

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: () => ({
          returning: () => Promise.resolve([mockCreated]),
        }),
      });

      const res = await bookingService.createBookingRequest(mockUserId, {
        propertyId: mockPropertyId,
        roomId: mockRoomId,
        moveInDate: '2026-12-01',
        idempotencyKey: 'IDEMP-NEW-999',
      });

      expect(res.id).toBe('book-new-01');
      expect(res.status).toBe('REQUESTED');
      expect(res.tokenAmountPaise).toBe(200000);
    });
  });

  // --- Task 7.2: Owner Decision (Approve / Waitlist / Reject) ---
  describe('7.2 Owner Decision Flow', () => {
    it('validates BookingDecisionSchema correctly', () => {
      expect(BookingDecisionSchema.safeParse({ decision: 'APPROVE' }).success).toBe(true);
      expect(
        BookingDecisionSchema.safeParse({ decision: 'REJECT', rejectionReason: 'No vacancy' })
          .success
      ).toBe(true);
      expect(BookingDecisionSchema.safeParse({ decision: 'INVALID' }).success).toBe(false);
    });

    it('updates booking status to TOKEN_PENDING upon approval', async () => {
      const mockBooking = { id: 'book-01', propertyId: mockPropertyId, status: 'REQUESTED' };

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([mockBooking]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (val) => {
          expect(val.status).toBe('TOKEN_PENDING');
          return {
            where: () => ({
              returning: () => Promise.resolve([{ ...mockBooking, status: 'TOKEN_PENDING' }]),
            }),
          };
        },
      });

      const res = await bookingService.decideBooking(mockPropertyId, 'book-01', mockStaffId, {
        decision: 'APPROVE',
      });

      expect(res.status).toBe('TOKEN_PENDING');
    });

    it('updates booking status to REJECTED with rejection reason', async () => {
      const mockBooking = { id: 'book-01', propertyId: mockPropertyId, status: 'REQUESTED' };

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([mockBooking]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (val) => {
          expect(val.status).toBe('REJECTED');
          expect(val.rejectionReason).toBe('Full for December');
          return {
            where: () => ({
              returning: () =>
                Promise.resolve([
                  { ...mockBooking, status: 'REJECTED', rejectionReason: 'Full for December' },
                ]),
            }),
          };
        },
      });

      const res = await bookingService.decideBooking(mockPropertyId, 'book-01', mockStaffId, {
        decision: 'REJECT',
        rejectionReason: 'Full for December',
      });

      expect(res.status).toBe('REJECTED');
      expect(res.rejectionReason).toBe('Full for December');
    });
  });

  // --- Task 7.3: Token Payment & Staff Verification ---
  describe('7.3 Token Payment through UPI Flow', () => {
    it('submits UTR and prevents duplicate UTR reuse on the same property', async () => {
      const mockBooking = {
        id: 'book-01',
        propertyId: mockPropertyId,
        userId: mockUserId,
        status: 'TOKEN_PENDING',
      };

      // 1. Mock booking lookup
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([mockBooking]),
          }),
        }),
      });

      // 2. Mock duplicate UTR check (another booking already used this UTR)
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([{ id: 'other-book-id', upiUtr: 'UTR12345678' }]),
          }),
        }),
      });

      await expect(
        bookingService.submitTokenPayment(mockUserId, 'book-01', { upiUtr: 'UTR12345678' })
      ).rejects.toThrow(/already been submitted/i);
    });

    it('operator verifies token payment and confirms booking', async () => {
      const mockBooking = {
        id: 'book-01',
        propertyId: mockPropertyId,
        status: 'TOKEN_PAID',
        upiUtr: 'UTR99887766',
        details: {},
      };

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([mockBooking]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (val) => {
          expect(val.status).toBe('CONFIRMED');
          return {
            where: () => ({
              returning: () => Promise.resolve([{ ...mockBooking, status: 'CONFIRMED' }]),
            }),
          };
        },
      });

      const verified = await bookingService.verifyTokenPayment(
        mockPropertyId,
        'book-01',
        mockStaffId,
        { approved: true, notes: 'UTR confirmed with bank statement' }
      );

      expect(verified.status).toBe('CONFIRMED');
    });
  });

  // --- Task 7.4: Bed Allotment & Agreement PDF ---
  describe('7.4 Bed Allotment & Agreement PDF', () => {
    it('allots bed in transaction and decrements room available beds', async () => {
      const mockBooking = {
        id: 'book-01',
        propertyId: mockPropertyId,
        userId: mockUserId,
        status: 'CONFIRMED',
      };

      const mockBed = {
        id: mockBedId,
        roomId: mockRoomId,
        bedNumber: 'B-101',
        status: 'AVAILABLE',
      };

      const mockRoom = {
        id: mockRoomId,
        availableBeds: 2,
      };

      // Mock transaction execution
      vi.spyOn(db, 'transaction').mockImplementation(async (callback) => {
        const tx = {
          select: vi.fn(),
          update: vi
            .fn()
            .mockReturnValue({ set: () => ({ where: vi.fn().mockResolvedValue([]) }) }),
          insert: vi.fn().mockReturnValue({
            values: () => ({
              returning: () =>
                Promise.resolve([
                  {
                    id: 'stay-01',
                    propertyId: mockPropertyId,
                    userId: mockUserId,
                    bookingId: 'book-01',
                    roomId: mockRoomId,
                    bedId: mockBedId,
                    status: 'PENDING_CHECKIN',
                    agreementUrl: '/docs/agreements/AGR-test.pdf',
                  },
                ]),
            }),
          }),
        };

        // tx.select returns booking, bed, room, existingStay
        tx.select
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => Promise.resolve([mockBooking]) }) }),
          })
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => Promise.resolve([mockBed]) }) }),
          })
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => Promise.resolve([mockRoom]) }) }),
          })
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => Promise.resolve([]) }) }),
          });

        return callback(tx);
      });

      const stay = await bookingService.allotBed(mockPropertyId, 'book-01', mockStaffId, {
        roomId: mockRoomId,
        bedId: mockBedId,
      });

      expect(stay.id).toBe('stay-01');
      expect(stay.status).toBe('PENDING_CHECKIN');
      expect(stay.agreementUrl).toContain('.pdf');
    });
  });

  // --- Task 7.5: Check-in Checklist & Resident Activation ---
  describe('7.5 Check-in Checklist & Resident Activation', () => {
    it('activates stay and records resident check-in checklist', async () => {
      const mockStay = {
        id: 'stay-01',
        propertyId: mockPropertyId,
        userId: mockUserId,
        status: 'PENDING_CHECKIN',
      };

      vi.spyOn(db, 'transaction').mockImplementation(async (callback) => {
        const tx = {
          select: vi.fn(),
          update: vi.fn().mockReturnValue({
            set: () => ({
              where: () => ({
                returning: () =>
                  Promise.resolve([{ ...mockStay, status: 'ACTIVE', checkInDate: new Date() }]),
              }),
            }),
          }),
          insert: vi.fn().mockReturnValue({ values: vi.fn().mockResolvedValue([]) }),
        };

        tx.select
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => Promise.resolve([mockStay]) }) }),
          })
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => Promise.resolve([]) }) }),
          });

        return callback(tx);
      });

      const checklist = {
        keysHanded: true,
        roomInventoryVerified: true,
        cleanlinessAccepted: true,
        meterReading: '1240 kWh',
      };

      const checkedIn = await bookingService.checkInResident(
        mockPropertyId,
        'stay-01',
        mockStaffId,
        checklist
      );

      expect(checkedIn.status).toBe('ACTIVE');
    });
  });

  // --- Task 7.6: Stay Hub Telemetry & Gate QR Token ---
  describe('7.6 My Stay Hub Telemetry', () => {
    it('retrieves stay hub data with digital gate pass token', async () => {
      const mockRow = {
        stay: { id: 'stay-01', status: 'ACTIVE' },
        booking: { id: 'book-01', moveInDate: '2026-12-01' },
        property: {
          id: mockPropertyId,
          name: 'Greenwood PG',
          address: { city: 'Pune' },
          linkedMessPropertyId: null,
        },
        room: { id: mockRoomId, roomNumber: '204' },
        bed: { id: mockBedId, bedNumber: 'A' },
      };

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          innerJoin: () => ({
            innerJoin: () => ({
              leftJoin: () => ({
                leftJoin: () => ({
                  where: () => ({
                    orderBy: () => ({
                      limit: () => Promise.resolve([mockRow]),
                    }),
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      const hub = await bookingService.getStayHub(mockUserId, mockPropertyId);
      expect(hub).toBeDefined();
      expect(hub.property.name).toBe('Greenwood PG');
      expect(hub.room.roomNumber).toBe('204');
      expect(hub.gateQrToken).toContain('GATE-');
    });
  });

  // --- Task 7.7: Vacate & Deposit Refund Workflow ---
  describe('7.7 Vacate, Notice & Deposit Settlement', () => {
    it('records vacate notice from resident', async () => {
      const mockStay = { id: 'stay-01', userId: mockUserId, status: 'ACTIVE' };

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({ limit: () => Promise.resolve([mockStay]) }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (val) => {
          expect(val.status).toBe('NOTICE_SERVED');
          expect(val.vacateReason).toBe('Relocating to another city');
          return {
            where: () => ({
              returning: () =>
                Promise.resolve([
                  {
                    ...mockStay,
                    status: 'NOTICE_SERVED',
                    vacateReason: 'Relocating to another city',
                  },
                ]),
            }),
          };
        },
      });

      const res = await bookingService.submitVacateNotice(mockUserId, 'stay-01', {
        vacateDate: '2026-12-31',
        reason: 'Relocating to another city',
      });

      expect(res.status).toBe('NOTICE_SERVED');
    });

    it('settles vacate, frees bed, and refunds deposit minus deductions', async () => {
      const mockStay = {
        id: 'stay-01',
        propertyId: mockPropertyId,
        roomId: mockRoomId,
        bedId: mockBedId,
        status: 'NOTICE_SERVED',
      };

      vi.spyOn(db, 'transaction').mockImplementation(async (callback) => {
        const tx = {
          select: vi.fn(),
          update: vi.fn(),
        };

        // tx.select returns stay, room
        tx.select
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => Promise.resolve([mockStay]) }) }),
          })
          .mockReturnValueOnce({
            from: () => ({
              where: () => ({
                limit: () =>
                  Promise.resolve([{ id: mockRoomId, depositPaise: 1000000, availableBeds: 1 }]),
              }),
            }),
          });

        tx.update
          .mockReturnValueOnce({ set: () => ({ where: vi.fn().mockResolvedValue([]) }) }) // room
          .mockReturnValueOnce({ set: () => ({ where: vi.fn().mockResolvedValue([]) }) }) // bed
          .mockReturnValueOnce({
            set: (val) => {
              expect(val.depositRefundAmountPaise).toBe(850000); // 1000000 - 150000 = 850000
              expect(val.depositRefundStatus).toBe('SETTLED');
              return {
                where: () => ({
                  returning: () =>
                    Promise.resolve([
                      {
                        ...mockStay,
                        status: 'VACATED',
                        depositRefundAmountPaise: 850000,
                        depositRefundStatus: 'SETTLED',
                      },
                    ]),
                }),
              };
            },
          });

        return callback(tx);
      });

      const settled = await bookingService.vacateAndRefund(mockPropertyId, 'stay-01', mockStaffId, {
        deductionsPaise: 150000,
        deductionNotes: 'Deep cleaning charge',
        refundUtr: 'REFUND-UTR-999',
      });

      expect(settled.status).toBe('VACATED');
      expect(settled.depositRefundAmountPaise).toBe(850000);
      expect(settled.depositRefundStatus).toBe('SETTLED');
    });
  });

  // --- Task 7.8: Cancellation Policy & Refund Calculation ---
  describe('7.8 Cancellation Policies & Rules Engine', () => {
    it('calculates 100% refund when cancelled > 7 days before move-in', async () => {
      // Future moveInDate in 10 days
      const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

      const mockBooking = {
        id: 'book-cancel-01',
        propertyId: mockPropertyId,
        userId: mockUserId,
        moveInDate: futureDate,
        tokenAmountPaise: 200000,
        status: 'TOKEN_PAID',
        details: {},
      };

      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({ limit: () => Promise.resolve([mockBooking]) }),
          }),
        })
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  {
                    cancellationRules: [
                      { daysBeforeMoveIn: 7, refundPercentage: 100 },
                      { daysBeforeMoveIn: 3, refundPercentage: 50 },
                      { daysBeforeMoveIn: 0, refundPercentage: 0 },
                    ],
                  },
                ]),
            }),
          }),
        });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (val) => ({
          where: () => ({
            returning: () => Promise.resolve([{ ...mockBooking, ...val }]),
          }),
        }),
      });

      const res = await bookingService.cancelBooking(mockUserId, 'book-cancel-01');
      expect(res.refundPercentage).toBe(100);
      expect(res.refundPaise).toBe(200000);
      expect(res.booking.status).toBe('CANCELLED');
    });
  });

  // --- Task 7.9: Booking History & Rebook ---
  describe('7.9 History, Rebook & Isolation', () => {
    it('retrieves user booking history', async () => {
      const mockHistory = [
        {
          booking: { id: 'b1', status: 'CONFIRMED' },
          property: { id: mockPropertyId, name: 'Campus PG' },
          room: { roomNumber: '101' },
        },
      ];

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          innerJoin: () => ({
            leftJoin: () => ({
              where: () => ({
                orderBy: () => Promise.resolve(mockHistory),
              }),
            }),
          }),
        }),
      });

      const res = await bookingService.getMyBookings(mockUserId);
      expect(res).toHaveLength(1);
      expect(res[0].property.name).toBe('Campus PG');
    });

    it('creates rebook request copying room and property from past booking', async () => {
      const pastBooking = {
        id: 'past-b-01',
        propertyId: mockPropertyId,
        roomId: mockRoomId,
        userId: mockUserId,
        durationMonths: 6,
      };

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({ limit: () => Promise.resolve([pastBooking]) }),
        }),
      });

      const mockRebooked = {
        id: 'rebooked-01',
        propertyId: mockPropertyId,
        roomId: mockRoomId,
        userId: mockUserId,
        moveInDate: '2027-01-01',
        status: 'REQUESTED',
      };

      vi.spyOn(bookingService, 'createBookingRequest').mockResolvedValueOnce(mockRebooked);

      const res = await bookingService.rebook(mockUserId, 'past-b-01', '2027-01-01');
      expect(res.id).toBe('rebooked-01');
      expect(res.status).toBe('REQUESTED');
    });
  });
});
