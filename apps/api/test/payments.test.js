import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { paymentService } from '../src/modules/payments/service.js';
import {
  CreateFeeStructureSchema,
  GenerateMonthlyInvoicesSchema,
  CreateInvoiceSchema,
  UpsertPropertyUpiConfigSchema,
  SubmitPaymentUtrSchema,
  RecordOfflinePaymentSchema,
  AddDepositLedgerEntrySchema,
  ImportBankStatementSchema,
} from '@dormio/shared';

describe('Phase 8: Rent & Payments (UPI-Direct) Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockStayId = '22222222-2222-4222-a222-222222222222';
  const mockUserId = '88888888-8888-4888-a888-888888888888';
  const mockStaffId = '99999999-9999-4999-a999-999999999999';
  const mockInvoiceId = '33333333-3333-4333-a333-333333333333';
  const mockPaymentId = '44444444-4444-4444-a444-444444444444';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // --- Task 8.1: Fee Structures & Recurring Invoices ---
  describe('8.1 Fee Structures & Recurring Rent Invoices', () => {
    it('validates CreateFeeStructureSchema correctly', () => {
      const valid = {
        propertyId: mockPropertyId,
        billingCycleDay: 1,
        dueDayOfMonth: 5,
        gracePeriodDays: 3,
        lateFeeType: 'FIXED',
        lateFeeAmountPaise: 10000,
      };
      expect(CreateFeeStructureSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: 'bad-uuid',
        dueDayOfMonth: 35, // exceeds 28
      };
      expect(CreateFeeStructureSchema.safeParse(invalid).success).toBe(false);
    });

    it('upserts fee structure with defaults', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([]),
          }),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: () => ({
          returning: () =>
            Promise.resolve([
              {
                propertyId: mockPropertyId,
                billingCycleDay: 1,
                dueDayOfMonth: 5,
                gracePeriodDays: 3,
                lateFeeType: 'FIXED',
                lateFeeAmountPaise: 10000,
              },
            ]),
        }),
      });

      const res = await paymentService.upsertFeeStructure(mockPropertyId, {
        dueDayOfMonth: 5,
      });

      expect(res.dueDayOfMonth).toBe(5);
      expect(res.lateFeeAmountPaise).toBe(10000);
    });

    it('generates monthly invoices for active stays and skips duplicates', async () => {
      vi.spyOn(paymentService, 'getFeeStructure').mockResolvedValueOnce({
        propertyId: mockPropertyId,
        dueDayOfMonth: 5,
        defaultUtilityPaise: 50000,
        defaultMaintenancePaise: 20000,
      });

      // Active stay
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            leftJoin: () => ({
              where: () =>
                Promise.resolve([
                  {
                    stay: { id: mockStayId, userId: mockUserId, roomId: 'room-1', bedId: 'bed-1' },
                    booking: { rentMonthlyPaise: 800000 },
                  },
                ]),
            }),
          }),
        })
        // Check existing invoice query
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        });

      vi.spyOn(paymentService, 'createInvoice').mockResolvedValueOnce({
        id: 'new-inv-1',
        invoiceNumber: 'INV-202611-0001',
        baseRentPaise: 800000,
        totalAmountPaise: 870000,
      });

      const result = await paymentService.generateMonthlyInvoices(mockPropertyId, '2026-11');
      expect(result.generatedCount).toBe(1);
      expect(result.skippedCount).toBe(0);
    });
  });

  // --- Task 8.2: Owner UPI Config & QR / Deep Link ---
  describe('8.2 UPI Config & QR / Deep Link Generation', () => {
    it('validates UpsertPropertyUpiConfigSchema rejecting invalid VPA', () => {
      const valid = {
        propertyId: mockPropertyId,
        upiId: 'greenwood.hostel@okhdfcbank',
        payeeName: 'Greenwood Living',
      };
      expect(UpsertPropertyUpiConfigSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: mockPropertyId,
        upiId: 'not-a-valid-vpa-without-at',
        payeeName: 'A',
      };
      expect(UpsertPropertyUpiConfigSchema.safeParse(invalid).success).toBe(false);
    });

    it('generates NPCI compliant upi:// URI and SVG QR code', async () => {
      vi.spyOn(paymentService, 'getInvoiceById').mockResolvedValueOnce({
        id: mockInvoiceId,
        invoiceNumber: 'INV-202611-1001',
        billingMonth: '2026-11',
        balanceAmountPaise: 850000,
        propertyId: mockPropertyId,
      });

      vi.spyOn(paymentService, 'getUpiConfig').mockResolvedValueOnce({
        propertyId: mockPropertyId,
        upiId: 'owner@okhdfcbank',
        payeeName: 'Greenwood Living',
      });

      const result = await paymentService.generateUpiPaymentDetails(mockInvoiceId, mockPropertyId);
      expect(result.upiUri).toContain('upi://pay?pa=owner@okhdfcbank');
      expect(result.upiUri).toContain('am=8500.00');
      expect(result.upiUri).toContain('cu=INR');
      expect(result.qrSvg).toContain('<svg');
      expect(result.amountRupees).toBe(8500);
    });
  });

  // --- Task 8.3: UTR Submission, Verification Queue & Duplicate Protection ---
  describe('8.3 UTR Submission, Staff Verification & Duplicate UTR Protection', () => {
    it('validates SubmitPaymentUtrSchema requiring exactly 12 digits', () => {
      const valid = {
        propertyId: mockPropertyId,
        invoiceId: mockInvoiceId,
        upiUtr: '428819203941',
        amountPaise: 850000,
      };
      expect(SubmitPaymentUtrSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: mockPropertyId,
        invoiceId: mockInvoiceId,
        upiUtr: '12345', // only 5 digits
        amountPaise: 850000,
      };
      expect(SubmitPaymentUtrSchema.safeParse(invalid).success).toBe(false);
    });

    it('rejects duplicate UTR used across the property with 409', async () => {
      vi.spyOn(paymentService, 'getInvoiceById').mockResolvedValueOnce({
        id: mockInvoiceId,
        status: 'ISSUED',
      });

      // Existing payment found with this UTR
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([{ id: 'existing-payment', upiUtr: '428819203941' }]),
          }),
        }),
      });

      await expect(
        paymentService.submitPaymentUtr({
          propertyId: mockPropertyId,
          invoiceId: mockInvoiceId,
          userId: mockUserId,
          upiUtr: '428819203941',
          amountPaise: 850000,
        })
      ).rejects.toThrow(/Duplicate UTR/);
    });

    it('NEVER marks paid on submit: creates payment strictly as PENDING_VERIFICATION', async () => {
      vi.spyOn(paymentService, 'getInvoiceById').mockResolvedValueOnce({
        id: mockInvoiceId,
        status: 'ISSUED',
        stayId: mockStayId,
      });

      // No duplicate in payments
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        })
        // No duplicate in bookings
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => {
          expect(vals.status).toBe('PENDING_VERIFICATION'); // Core rule adherence
          return {
            returning: () =>
              Promise.resolve([{ id: mockPaymentId, status: 'PENDING_VERIFICATION' }]),
          };
        },
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => Promise.resolve([]),
        }),
      });

      const res = await paymentService.submitPaymentUtr({
        propertyId: mockPropertyId,
        invoiceId: mockInvoiceId,
        userId: mockUserId,
        upiUtr: '428819203941',
        amountPaise: 850000,
        proofImageUrl: 'https://minio.dormio.internal/screenshot.png',
      });

      expect(res.status).toBe('PENDING_VERIFICATION');
    });

    it('staff verification transaction marks payment PAID and generates receipt', async () => {
      const mockPayment = {
        id: mockPaymentId,
        propertyId: mockPropertyId,
        invoiceId: mockInvoiceId,
        userId: mockUserId,
        amountPaise: 850000,
        status: 'PENDING_VERIFICATION',
      };

      const mockInvoice = {
        id: mockInvoiceId,
        totalAmountPaise: 850000,
        paidAmountPaise: 0,
        type: 'RENT',
      };

      vi.spyOn(db, 'transaction').mockImplementationOnce(async (callback) => {
        const tx = {
          select: vi
            .fn()
            .mockReturnValueOnce({
              from: () => ({
                where: () => ({
                  limit: () => Promise.resolve([mockPayment]),
                }),
              }),
            })
            .mockReturnValueOnce({
              from: () => ({
                where: () => ({
                  limit: () => Promise.resolve([mockInvoice]),
                }),
              }),
            }),
          update: vi.fn().mockReturnValue({
            set: (vals) => ({
              where: () => ({
                returning: () =>
                  Promise.resolve([
                    {
                      ...vals,
                      id: mockPaymentId,
                    },
                  ]),
              }),
            }),
          }),
        };
        return await callback(tx);
      });

      const res = await paymentService.verifyPayment(mockPaymentId, mockStaffId, {
        notes: 'Verified against HDFC bank statement',
      });

      expect(res.payment.status).toBe('PAID');
      expect(res.payment.verificationMethod).toBe('STAFF_MANUAL');
      expect(res.payment.receiptNumber).toMatch(/^REC-/);
      expect(res.invoice.status).toBe('PAID');
    });
  });

  // --- Task 8.4: Offline Payment Recording ---
  describe('8.4 Offline Payment Recording (Cash/Bank)', () => {
    it('records direct offline cash payment with instant verification and receipt', async () => {
      const mockInvoice = {
        id: mockInvoiceId,
        totalAmountPaise: 850000,
        paidAmountPaise: 0,
        status: 'ISSUED',
        type: 'RENT',
      };

      vi.spyOn(db, 'transaction').mockImplementationOnce(async (callback) => {
        const tx = {
          select: vi.fn().mockReturnValueOnce({
            from: () => ({
              where: () => ({
                limit: () => Promise.resolve([mockInvoice]),
              }),
            }),
          }),
          insert: vi.fn().mockReturnValueOnce({
            values: (vals) => ({
              returning: () =>
                Promise.resolve([
                  {
                    ...vals,
                    id: mockPaymentId,
                  },
                ]),
            }),
          }),
          update: vi.fn().mockReturnValueOnce({
            set: (vals) => ({
              where: () => ({
                returning: () =>
                  Promise.resolve([
                    {
                      ...vals,
                      id: mockInvoiceId,
                    },
                  ]),
              }),
            }),
          }),
        };
        return await callback(tx);
      });

      const res = await paymentService.recordOfflinePayment({
        propertyId: mockPropertyId,
        invoiceId: mockInvoiceId,
        userId: mockUserId,
        amountPaise: 850000,
        paymentMethod: 'CASH',
        notes: 'Handed cash at warden office',
        recordedByUserId: mockStaffId,
      });

      expect(res.payment.status).toBe('PAID');
      expect(res.payment.verificationMethod).toBe('OFFLINE_RECORDING');
      expect(res.payment.paymentMethod).toBe('CASH');
      expect(res.payment.receiptNumber).toMatch(/^REC-OFF-/);
      expect(res.invoice.status).toBe('PAID');
    });
  });

  // --- Task 8.5: Receipts & Invoices ---
  describe('8.5 PDF Receipts & Invoices', () => {
    it('returns structured printable receipt DTO', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          leftJoin: () => ({
            leftJoin: () => ({
              leftJoin: () => ({
                where: () => ({
                  limit: () =>
                    Promise.resolve([
                      {
                        payment: {
                          id: mockPaymentId,
                          receiptNumber: 'REC-202611-001',
                          amountPaise: 850000,
                          paymentMethod: 'UPI',
                          upiUtr: '428819203941',
                          status: 'PAID',
                          verifiedAt: new Date('2026-11-05T10:00:00Z'),
                        },
                        invoice: { invoiceNumber: 'INV-202611-001', billingMonth: '2026-11' },
                        user: { fullName: 'Aarav Patel', email: 'aarav@example.com' },
                        property: {
                          title: 'Greenwood Living',
                          address: 'Viman Nagar',
                          city: 'Pune',
                        },
                      },
                    ]),
                }),
              }),
            }),
          }),
        }),
      });

      const receipt = await paymentService.getReceiptDetails(mockPaymentId);
      expect(receipt.receiptNumber).toBe('REC-202611-001');
      expect(receipt.amountRupees).toBe('8500.00');
      expect(receipt.resident.name).toBe('Aarav Patel');
      expect(receipt.property.title).toBe('Greenwood Living');
    });
  });

  // --- Task 8.6: Dues Dashboard & Reminders (BullMQ) ---
  describe('8.6 Dues Dashboard & Automated Reminders', () => {
    it('aggregates property dues summary and deposit balances', async () => {
      vi.spyOn(db, 'select')
        // Invoices
        .mockReturnValueOnce({
          from: () => ({
            where: () =>
              Promise.resolve([
                { status: 'PAID', paidAmountPaise: 850000, balanceAmountPaise: 0 },
                { status: 'OVERDUE', paidAmountPaise: 0, balanceAmountPaise: 850000 },
                { status: 'PENDING_VERIFICATION', paidAmountPaise: 0, balanceAmountPaise: 850000 },
              ]),
          }),
        })
        // Deposit ledger
        .mockReturnValueOnce({
          from: () => ({
            where: () => Promise.resolve([{ amountPaise: 1500000 }]),
          }),
        });

      const summary = await paymentService.getDuesSummary(mockPropertyId);
      expect(summary.totalCollectedPaise).toBe(850000);
      expect(summary.totalDuesPaise).toBe(1700000);
      expect(summary.overdueCount).toBe(1);
      expect(summary.pendingVerificationCount).toBe(1);
      expect(summary.securityDepositHeldPaise).toBe(1500000);
    });
  });

  // --- Task 8.7: Late-Fee Rules Engine & Deposit Ledger ---
  describe('8.7 Late-Fee Rules Engine & Append-Only Deposit Ledger', () => {
    it('calculates zero late fee within grace period', () => {
      const invoice = {
        dueDate: '2026-11-05T00:00:00Z',
        baseRentPaise: 800000,
      };
      const feeStructure = {
        gracePeriodDays: 3,
        lateFeeType: 'FIXED',
        lateFeeAmountPaise: 10000,
      };

      // Exactly on due date + 2 days (within 3-day grace)
      const asOf = new Date('2026-11-07T12:00:00Z');
      const fee = paymentService.calculateLateFee(invoice, feeStructure, asOf);
      expect(fee).toBe(0);
    });

    it('calculates FIXED late fee after grace period expires', () => {
      const invoice = {
        dueDate: '2026-11-05T00:00:00Z',
        baseRentPaise: 800000,
      };
      const feeStructure = {
        gracePeriodDays: 3,
        lateFeeType: 'FIXED',
        lateFeeAmountPaise: 10000, // ₹100
      };

      // Past grace period (due date + 5 days)
      const asOf = new Date('2026-11-10T12:00:00Z');
      const fee = paymentService.calculateLateFee(invoice, feeStructure, asOf);
      expect(fee).toBe(10000);
    });

    it('calculates DAILY_FIXED late fee with max cap', () => {
      const invoice = {
        dueDate: '2026-11-05T00:00:00Z',
        baseRentPaise: 800000,
      };
      const feeStructure = {
        gracePeriodDays: 3,
        lateFeeType: 'DAILY_FIXED',
        lateFeeDailyPaise: 5000, // ₹50/day
        lateFeeMaxCapPaise: 50000, // ₹500 cap
      };

      // 6 days past grace period (from 2026-11-08T00:00:00Z to 2026-11-14T00:00:00Z): 6 * 50 = ₹300 (30,000 paise)
      const asOf = new Date('2026-11-14T00:00:00Z');
      const fee = paymentService.calculateLateFee(invoice, feeStructure, asOf);
      expect(fee).toBe(30000);
    });

    it('enforces append-only deposit ledger immutability and balance calculations', async () => {
      // 1. Existing balance 15,000
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: () => Promise.resolve([{ balanceAfterPaise: 1500000 }]),
            }),
          }),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => {
          expect(vals.amountPaise).toBe(-200000); // Damage deduction ₹2,000
          expect(vals.balanceAfterPaise).toBe(1300000); // 15,000 - 2,000 = 13,000
          return {
            returning: () => Promise.resolve([vals]),
          };
        },
      });

      const entry = await paymentService.addDepositLedgerEntry({
        propertyId: mockPropertyId,
        stayId: mockStayId,
        userId: mockUserId,
        entryType: 'DEDUCTION_DAMAGE',
        amountPaise: 200000,
        description: 'Broken window latch deduction',
        createdByUserId: mockStaffId,
      });

      expect(entry.balanceAfterPaise).toBe(1300000);
    });
  });

  // --- Task 8.8: Bank-Statement CSV Import & Auto-Match ---
  describe('8.8 Bank-Statement CSV Import & Auto-Match', () => {
    it('validates ImportBankStatementSchema', () => {
      const valid = {
        propertyId: mockPropertyId,
        csvContent: 'Date,Narration,Amount\n2026-11-05,UPI/428819203941/Aarav,8500',
        filename: 'statement.csv',
      };
      expect(ImportBankStatementSchema.safeParse(valid).success).toBe(true);
    });

    it('extracts 12-digit UTR from narration and auto-matches pending payment', async () => {
      const csv = `Date,Narration,Amount\n2026-11-05,UPI/428819203941/Aarav Rent,8500.00\n2026-11-06,Cash Deposit at Branch,5000.00`;

      // Found pending payment with UTR 428819203941
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: mockPaymentId,
                  upiUtr: '428819203941',
                  amountPaise: 850000,
                  invoiceId: mockInvoiceId,
                  status: 'PENDING_VERIFICATION',
                },
              ]),
          }),
        }),
      });

      vi.spyOn(paymentService, 'verifyPayment').mockResolvedValueOnce({
        payment: { id: mockPaymentId, status: 'PAID' },
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => Promise.resolve([]),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'import-rec-1', ...vals }]),
        }),
      });

      const res = await paymentService.importBankStatement(
        mockPropertyId,
        mockStaffId,
        'bank.csv',
        csv
      );

      expect(res.matchedRows).toBe(1);
      expect(res.unmatchedRows).toBe(1);
      expect(res.matched[0].utr).toBe('428819203941');
      expect(res.unmatched[0].reason).toContain('Could not detect 12-digit UTR');
    });
  });

  // --- Task 8.9: Financial Reports & CSV Export ---
  describe('8.9 Financial Reports & CSV Export', () => {
    it('aggregates collections by payment method', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          leftJoin: () => ({
            where: () =>
              Promise.resolve([
                { payment: { amountPaise: 850000, paymentMethod: 'UPI' } },
                { payment: { amountPaise: 500000, paymentMethod: 'CASH' } },
              ]),
          }),
        }),
      });

      vi.spyOn(paymentService, 'getDuesSummary').mockResolvedValueOnce({
        totalDuesPaise: 850000,
      });

      const summary = await paymentService.getFinancialSummary(mockPropertyId);
      expect(summary.totalRevenuePaise).toBe(1350000);
      expect(summary.methods.upiPaise).toBe(850000);
      expect(summary.methods.cashPaise).toBe(500000);
    });

    it('exports financial transactions into formatted RFC-4180 CSV', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          leftJoin: () => ({
            leftJoin: () => ({
              where: () => ({
                orderBy: () =>
                  Promise.resolve([
                    {
                      payment: {
                        createdAt: new Date('2026-11-05T00:00:00Z'),
                        amountPaise: 850000,
                        paymentMethod: 'UPI',
                        upiUtr: '428819203941',
                        status: 'PAID',
                        verificationMethod: 'STAFF_MANUAL',
                        receiptNumber: 'REC-202611-001',
                      },
                      invoice: {
                        invoiceNumber: 'INV-202611-001',
                        billingMonth: '2026-11',
                        type: 'RENT',
                      },
                      user: { fullName: 'Aarav Patel' },
                    },
                  ]),
              }),
            }),
          }),
        }),
      });

      const csv = await paymentService.generateFinancialCsvExport(mockPropertyId);
      expect(csv).toContain('Date,Invoice Number,Billing Month');
      expect(csv).toContain('"INV-202611-001"');
      expect(csv).toContain('"Aarav Patel"');
      expect(csv).toContain('"8500.00"');
      expect(csv).toContain('"428819203941"');
      expect(csv).toContain('"REC-202611-001"');
    });
  });
});
