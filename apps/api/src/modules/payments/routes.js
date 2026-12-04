import { Router } from 'express';
import { paymentController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { scope } from '../../middleware/scope.js';
import { policies } from '../../middleware/policies.js';
import { validate } from '../../middleware/validate.js';
import {
  CreateFeeStructureSchema,
  GenerateMonthlyInvoicesSchema,
  CreateInvoiceSchema,
  UpsertPropertyUpiConfigSchema,
  SubmitPaymentUtrSchema,
  VerifyPaymentSchema,
  RejectPaymentSchema,
  RecordOfflinePaymentSchema,
  AddDepositLedgerEntrySchema,
  ImportBankStatementSchema,
} from '@dormio/shared';

const router = Router();

// --- 8.1 Fee Structures & Invoices ---
router.post(
  '/fee-structure/:propertyId',
  requireAuth,
  validate(CreateFeeStructureSchema),
  (req, res, next) => paymentController.upsertFeeStructure(req, res, next)
);

router.get('/fee-structure/:propertyId', requireAuth, (req, res, next) =>
  paymentController.getFeeStructure(req, res, next)
);

router.post(
  '/invoices/generate',
  requireAuth,
  validate(GenerateMonthlyInvoicesSchema),
  (req, res, next) => paymentController.generateMonthlyInvoices(req, res, next)
);

router.post('/invoices/create', requireAuth, validate(CreateInvoiceSchema), (req, res, next) =>
  paymentController.createInvoice(req, res, next)
);

router.get('/invoices/my-invoices', requireAuth, (req, res, next) =>
  paymentController.getUserInvoices(req, res, next)
);

router.get('/invoices/:id', requireAuth, (req, res, next) =>
  paymentController.getInvoiceById(req, res, next)
);

router.get('/invoices/:id/pdf', requireAuth, (req, res, next) =>
  paymentController.getInvoiceDetails(req, res, next)
);

router.get('/properties/:propertyId/invoices', requireAuth, (req, res, next) =>
  paymentController.getPropertyInvoices(req, res, next)
);

// --- 8.2 UPI Config & QR / Deep Link ---
router.post(
  '/upi-config/:propertyId',
  requireAuth,
  validate(UpsertPropertyUpiConfigSchema),
  (req, res, next) => paymentController.upsertUpiConfig(req, res, next)
);

router.get('/upi-config/:propertyId', requireAuth, (req, res, next) =>
  paymentController.getUpiConfig(req, res, next)
);

router.get('/invoices/:invoiceId/upi-details', requireAuth, (req, res, next) =>
  paymentController.getUpiPaymentDetails(req, res, next)
);

// --- 8.3 UTR Submission, Staff Verification Queue ---
router.post('/submit-utr', requireAuth, validate(SubmitPaymentUtrSchema), (req, res, next) =>
  paymentController.submitPaymentUtr(req, res, next)
);

router.get(
  '/verification-queue/:propertyId',
  requireAuth,
  scope,
  policies('update', 'Payment'),
  (req, res, next) => paymentController.getVerificationQueue(req, res, next)
);

router.post(
  '/:id/verify',
  requireAuth,
  scope,
  policies('update', 'Payment'),
  validate(VerifyPaymentSchema),
  (req, res, next) => paymentController.verifyPayment(req, res, next)
);

router.post(
  '/:id/reject',
  requireAuth,
  scope,
  policies('update', 'Payment'),
  validate(RejectPaymentSchema),
  (req, res, next) => paymentController.rejectPayment(req, res, next)
);

// --- 8.4 Offline Payments ---
router.post(
  '/record-offline',
  requireAuth,
  scope,
  policies('update', 'Payment'),
  validate(RecordOfflinePaymentSchema),
  (req, res, next) => paymentController.recordOfflinePayment(req, res, next)
);

// --- 8.5 Receipts ---
router.get('/:id/receipt', requireAuth, (req, res, next) =>
  paymentController.getReceiptDetails(req, res, next)
);

// --- 8.6 Dues Dashboard & Reminders ---
router.get('/dues-summary/:propertyId', requireAuth, (req, res, next) =>
  paymentController.getDuesSummary(req, res, next)
);

router.get('/resident-dues', requireAuth, (req, res, next) =>
  paymentController.getResidentDues(req, res, next)
);

router.post('/reminders/dispatch/:propertyId', requireAuth, (req, res, next) =>
  paymentController.dispatchDueReminders(req, res, next)
);

// --- 8.7 Late-Fee Rules & Deposit Ledger ---
router.post('/late-fees/apply/:propertyId', requireAuth, (req, res, next) =>
  paymentController.applyLateFees(req, res, next)
);

router.post(
  '/deposit-ledger',
  requireAuth,
  validate(AddDepositLedgerEntrySchema),
  (req, res, next) => paymentController.addDepositLedgerEntry(req, res, next)
);

router.get('/deposit-ledger/:propertyId/:stayId', requireAuth, (req, res, next) =>
  paymentController.getDepositLedger(req, res, next)
);

// --- 8.8 Bank Statement Import & Auto-Match ---
router.post(
  '/bank-statement/import',
  requireAuth,
  validate(ImportBankStatementSchema),
  (req, res, next) => paymentController.importBankStatement(req, res, next)
);

// --- 8.9 Financial Reports & CSV Export ---
router.get('/reports/summary/:propertyId', requireAuth, (req, res, next) =>
  paymentController.getFinancialSummary(req, res, next)
);

router.get('/reports/export-csv/:propertyId', requireAuth, (req, res, next) =>
  paymentController.exportFinancialCsv(req, res, next)
);

export const paymentRoutes = router;
