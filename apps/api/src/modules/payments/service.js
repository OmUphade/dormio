import { db } from '../../infra/db.js';
import {
  feeStructures,
  propertyUpiConfigs,
  rentInvoices,
  payments,
  depositLedger,
  bankStatementImports,
  stays,
  users,
  properties,
  bookings,
} from '../../db/schema/index.js';
import { eq, and, sql, desc, or } from 'drizzle-orm';
import QRCode from 'qrcode';
import { scheduleDueReminder } from './reminderQueue.js';

export const paymentService = {
  // ==========================================
  // Task 8.1: Fee Structures & Recurring Invoices
  // ==========================================

  async upsertFeeStructure(propertyId, data) {
    const existing = await db
      .select()
      .from(feeStructures)
      .where(eq(feeStructures.propertyId, propertyId))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(feeStructures)
        .set({
          billingCycleDay: data.billingCycleDay ?? existing[0].billingCycleDay,
          dueDayOfMonth: data.dueDayOfMonth ?? existing[0].dueDayOfMonth,
          gracePeriodDays: data.gracePeriodDays ?? existing[0].gracePeriodDays,
          lateFeeType: data.lateFeeType ?? existing[0].lateFeeType,
          lateFeeAmountPaise: data.lateFeeAmountPaise ?? existing[0].lateFeeAmountPaise,
          lateFeeDailyPaise: data.lateFeeDailyPaise ?? existing[0].lateFeeDailyPaise,
          lateFeeMaxCapPaise: data.lateFeeMaxCapPaise ?? existing[0].lateFeeMaxCapPaise,
          defaultUtilityPaise: data.defaultUtilityPaise ?? existing[0].defaultUtilityPaise,
          defaultMaintenancePaise:
            data.defaultMaintenancePaise ?? existing[0].defaultMaintenancePaise,
          updatedAt: new Date(),
        })
        .where(eq(feeStructures.propertyId, propertyId))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(feeStructures)
      .values({
        propertyId,
        billingCycleDay: data.billingCycleDay ?? 1,
        dueDayOfMonth: data.dueDayOfMonth ?? 5,
        gracePeriodDays: data.gracePeriodDays ?? 3,
        lateFeeType: data.lateFeeType ?? 'FIXED',
        lateFeeAmountPaise: data.lateFeeAmountPaise ?? 10000,
        lateFeeDailyPaise: data.lateFeeDailyPaise ?? 5000,
        lateFeeMaxCapPaise: data.lateFeeMaxCapPaise ?? 50000,
        defaultUtilityPaise: data.defaultUtilityPaise ?? 0,
        defaultMaintenancePaise: data.defaultMaintenancePaise ?? 0,
      })
      .returning();
    return created;
  },

  async getFeeStructure(propertyId) {
    const [structure] = await db
      .select()
      .from(feeStructures)
      .where(eq(feeStructures.propertyId, propertyId))
      .limit(1);

    if (!structure) {
      return {
        propertyId,
        billingCycleDay: 1,
        dueDayOfMonth: 5,
        gracePeriodDays: 3,
        lateFeeType: 'FIXED',
        lateFeeAmountPaise: 10000,
        lateFeeDailyPaise: 5000,
        lateFeeMaxCapPaise: 50000,
        defaultUtilityPaise: 0,
        defaultMaintenancePaise: 0,
      };
    }
    return structure;
  },

  async createInvoice(propertyId, data) {
    const invoiceNumber = `INV-${data.billingMonth.replace('-', '')}-${Date.now().toString().slice(-6)}`;
    const baseRent = data.baseRentPaise || 0;
    const utility = data.utilityChargesPaise || 0;
    const maintenance = data.maintenancePaise || 0;
    const discount = data.discountPaise || 0;
    const totalAmount = baseRent + utility + maintenance - discount;

    const [created] = await db
      .insert(rentInvoices)
      .values({
        propertyId,
        stayId: data.stayId || null,
        userId: data.userId,
        roomId: data.roomId || null,
        bedId: data.bedId || null,
        invoiceNumber,
        billingMonth: data.billingMonth,
        type: data.type || 'RENT',
        status: 'ISSUED',
        baseRentPaise: baseRent,
        utilityChargesPaise: utility,
        maintenancePaise: maintenance,
        discountPaise: discount,
        totalAmountPaise: totalAmount,
        paidAmountPaise: 0,
        balanceAmountPaise: totalAmount,
        dueDate: new Date(data.dueDate),
        itemizedBreakdown: data.itemizedBreakdown || {
          baseRentPaise: baseRent,
          utilityChargesPaise: utility,
          maintenancePaise: maintenance,
          discountPaise: discount,
        },
      })
      .returning();

    return created;
  },

  async generateMonthlyInvoices(propertyId, billingMonth, customDueDate) {
    const feeConfig = await this.getFeeStructure(propertyId);

    // Fetch all ACTIVE stays for this property
    const activeStays = await db
      .select({
        stay: stays,
        booking: bookings,
      })
      .from(stays)
      .leftJoin(bookings, eq(stays.bookingId, bookings.id))
      .where(and(eq(stays.propertyId, propertyId), eq(stays.status, 'ACTIVE')));

    const generated = [];
    const skipped = [];

    // Calculate default due date based on feeConfig.dueDayOfMonth for billingMonth
    let dueDate = customDueDate ? new Date(customDueDate) : null;
    if (!dueDate) {
      const [year, month] = billingMonth.split('-').map(Number);
      dueDate = new Date(Date.UTC(year, month - 1, feeConfig.dueDayOfMonth, 23, 59, 59));
    }

    for (const item of activeStays) {
      const stay = item.stay;
      const booking = item.booking;

      // Check if an invoice already exists for this stay and billingMonth
      const existing = await db
        .select()
        .from(rentInvoices)
        .where(
          and(
            eq(rentInvoices.stayId, stay.id),
            eq(rentInvoices.billingMonth, billingMonth),
            eq(rentInvoices.type, 'RENT')
          )
        )
        .limit(1);

      if (existing.length > 0) {
        skipped.push({ stayId: stay.id, reason: 'Invoice already exists for this month' });
        continue;
      }

      const rentAmount = booking?.rentMonthlyPaise || 850000; // default ₹8,500 if unset
      const invoice = await this.createInvoice(propertyId, {
        stayId: stay.id,
        userId: stay.userId,
        roomId: stay.roomId,
        bedId: stay.bedId,
        billingMonth,
        type: 'RENT',
        baseRentPaise: rentAmount,
        utilityChargesPaise: feeConfig.defaultUtilityPaise,
        maintenancePaise: feeConfig.defaultMaintenancePaise,
        dueDate: dueDate.toISOString(),
      });

      generated.push(invoice);
    }

    return {
      billingMonth,
      totalActiveStays: activeStays.length,
      generatedCount: generated.length,
      skippedCount: skipped.length,
      invoices: generated,
      skipped,
    };
  },

  async getInvoiceById(invoiceId) {
    const [invoice] = await db
      .select()
      .from(rentInvoices)
      .where(eq(rentInvoices.id, invoiceId))
      .limit(1);
    return invoice || null;
  },

  async getPropertyInvoices(propertyId, { billingMonth, status, limit = 50, cursor } = {}) {
    const conditions = [eq(rentInvoices.propertyId, propertyId)];
    if (billingMonth) conditions.push(eq(rentInvoices.billingMonth, billingMonth));
    if (status) conditions.push(eq(rentInvoices.status, status));

    const rows = await db
      .select()
      .from(rentInvoices)
      .where(and(...conditions))
      .orderBy(desc(rentInvoices.createdAt))
      .limit(limit);

    return rows;
  },

  async getUserInvoices(userId, { status, limit = 20 } = {}) {
    const conditions = [eq(rentInvoices.userId, userId)];
    if (status) conditions.push(eq(rentInvoices.status, status));

    const rows = await db
      .select()
      .from(rentInvoices)
      .where(and(...conditions))
      .orderBy(desc(rentInvoices.createdAt))
      .limit(limit);

    return rows;
  },

  // ==========================================
  // Task 8.2: Owner UPI Config & QR / Deep Link
  // ==========================================

  async upsertUpiConfig(propertyId, data) {
    const existing = await db
      .select()
      .from(propertyUpiConfigs)
      .where(eq(propertyUpiConfigs.propertyId, propertyId))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(propertyUpiConfigs)
        .set({
          upiId: data.upiId ?? existing[0].upiId,
          payeeName: data.payeeName ?? existing[0].payeeName,
          merchantCode: data.merchantCode ?? existing[0].merchantCode,
          accountNumber: data.accountNumber ?? existing[0].accountNumber,
          ifsc: data.ifsc ?? existing[0].ifsc,
          isVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(propertyUpiConfigs.propertyId, propertyId))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(propertyUpiConfigs)
      .values({
        propertyId,
        upiId: data.upiId,
        payeeName: data.payeeName,
        merchantCode: data.merchantCode || null,
        accountNumber: data.accountNumber || null,
        ifsc: data.ifsc || null,
        isVerified: true,
      })
      .returning();
    return created;
  },

  async getUpiConfig(propertyId) {
    const [config] = await db
      .select()
      .from(propertyUpiConfigs)
      .where(eq(propertyUpiConfigs.propertyId, propertyId))
      .limit(1);

    if (!config) {
      // Fallback default VPA
      return {
        propertyId,
        upiId: 'dormio.property@upi',
        payeeName: 'Dormio Property Manager',
        merchantCode: '5499',
        isVerified: false,
      };
    }
    return config;
  },

  async generateUpiPaymentDetails(invoiceId, propertyId) {
    const invoice = await this.getInvoiceById(invoiceId);
    if (!invoice) {
      throw new Error('Invoice not found');
    }

    const upiConfig = await this.getUpiConfig(propertyId || invoice.propertyId);
    const amountRupees = (invoice.balanceAmountPaise / 100).toFixed(2);
    const note = `Rent ${invoice.billingMonth} ${invoice.invoiceNumber}`;

    // Standard NPCI UPI URI specification
    const upiUri = `upi://pay?pa=${upiConfig.upiId}&pn=${encodeURIComponent(
      upiConfig.payeeName
    )}&am=${amountRupees}&cu=INR&tn=${encodeURIComponent(note)}`;

    // Generate lightweight SVG QR code
    let qrSvg = '';
    try {
      qrSvg = await QRCode.toString(upiUri, { type: 'svg', margin: 1 });
    } catch {
      qrSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="10" y="50">QR Code</text></svg>`;
    }

    return {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      billingMonth: invoice.billingMonth,
      amountPaise: invoice.balanceAmountPaise,
      amountRupees: parseFloat(amountRupees),
      upiId: upiConfig.upiId,
      payeeName: upiConfig.payeeName,
      upiUri,
      qrSvg,
      note,
    };
  },

  // ==========================================
  // Task 8.3: UTR Submission, Staff Verification & Duplicate UTR Protection
  // ==========================================

  async submitPaymentUtr({
    propertyId,
    invoiceId,
    userId,
    upiUtr,
    amountPaise,
    payerUpiId,
    proofImageUrl,
  }) {
    const invoice = await this.getInvoiceById(invoiceId);
    if (!invoice) {
      const err = new Error('Invoice not found');
      err.status = 404;
      throw err;
    }

    if (invoice.status === 'PAID') {
      const err = new Error('Invoice has already been marked as PAID');
      err.status = 400;
      throw err;
    }

    // Duplicate UTR check across property in payments table
    const existingPayment = await db
      .select()
      .from(payments)
      .where(and(eq(payments.propertyId, propertyId), eq(payments.upiUtr, upiUtr)))
      .limit(1);

    if (existingPayment.length > 0) {
      const err = new Error(
        `Duplicate UTR reference: ${upiUtr} has already been recorded for this property.`
      );
      err.status = 409;
      throw err;
    }

    // Duplicate UTR check in bookings table for this property
    const existingBooking = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.propertyId, propertyId), eq(bookings.upiUtr, upiUtr)))
      .limit(1);

    if (existingBooking.length > 0) {
      const err = new Error(
        `Duplicate UTR reference: ${upiUtr} has already been used for a booking token.`
      );
      err.status = 409;
      throw err;
    }

    // NON-NEGOTIABLE CORE INSTRUCTION:
    // "NEVER mark a payment paid from a screenshot or resident claim alone."
    // Status is strictly set to PENDING_VERIFICATION until staff verification or bank-statement match.
    const [newPayment] = await db
      .insert(payments)
      .values({
        propertyId,
        invoiceId,
        stayId: invoice.stayId,
        userId,
        amountPaise,
        paymentMethod: 'UPI',
        upiUtr,
        payerUpiId: payerUpiId || null,
        proofImageUrl: proofImageUrl || null,
        status: 'PENDING_VERIFICATION',
      })
      .returning();

    // Transition invoice status to PENDING_VERIFICATION
    await db
      .update(rentInvoices)
      .set({
        status: 'PENDING_VERIFICATION',
        updatedAt: new Date(),
      })
      .where(eq(rentInvoices.id, invoiceId));

    return newPayment;
  },

  async getVerificationQueue(propertyId, { limit = 50 } = {}) {
    const queue = await db
      .select({
        payment: payments,
        invoice: rentInvoices,
        user: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
        },
      })
      .from(payments)
      .leftJoin(rentInvoices, eq(payments.invoiceId, rentInvoices.id))
      .leftJoin(users, eq(payments.userId, users.id))
      .where(and(eq(payments.propertyId, propertyId), eq(payments.status, 'PENDING_VERIFICATION')))
      .orderBy(desc(payments.createdAt))
      .limit(limit);

    return queue;
  },

  async verifyPayment(paymentId, staffUserId, { notes } = {}) {
    return await db.transaction(async (tx) => {
      const [payment] = await tx.select().from(payments).where(eq(payments.id, paymentId)).limit(1);

      if (!payment) {
        const err = new Error('Payment record not found');
        err.status = 404;
        throw err;
      }

      if (payment.status === 'PAID') {
        const err = new Error('Payment has already been verified and marked as PAID');
        err.status = 400;
        throw err;
      }

      const receiptNumber = `REC-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
      const receiptUrl = `/api/v1/payments/${paymentId}/receipt`;

      // 1. Mark payment as PAID
      const [updatedPayment] = await tx
        .update(payments)
        .set({
          status: 'PAID',
          verifiedByUserId: staffUserId,
          verifiedAt: new Date(),
          verificationMethod: 'STAFF_MANUAL',
          receiptNumber,
          receiptUrl,
          notes: notes || payment.notes,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, paymentId))
        .returning();

      // 2. Update linked invoice
      let updatedInvoice = null;
      if (payment.invoiceId) {
        const [invoice] = await tx
          .select()
          .from(rentInvoices)
          .where(eq(rentInvoices.id, payment.invoiceId))
          .limit(1);

        if (invoice) {
          const newPaidAmount = (invoice.paidAmountPaise || 0) + payment.amountPaise;
          const newBalance = Math.max(0, invoice.totalAmountPaise - newPaidAmount);
          const invoiceStatus = newBalance <= 0 ? 'PAID' : 'PARTIALLY_PAID';

          const [inv] = await tx
            .update(rentInvoices)
            .set({
              paidAmountPaise: newPaidAmount,
              balanceAmountPaise: newBalance,
              status: invoiceStatus,
              paidAt: newBalance <= 0 ? new Date() : invoice.paidAt,
              updatedAt: new Date(),
            })
            .where(eq(rentInvoices.id, payment.invoiceId))
            .returning();
          updatedInvoice = inv;

          // If this was a DEPOSIT invoice, record into depositLedger
          if (invoice.type === 'DEPOSIT' && invoice.stayId) {
            await this.addDepositLedgerEntry(
              {
                propertyId: payment.propertyId,
                stayId: invoice.stayId,
                userId: payment.userId,
                entryType: 'DEPOSIT_COLLECTED',
                amountPaise: payment.amountPaise,
                description: `Deposit collected via verified payment ${receiptNumber}`,
                referenceId: payment.id,
                createdByUserId: staffUserId,
              },
              tx
            );
          }
        }
      }

      return {
        payment: updatedPayment,
        invoice: updatedInvoice,
      };
    });
  },

  async rejectPayment(paymentId, staffUserId, { reason }) {
    const [payment] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);

    if (!payment) {
      const err = new Error('Payment not found');
      err.status = 404;
      throw err;
    }

    const [rejected] = await db
      .update(payments)
      .set({
        status: 'REJECTED',
        rejectionReason: reason,
        verifiedByUserId: staffUserId,
        verifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(payments.id, paymentId))
      .returning();

    // Revert invoice back to ISSUED or OVERDUE
    if (payment.invoiceId) {
      const [invoice] = await db
        .select()
        .from(rentInvoices)
        .where(eq(rentInvoices.id, payment.invoiceId))
        .limit(1);

      if (invoice) {
        const isOverdue = new Date() > new Date(invoice.dueDate);
        await db
          .update(rentInvoices)
          .set({
            status: isOverdue ? 'OVERDUE' : 'ISSUED',
            updatedAt: new Date(),
          })
          .where(eq(rentInvoices.id, payment.invoiceId));
      }
    }

    return rejected;
  },

  // ==========================================
  // Task 8.4: Offline Payment Recording (Cash/Bank)
  // ==========================================

  async recordOfflinePayment({
    propertyId,
    invoiceId,
    stayId,
    userId,
    amountPaise,
    paymentMethod,
    referenceNumber,
    notes,
    recordedByUserId,
  }) {
    return await db.transaction(async (tx) => {
      const [invoice] = await tx
        .select()
        .from(rentInvoices)
        .where(eq(rentInvoices.id, invoiceId))
        .limit(1);

      if (!invoice) {
        const err = new Error('Invoice not found');
        err.status = 404;
        throw err;
      }

      if (invoice.status === 'PAID') {
        const err = new Error('Invoice has already been marked as PAID');
        err.status = 400;
        throw err;
      }

      const receiptNumber = `REC-OFF-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
      const receiptUrl = `/api/v1/payments/receipts/${receiptNumber}`;

      // Insert verified offline payment
      const [offlinePayment] = await tx
        .insert(payments)
        .values({
          propertyId,
          invoiceId,
          stayId: stayId || invoice.stayId,
          userId,
          amountPaise,
          paymentMethod,
          upiUtr: referenceNumber || null,
          status: 'PAID',
          verifiedByUserId: recordedByUserId,
          verifiedAt: new Date(),
          verificationMethod: 'OFFLINE_RECORDING',
          receiptNumber,
          receiptUrl,
          notes: notes || `Direct ${paymentMethod} payment recorded by staff`,
        })
        .returning();

      // Update invoice
      const newPaidAmount = (invoice.paidAmountPaise || 0) + amountPaise;
      const newBalance = Math.max(0, invoice.totalAmountPaise - newPaidAmount);
      const invoiceStatus = newBalance <= 0 ? 'PAID' : 'PARTIALLY_PAID';

      const [updatedInvoice] = await tx
        .update(rentInvoices)
        .set({
          paidAmountPaise: newPaidAmount,
          balanceAmountPaise: newBalance,
          status: invoiceStatus,
          paidAt: newBalance <= 0 ? new Date() : invoice.paidAt,
          updatedAt: new Date(),
        })
        .where(eq(rentInvoices.id, invoiceId))
        .returning();

      // If deposit invoice, record in deposit ledger
      if (invoice.type === 'DEPOSIT' && (stayId || invoice.stayId)) {
        await this.addDepositLedgerEntry(
          {
            propertyId,
            stayId: stayId || invoice.stayId,
            userId,
            entryType: 'DEPOSIT_COLLECTED',
            amountPaise,
            description: `Offline deposit recorded via ${paymentMethod} (${receiptNumber})`,
            referenceId: offlinePayment.id,
            createdByUserId: recordedByUserId,
          },
          tx
        );
      }

      return {
        payment: offlinePayment,
        invoice: updatedInvoice,
      };
    });
  },

  // ==========================================
  // Task 8.5: Receipts & Invoice Downloads
  // ==========================================

  async getReceiptDetails(paymentId) {
    const [result] = await db
      .select({
        payment: payments,
        invoice: rentInvoices,
        user: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
        },
        property: {
          id: properties.id,
          title: properties.title,
          city: properties.city,
          locality: properties.locality,
          address: properties.address,
        },
      })
      .from(payments)
      .leftJoin(rentInvoices, eq(payments.invoiceId, rentInvoices.id))
      .leftJoin(users, eq(payments.userId, users.id))
      .leftJoin(properties, eq(payments.propertyId, properties.id))
      .where(eq(payments.id, paymentId))
      .limit(1);

    if (!result) {
      const err = new Error('Receipt not found');
      err.status = 404;
      throw err;
    }

    const { payment, invoice, user, property } = result;

    return {
      receiptNumber: payment.receiptNumber || `REC-${payment.id.slice(0, 8)}`,
      receiptDate: payment.verifiedAt || payment.createdAt,
      status: payment.status,
      paymentMethod: payment.paymentMethod,
      upiUtr: payment.upiUtr,
      amountPaise: payment.amountPaise,
      amountRupees: (payment.amountPaise / 100).toFixed(2),
      verificationMethod: payment.verificationMethod || 'STAFF_MANUAL',
      property: {
        title: property?.title || 'Dormio Property',
        address: `${property?.address || ''}, ${property?.locality || ''}, ${property?.city || ''}`,
      },
      resident: {
        name: user?.fullName || 'Resident',
        email: user?.email,
        phone: user?.phone,
      },
      invoice: invoice
        ? {
            invoiceNumber: invoice.invoiceNumber,
            billingMonth: invoice.billingMonth,
            type: invoice.type,
            breakdown: invoice.itemizedBreakdown,
          }
        : null,
      notes: payment.notes,
    };
  },

  async getInvoiceDetails(invoiceId) {
    const [result] = await db
      .select({
        invoice: rentInvoices,
        user: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
        },
        property: {
          id: properties.id,
          title: properties.title,
          city: properties.city,
          locality: properties.locality,
          address: properties.address,
        },
      })
      .from(rentInvoices)
      .leftJoin(users, eq(rentInvoices.userId, users.id))
      .leftJoin(properties, eq(rentInvoices.propertyId, properties.id))
      .where(eq(rentInvoices.id, invoiceId))
      .limit(1);

    if (!result) {
      const err = new Error('Invoice not found');
      err.status = 404;
      throw err;
    }

    const { invoice, user, property } = result;

    return {
      invoiceNumber: invoice.invoiceNumber,
      billingMonth: invoice.billingMonth,
      type: invoice.type,
      status: invoice.status,
      dueDate: invoice.dueDate,
      baseRentPaise: invoice.baseRentPaise,
      utilityChargesPaise: invoice.utilityChargesPaise,
      maintenancePaise: invoice.maintenancePaise,
      lateFeePaise: invoice.lateFeePaise,
      discountPaise: invoice.discountPaise,
      totalAmountPaise: invoice.totalAmountPaise,
      totalAmountRupees: (invoice.totalAmountPaise / 100).toFixed(2),
      paidAmountPaise: invoice.paidAmountPaise,
      balanceAmountPaise: invoice.balanceAmountPaise,
      balanceAmountRupees: (invoice.balanceAmountPaise / 100).toFixed(2),
      itemizedBreakdown: invoice.itemizedBreakdown,
      property: {
        title: property?.title,
        address: `${property?.address || ''}, ${property?.locality || ''}, ${property?.city || ''}`,
      },
      resident: {
        name: user?.fullName,
        email: user?.email,
      },
    };
  },

  // ==========================================
  // Task 8.6: Dues Dashboard & Reminders (BullMQ)
  // ==========================================

  async getDuesSummary(propertyId) {
    const propertyInvoices = await db
      .select()
      .from(rentInvoices)
      .where(eq(rentInvoices.propertyId, propertyId));

    let totalDuesPaise = 0;
    let totalCollectedPaise = 0;
    let overdueCount = 0;
    let pendingVerificationCount = 0;

    for (const inv of propertyInvoices) {
      totalCollectedPaise += inv.paidAmountPaise || 0;
      if (inv.status !== 'PAID' && inv.status !== 'CANCELLED') {
        totalDuesPaise += inv.balanceAmountPaise || 0;
      }
      if (inv.status === 'OVERDUE') {
        overdueCount++;
      }
      if (inv.status === 'PENDING_VERIFICATION') {
        pendingVerificationCount++;
      }
    }

    // Security deposit total held
    const depositEntries = await db
      .select()
      .from(depositLedger)
      .where(eq(depositLedger.propertyId, propertyId));

    let securityDepositHeldPaise = 0;
    for (const entry of depositEntries) {
      securityDepositHeldPaise += entry.amountPaise;
    }

    return {
      propertyId,
      totalDuesPaise,
      totalDuesRupees: (totalDuesPaise / 100).toFixed(2),
      totalCollectedPaise,
      totalCollectedRupees: (totalCollectedPaise / 100).toFixed(2),
      overdueCount,
      pendingVerificationCount,
      securityDepositHeldPaise: Math.max(0, securityDepositHeldPaise),
      securityDepositHeldRupees: (Math.max(0, securityDepositHeldPaise) / 100).toFixed(2),
      totalInvoicesCount: propertyInvoices.length,
    };
  },

  async getResidentDues(userId) {
    const residentInvoices = await db
      .select()
      .from(rentInvoices)
      .where(eq(rentInvoices.userId, userId))
      .orderBy(desc(rentInvoices.dueDate));

    const activeInvoice =
      residentInvoices.find(
        (i) =>
          i.status === 'ISSUED' || i.status === 'OVERDUE' || i.status === 'PENDING_VERIFICATION'
      ) || null;

    let totalBalanceDuePaise = 0;
    for (const inv of residentInvoices) {
      if (inv.status !== 'PAID' && inv.status !== 'CANCELLED') {
        totalBalanceDuePaise += inv.balanceAmountPaise;
      }
    }

    // Get deposit ledger for resident
    const residentDeposits = await db
      .select()
      .from(depositLedger)
      .where(eq(depositLedger.userId, userId));

    let depositHeldPaise = 0;
    for (const d of residentDeposits) {
      depositHeldPaise += d.amountPaise;
    }

    // Get recent payments
    const recentPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.userId, userId))
      .orderBy(desc(payments.createdAt))
      .limit(5);

    return {
      userId,
      activeInvoice,
      totalBalanceDuePaise,
      totalBalanceDueRupees: (totalBalanceDuePaise / 100).toFixed(2),
      depositHeldPaise: Math.max(0, depositHeldPaise),
      depositHeldRupees: (Math.max(0, depositHeldPaise) / 100).toFixed(2),
      invoices: residentInvoices,
      recentPayments,
    };
  },

  async dispatchDueReminders(propertyId, { asOfDate = new Date() } = {}) {
    const now = new Date(asOfDate);
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    // Invoices that are ISSUED and due within 3 days or already overdue
    const unpaidInvoices = await db
      .select({
        invoice: rentInvoices,
        user: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
        },
      })
      .from(rentInvoices)
      .leftJoin(users, eq(rentInvoices.userId, users.id))
      .where(
        and(
          eq(rentInvoices.propertyId, propertyId),
          or(eq(rentInvoices.status, 'ISSUED'), eq(rentInvoices.status, 'OVERDUE'))
        )
      );

    const scheduled = [];
    for (const row of unpaidInvoices) {
      const inv = row.invoice;
      const dueDate = new Date(inv.dueDate);

      if (dueDate <= threeDaysLater) {
        const isOverdue = dueDate < now;
        const jobData = {
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
          userId: row.user?.id,
          userName: row.user?.fullName,
          userEmail: row.user?.email,
          amountPaise: inv.balanceAmountPaise,
          dueDate: inv.dueDate,
          type: isOverdue ? 'OVERDUE_ALERT' : 'UPCOMING_DUE_REMINDER',
        };

        const job = await scheduleDueReminder(jobData);
        scheduled.push({ invoiceId: inv.id, job });
      }
    }

    return {
      propertyId,
      dispatchedCount: scheduled.length,
      scheduled,
    };
  },

  // ==========================================
  // Task 8.7: Late-Fee Rules Engine & Deposit Ledger
  // ==========================================

  calculateLateFee(invoice, feeStructure, asOfDate = new Date()) {
    const dueDate = new Date(invoice.dueDate);
    const graceCutoff = new Date(
      dueDate.getTime() + (feeStructure.gracePeriodDays || 0) * 24 * 60 * 60 * 1000
    );
    const current = new Date(asOfDate);

    // If within grace period or before due date, no late fee
    if (current <= graceCutoff) {
      return 0;
    }

    const diffMs = current.getTime() - graceCutoff.getTime();
    const overdueDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    if (feeStructure.lateFeeType === 'DAILY_FIXED') {
      const fee = overdueDays * (feeStructure.lateFeeDailyPaise || 5000);
      return Math.min(feeStructure.lateFeeMaxCapPaise || 50000, fee);
    }

    if (feeStructure.lateFeeType === 'PERCENTAGE_DAILY') {
      // 0.1% per day of base rent
      const dailyPercentPaise = Math.round(invoice.baseRentPaise * 0.001 * overdueDays);
      return Math.min(feeStructure.lateFeeMaxCapPaise || 50000, dailyPercentPaise);
    }

    // Default: FIXED fee
    return feeStructure.lateFeeAmountPaise || 10000;
  },

  async applyLateFeesToOverdueInvoices(propertyId, asOfDate = new Date()) {
    const feeConfig = await this.getFeeStructure(propertyId);
    const invoices = await db
      .select()
      .from(rentInvoices)
      .where(
        and(
          eq(rentInvoices.propertyId, propertyId),
          or(eq(rentInvoices.status, 'ISSUED'), eq(rentInvoices.status, 'OVERDUE'))
        )
      );

    const updated = [];
    for (const inv of invoices) {
      const lateFeePaise = this.calculateLateFee(inv, feeConfig, asOfDate);

      if (lateFeePaise > 0 && lateFeePaise !== inv.lateFeePaise) {
        const totalAmount =
          inv.baseRentPaise +
          inv.utilityChargesPaise +
          inv.maintenancePaise +
          lateFeePaise -
          inv.discountPaise;
        const balance = Math.max(0, totalAmount - inv.paidAmountPaise);

        const [upd] = await db
          .update(rentInvoices)
          .set({
            lateFeePaise,
            totalAmountPaise: totalAmount,
            balanceAmountPaise: balance,
            status: 'OVERDUE',
            updatedAt: new Date(),
          })
          .where(eq(rentInvoices.id, inv.id))
          .returning();
        updated.push(upd);
      }
    }

    return {
      propertyId,
      updatedCount: updated.length,
      updatedInvoices: updated,
    };
  },

  async addDepositLedgerEntry(
    {
      propertyId,
      stayId,
      userId,
      entryType,
      amountPaise,
      description,
      referenceId,
      createdByUserId,
    },
    customTx = null
  ) {
    const executor = customTx || db;

    // Fetch latest balance for this stay
    const [latest] = await executor
      .select({ balanceAfterPaise: depositLedger.balanceAfterPaise })
      .from(depositLedger)
      .where(and(eq(depositLedger.propertyId, propertyId), eq(depositLedger.stayId, stayId)))
      .orderBy(desc(depositLedger.createdAt))
      .limit(1);

    const prevBalance = latest ? latest.balanceAfterPaise : 0;
    let newBalance = prevBalance;
    const absAmount = Math.abs(amountPaise);

    if (entryType === 'DEPOSIT_COLLECTED') {
      newBalance = prevBalance + absAmount;
    } else {
      // DEDUCTION_DAMAGE, DEDUCTION_UNPAID_RENT, REFUND_TRANSFER, REFUND_SETTLED
      newBalance = Math.max(0, prevBalance - absAmount);
    }

    const [entry] = await executor
      .insert(depositLedger)
      .values({
        propertyId,
        stayId,
        userId,
        entryType,
        amountPaise: entryType === 'DEPOSIT_COLLECTED' ? absAmount : -absAmount,
        balanceAfterPaise: newBalance,
        referenceId: referenceId || null,
        description,
        createdByUserId: createdByUserId || null,
      })
      .returning();

    return entry;
  },

  async getDepositLedger(propertyId, stayId) {
    const entries = await db
      .select()
      .from(depositLedger)
      .where(and(eq(depositLedger.propertyId, propertyId), eq(depositLedger.stayId, stayId)))
      .orderBy(desc(depositLedger.createdAt));

    const currentBalance = entries.length > 0 ? entries[0].balanceAfterPaise : 0;

    return {
      propertyId,
      stayId,
      currentBalancePaise: currentBalance,
      currentBalanceRupees: (currentBalance / 100).toFixed(2),
      entries,
    };
  },

  // ==========================================
  // Task 8.8: Bank-Statement CSV Import & Auto-Match
  // ==========================================

  async importBankStatement(propertyId, importedByUserId, filename, csvContent) {
    const lines = csvContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      const err = new Error('CSV file has no data rows');
      err.status = 400;
      throw err;
    }

    const header = lines[0].toLowerCase();
    const rows = lines.slice(1);

    const matched = [];
    const unmatched = [];

    for (const row of rows) {
      const cols = row.split(',').map((c) => c.replace(/^["']|["']$/g, '').trim());
      if (cols.length < 3) continue;

      const dateStr = cols[0];
      const narration = cols[1];
      const amountRaw = cols[2];

      const amountVal = parseFloat(amountRaw.replace(/[^0-9.]/g, ''));
      if (isNaN(amountVal) || amountVal <= 0) continue;
      const amountPaise = Math.round(amountVal * 100);

      // Extract 12-digit UTR from narration (e.g. "UPI/432112345678/..." or pure 12 digits)
      const utrMatch = narration.match(/\b(\d{12})\b/);
      const utr = utrMatch ? utrMatch[1] : null;

      if (utr) {
        // Look for pending payment with this UTR in this property
        const [pendingPayment] = await db
          .select()
          .from(payments)
          .where(
            and(
              eq(payments.propertyId, propertyId),
              eq(payments.upiUtr, utr),
              eq(payments.status, 'PENDING_VERIFICATION')
            )
          )
          .limit(1);

        if (pendingPayment) {
          // Auto-match verified via bank statement!
          const verified = await this.verifyPayment(pendingPayment.id, importedByUserId, {
            notes: `Auto-matched via bank statement import (${filename})`,
          });

          // Update verification method to BANK_STATEMENT_AUTO
          await db
            .update(payments)
            .set({ verificationMethod: 'BANK_STATEMENT_AUTO' })
            .where(eq(payments.id, pendingPayment.id));

          matched.push({
            date: dateStr,
            narration,
            utr,
            amountPaise,
            paymentId: pendingPayment.id,
            invoiceId: pendingPayment.invoiceId,
            status: 'MATCHED_AND_VERIFIED',
          });
          continue;
        }
      }

      unmatched.push({
        date: dateStr,
        narration,
        utr: utr || null,
        amountPaise,
        reason: utr
          ? 'No pending payment found with this UTR'
          : 'Could not detect 12-digit UTR in narration',
      });
    }

    const [importRecord] = await db
      .insert(bankStatementImports)
      .values({
        propertyId,
        importedByUserId,
        filename,
        totalRows: matched.length + unmatched.length,
        matchedRows: matched.length,
        unmatchedRows: unmatched.length,
        rawDetails: { matched, unmatched },
      })
      .returning();

    return {
      importId: importRecord.id,
      filename,
      totalRows: matched.length + unmatched.length,
      matchedRows: matched.length,
      unmatchedRows: unmatched.length,
      matched,
      unmatched,
    };
  },

  // ==========================================
  // Task 8.9: Financial Reports & CSV Export
  // ==========================================

  async getFinancialSummary(propertyId, { startDate, endDate } = {}) {
    const verifiedPayments = await db
      .select({
        payment: payments,
        invoice: rentInvoices,
      })
      .from(payments)
      .leftJoin(rentInvoices, eq(payments.invoiceId, rentInvoices.id))
      .where(and(eq(payments.propertyId, propertyId), eq(payments.status, 'PAID')));

    let totalRevenuePaise = 0;
    const methodBreakdown = {
      UPI: 0,
      CASH: 0,
      BANK_TRANSFER: 0,
      CHEQUE: 0,
    };

    for (const item of verifiedPayments) {
      const p = item.payment;
      totalRevenuePaise += p.amountPaise;
      const method = p.paymentMethod || 'UPI';
      if (methodBreakdown[method] !== undefined) {
        methodBreakdown[method] += p.amountPaise;
      }
    }

    const duesSummary = await this.getDuesSummary(propertyId);

    return {
      propertyId,
      totalRevenuePaise,
      totalRevenueRupees: (totalRevenuePaise / 100).toFixed(2),
      methods: {
        upiPaise: methodBreakdown.UPI,
        cashPaise: methodBreakdown.CASH,
        bankTransferPaise: methodBreakdown.BANK_TRANSFER,
        chequePaise: methodBreakdown.CHEQUE,
      },
      duesSummary,
      verifiedTransactionsCount: verifiedPayments.length,
    };
  },

  async generateFinancialCsvExport(propertyId, { startDate, endDate } = {}) {
    const rows = await db
      .select({
        payment: payments,
        invoice: rentInvoices,
        user: users,
      })
      .from(payments)
      .leftJoin(rentInvoices, eq(payments.invoiceId, rentInvoices.id))
      .leftJoin(users, eq(payments.userId, users.id))
      .where(eq(payments.propertyId, propertyId))
      .orderBy(desc(payments.createdAt));

    const csvHeaders = [
      'Date',
      'Invoice Number',
      'Billing Month',
      'Type',
      'Resident Name',
      'Amount (INR)',
      'Payment Method',
      'UTR Reference',
      'Payment Status',
      'Verification Method',
      'Receipt Number',
    ];

    const lines = [csvHeaders.join(',')];

    for (const r of rows) {
      const p = r.payment;
      const inv = r.invoice;
      const u = r.user;

      const dateStr = p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : '';
      const amountInr = (p.amountPaise / 100).toFixed(2);

      const line = [
        `"${dateStr}"`,
        `"${inv?.invoiceNumber || 'N/A'}"`,
        `"${inv?.billingMonth || 'N/A'}"`,
        `"${inv?.type || 'RENT'}"`,
        `"${u?.fullName || 'Resident'}"`,
        `"${amountInr}"`,
        `"${p.paymentMethod}"`,
        `"${p.upiUtr || ''}"`,
        `"${p.status}"`,
        `"${p.verificationMethod || ''}"`,
        `"${p.receiptNumber || ''}"`,
      ].join(',');

      lines.push(line);
    }

    return lines.join('\n');
  },
};
