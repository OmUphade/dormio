import { paymentService } from './service.js';

export const paymentController = {
  // 8.1
  async upsertFeeStructure(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const result = await paymentService.upsertFeeStructure(propertyId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getFeeStructure(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.getFeeStructure(propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async createInvoice(req, res, next) {
    try {
      const propertyId = req.body.propertyId;
      const result = await paymentService.createInvoice(propertyId, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async generateMonthlyInvoices(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const { billingMonth, dueDate } = req.body;
      const result = await paymentService.generateMonthlyInvoices(
        propertyId,
        billingMonth,
        dueDate
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getInvoiceById(req, res, next) {
    try {
      const result = await paymentService.getInvoiceById(req.params.id);
      if (!result) {
        return res.status(404).json({ error: 'Invoice not found' });
      }
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getPropertyInvoices(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.getPropertyInvoices(propertyId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUserInvoices(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await paymentService.getUserInvoices(userId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.2
  async upsertUpiConfig(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const result = await paymentService.upsertUpiConfig(propertyId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUpiConfig(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.getUpiConfig(propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getUpiPaymentDetails(req, res, next) {
    try {
      const invoiceId = req.params.invoiceId;
      const propertyId = req.query.propertyId;
      const result = await paymentService.generateUpiPaymentDetails(invoiceId, propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.3
  async submitPaymentUtr(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await paymentService.submitPaymentUtr({
        ...req.body,
        userId,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getVerificationQueue(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.getVerificationQueue(propertyId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async verifyPayment(req, res, next) {
    try {
      const paymentId = req.params.id;
      const staffUserId = req.user.id;
      const result = await paymentService.verifyPayment(paymentId, staffUserId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async rejectPayment(req, res, next) {
    try {
      const paymentId = req.params.id;
      const staffUserId = req.user.id;
      const result = await paymentService.rejectPayment(paymentId, staffUserId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.4
  async recordOfflinePayment(req, res, next) {
    try {
      const recordedByUserId = req.user.id;
      const result = await paymentService.recordOfflinePayment({
        ...req.body,
        recordedByUserId,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.5
  async getReceiptDetails(req, res, next) {
    try {
      const result = await paymentService.getReceiptDetails(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getInvoiceDetails(req, res, next) {
    try {
      const result = await paymentService.getInvoiceDetails(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.6
  async getDuesSummary(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.getDuesSummary(propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getResidentDues(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await paymentService.getResidentDues(userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async dispatchDueReminders(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.dispatchDueReminders(propertyId, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.7
  async applyLateFees(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.applyLateFeesToOverdueInvoices(
        propertyId,
        req.body?.asOfDate
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async addDepositLedgerEntry(req, res, next) {
    try {
      const createdByUserId = req.user.id;
      const result = await paymentService.addDepositLedgerEntry({
        ...req.body,
        createdByUserId,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getDepositLedger(req, res, next) {
    try {
      const { propertyId, stayId } = req.params;
      const result = await paymentService.getDepositLedger(propertyId, stayId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.8
  async importBankStatement(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const importedByUserId = req.user.id;
      const { filename, csvContent } = req.body;
      const result = await paymentService.importBankStatement(
        propertyId,
        importedByUserId,
        filename,
        csvContent
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // 8.9
  async getFinancialSummary(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await paymentService.getFinancialSummary(propertyId, req.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async exportFinancialCsv(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const csv = await paymentService.generateFinancialCsvExport(propertyId, req.query);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="dormio-financial-${propertyId}.csv"`
      );
      res.send(csv);
    } catch (err) {
      next(err);
    }
  },
};
