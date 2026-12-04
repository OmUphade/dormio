/**
 * @file schemas.js - Shared Zod validation schemas for Dormio
 */

import { z } from 'zod';
import {
  PropertyKind,
  OrgKind,
  UserRole,
  BookingStatus,
  PaymentStatus,
  InvoiceStatus,
  GateStatus,
  FeatureFlag,
  PaymentMethod,
  VerificationMethod,
  DepositLedgerType,
  InvoiceType,
  LateFeeType,
  NoticeCategory,
  AudienceType,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  OutpassStatus,
  ApprovalStatus,
  VisitorStatus,
  NotificationType,
  GateDirection,
  GatePassType,
  GateScanStatus,
  CurfewLateAction,
  CameraStatus,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  ReviewType,
  ReviewStatus,
  ReportTargetType,
  ReportReason,
  ReportStatus,
  ReportExportType,
  ExportFormat,
  AiProvider,
  AiConversationMode,
  AiMessageRole,
  AiActionStatus,
  KnowledgeSourceType,
} from './enums.js';

export const PropertyKindSchema = z.nativeEnum(PropertyKind);
export const OrgKindSchema = z.nativeEnum(OrgKind);
export const UserRoleSchema = z.nativeEnum(UserRole);
export const BookingStatusSchema = z.nativeEnum(BookingStatus);
export const PaymentStatusSchema = z.nativeEnum(PaymentStatus);
export const InvoiceStatusSchema = z.nativeEnum(InvoiceStatus);
export const GateStatusSchema = z.nativeEnum(GateStatus);
export const FeatureFlagSchema = z.nativeEnum(FeatureFlag);

/**
 * Money representation: Strict integer paise (1 INR = 100 paise)
 */
export const MoneyPaiseSchema = z
  .number()
  .int('Money must be an integer in paise')
  .nonnegative('Money cannot be negative');

/**
 * Common pagination query parameters
 */
export const PaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

/**
 * User Schemas
 */
export const CreateUserSchema = z.object({
  email: z.string().email(),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone number format'),
  fullName: z.string().min(2).max(100),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: UserRoleSchema.default(UserRole.SEEKER),
});

export const LoginUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const UserDtoSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  phone: z.string(),
  fullName: z.string(),
  role: UserRoleSchema,
  createdAt: z.date(),
});

/**
 * Organization Schemas
 */
export const CreateOrgSchema = z.object({
  name: z.string().min(2).max(150),
  kind: OrgKindSchema.default(OrgKind.INDIVIDUAL),
  upiId: z
    .string()
    .regex(/^[\w.-]+@[\w.-]+$/, 'Invalid UPI ID format')
    .optional(),
});

export const OrgDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  kind: OrgKindSchema,
  upiId: z.string().nullable().optional(),
  kycStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).default('PENDING'),
  createdAt: z.date(),
});

/**
 * Property Schemas
 */
export const LocationPointSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const CreatePropertySchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().min(2).max(150),
  kind: PropertyKindSchema,
  address: z.object({
    line1: z.string(),
    city: z.string(),
    locality: z.string(),
    state: z.string(),
    pincode: z.string().length(6),
  }),
  location: LocationPointSchema,
  features: z.record(z.string(), z.boolean()).default({}),
});

export const PropertyDtoSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
  name: z.string(),
  kind: PropertyKindSchema,
  address: z.any(),
  features: z.record(z.string(), z.boolean()),
  createdAt: z.date(),
});

/**
 * Public Listing DTO Validator
 * Strictly exposes only non-PII, public-facing fields (ADR-14)
 */
export const ListingPublicDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string().optional(),
  kind: PropertyKindSchema,
  city: z.string(),
  locality: z.string(),
  minRentPaise: MoneyPaiseSchema,
  ratingAvg: z.number().min(0).max(5).default(0),
  ratingCount: z.number().int().nonnegative().default(0),
  verifiedListing: z.boolean().default(false),
  cctvMonitored: z.boolean().default(false),
  publishedAt: z.date().nullable().optional(),
});

export const PublicListingSchema = ListingPublicDtoSchema;

/**
 * Phase 4: Listing Wizard & Details Schemas
 */
export const ListingStatusSchema = z.enum([
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
]);
export const SharingTypeSchema = z.enum(['SINGLE', 'DOUBLE', 'TRIPLE', 'FOUR_PLUS']);
export const GenderPolicySchema = z.enum(['MALE', 'FEMALE', 'COED']);
export const BedStatusSchema = z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']);

export const CreateListingSchema = z.object({
  propertyId: z.string().uuid(),
  title: z.string().min(5).max(120),
  description: z.string().max(2000).optional(),
  genderPolicy: GenderPolicySchema.default('COED'),
  minRentPaise: MoneyPaiseSchema.default(0),
  depositPaise: MoneyPaiseSchema.default(0),
  noticePeriodDays: z.number().int().min(0).max(180).default(30),
});

export const UpdateListingSchema = CreateListingSchema.partial().extend({
  status: ListingStatusSchema.optional(),
  rejectionReason: z.string().optional(),
});

export const CreateRoomSchema = z.object({
  propertyId: z.string().uuid(),
  floorId: z.string().uuid().optional(),
  roomNumber: z.string().min(1).max(20),
  sharingType: SharingTypeSchema.default('DOUBLE'),
  gender: GenderPolicySchema.default('COED'),
  rentMonthlyPaise: MoneyPaiseSchema,
  depositPaise: MoneyPaiseSchema.default(0),
  hasAttachedWashroom: z.boolean().default(false),
  hasAc: z.boolean().default(false),
  hasBalcony: z.boolean().default(false),
  totalBeds: z.number().int().min(1).max(20).default(1),
  availableBeds: z.number().int().min(0).max(20).default(1),
});

export const CreateBedSchema = z.object({
  propertyId: z.string().uuid(),
  roomId: z.string().uuid(),
  bedNumber: z.string().min(1).max(20),
  status: BedStatusSchema.default('AVAILABLE'),
  nextVacantAt: z.string().datetime().optional().nullable(),
});

export const CreateMediaSchema = z.object({
  propertyId: z.string().uuid(),
  listingId: z.string().uuid(),
  url: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  webpUrl: z.string().url().optional(),
  type: z.enum(['IMAGE', 'VIDEO', 'FLOORPLAN']).default('IMAGE'),
  caption: z.string().max(200).optional(),
  sortOrder: z.number().int().default(0),
  isCover: z.boolean().default(false),
});

export const ReorderMediaSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().uuid(),
      sortOrder: z.number().int(),
      isCover: z.boolean().default(false),
    })
  ),
});

export const CreateAmenitySchema = z.object({
  propertyId: z.string().uuid(),
  listingId: z.string().uuid(),
  category: z.enum(['ESSENTIAL', 'ROOM', 'SAFETY', 'LIFESTYLE']).default('ESSENTIAL'),
  name: z.string().min(2).max(50),
  code: z.string().min(2).max(50),
  icon: z.string().optional(),
  isHighlight: z.boolean().default(false),
});

export const CreateRuleSchema = z.object({
  propertyId: z.string().uuid(),
  listingId: z.string().uuid(),
  title: z.string().min(3).max(100),
  description: z.string().max(500).optional(),
  ruleType: z.enum(['HOUSE', 'GATE', 'VISITOR', 'DINING', 'CUSTOM']).default('HOUSE'),
  isStrict: z.boolean().default(false),
});

export const CreateCurfewRuleSchema = z.object({
  propertyId: z.string().uuid(),
  listingId: z.string().uuid(),
  hasCurfew: z.boolean().default(true),
  curfewTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:MM)'),
  entryRestrictions: z.string().max(500).optional(),
  guardianApprovalRequired: z.boolean().default(false),
});

export const CreateNearbyPlaceSchema = z.object({
  propertyId: z.string().uuid(),
  listingId: z.string().uuid(),
  name: z.string().min(2).max(100),
  category: z.enum(['COLLEGE', 'TRANSIT', 'IT_PARK', 'HOSPITAL', 'MARKET']).default('COLLEGE'),
  distanceMeters: z.number().int().nonnegative().default(0),
  walkingMinutes: z.number().int().nonnegative().default(0),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const BulkResidentImportRowSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10).max(15),
  roomNumber: z.string().min(1),
  bedNumber: z.string().min(1).optional(),
  rollNumber: z.string().optional(),
  department: z.string().optional(),
  moveInDate: z.string().optional(),
});

// ==========================================
// Phase 6: Mess Schemas
// ==========================================

export const MealTimingSlotSchema = z.object({
  start: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'HH:MM format required'),
  end: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'HH:MM format required'),
});

export const MessTimingsSchema = z.object({
  breakfast: MealTimingSlotSchema.optional(),
  lunch: MealTimingSlotSchema.optional(),
  snacks: MealTimingSlotSchema.optional(),
  dinner: MealTimingSlotSchema.optional(),
});

export const CreateMessProfileSchema = z.object({
  propertyId: z.string().uuid(),
  cuisineTypes: z.array(z.string()).default([]),
  dietaryType: z.enum(['PURE_VEG', 'VEG_NON_VEG']).default('VEG_NON_VEG'),
  serviceRadiusKm: z.number().positive().default(5.0),
  timings: MessTimingsSchema.default({}),
  hygieneRating: z.number().min(0).max(5).optional(),
  fssaiNumber: z.string().max(30).optional(),
  skipCutoffHours: z.number().int().nonnegative().default(4),
  skipRebateAmountPaise: z.number().int().nonnegative().default(5000),
  features: z.record(z.any()).default({}),
});

export const UpdateMessProfileSchema = CreateMessProfileSchema.partial().omit({ propertyId: true });

export const LinkMessSchema = z.object({
  hostelPropertyId: z.string().uuid(),
  messPropertyId: z.string().uuid().nullable(),
});

export const CreateMessPlanSchema = z.object({
  propertyId: z.string().uuid(),
  name: z.string().min(2).max(100),
  planType: z.enum(['MONTHLY', 'PER_MEAL', 'DAY_PASS', 'TRIAL']).default('MONTHLY'),
  mealsIncluded: z.array(z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'])).min(1),
  mealCount: z.number().int().positive().optional().nullable(),
  pricePaise: z.number().int().nonnegative(),
  description: z.string().max(500).optional(),
  isActive: z.boolean().default(true),
});

export const CreateSubscriptionSchema = z.object({
  propertyId: z.string().uuid().optional(),
  planId: z.string().uuid(),
  startDate: z.string().optional(),
  upiUtr: z.string().min(6).max(30).optional(),
});

export const VerifySubscriptionPaymentSchema = z.object({
  subscriptionId: z.string().uuid(),
  upiUtr: z.string().min(6).max(30),
  amountPaidPaise: z.number().int().positive(),
});

export const CreateCouponTokenSchema = z.object({
  propertyId: z.string().uuid(),
  subscriptionId: z.string().uuid().optional(),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER', 'ANY']).default('ANY'),
  isGuest: z.boolean().default(false),
  quantity: z.number().int().min(1).max(20).default(1),
  expiryHours: z.number().int().min(1).max(720).default(24),
});

export const CreateMealScanSchema = z.object({
  propertyId: z.string().uuid().optional(),
  token: z.string().min(1),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  scanDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD required')
    .optional(),
});

export const CreateMealSkipSchema = z.object({
  propertyId: z.string().uuid(),
  subscriptionId: z.string().uuid().optional(),
  skipDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD required'),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER', 'FULL_DAY']),
});

export const CreateMenuItemSchema = z.object({
  name: z.string().min(2).max(100),
  isVeg: z.boolean().default(true),
  isSpecial: z.boolean().default(false),
  description: z.string().max(200).optional(),
  calories: z.number().int().optional(),
});

export const SaveWeeklyMenuSchema = z.object({
  propertyId: z.string().uuid().optional(),
  menus: z.array(
    z.object({
      dayOfWeek: z.enum([
        'MONDAY',
        'TUESDAY',
        'WEDNESDAY',
        'THURSDAY',
        'FRIDAY',
        'SATURDAY',
        'SUNDAY',
      ]),
      mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
      items: z.array(CreateMenuItemSchema),
    })
  ),
});

export const CreateMessFeedbackSchema = z.object({
  propertyId: z.string().uuid(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  rating: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
  comment: z.string().max(500).optional(),
});

export const CreateMessAnnouncementSchema = z.object({
  propertyId: z.string().uuid(),
  title: z.string().min(3).max(150),
  content: z.string().min(5).max(1000),
  isSpecialMeal: z.boolean().default(false),
});

export const CreateWastageLogSchema = z.object({
  propertyId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  preparedCount: z.number().int().nonnegative(),
  servedCount: z.number().int().nonnegative(),
  wasteKg: z.number().nonnegative(),
  notes: z.string().max(500).optional(),
});

export const GenerateMessInvoiceSchema = z.object({
  subscriptionId: z.string().uuid(),
  billingMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export const PayMessInvoiceSchema = z.object({
  upiUtr: z.string().min(6).max(30),
});

// --- Phase 7: Booking & Stay Lifecycle Schemas ---

export const CreateBookingRequestSchema = z.object({
  propertyId: z.string().uuid(),
  roomId: z.string().uuid(),
  bedId: z.string().uuid().optional(),
  moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  durationMonths: z.number().int().min(1).max(36).default(11),
  idempotencyKey: z.string().min(6).max(100).optional(),
  notes: z.string().max(500).optional(),
});

export const BookingDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'WAITLIST', 'REJECT']),
  rejectionReason: z.string().max(300).optional(),
});

export const SubmitTokenPaymentSchema = z.object({
  upiUtr: z.string().min(6).max(30),
});

export const VerifyTokenPaymentSchema = z.object({
  approved: z.boolean(),
  notes: z.string().max(300).optional(),
});

export const AllotBedSchema = z.object({
  roomId: z.string().uuid(),
  bedId: z.string().uuid(),
  agreementUrl: z.string().optional(),
  idempotencyKey: z.string().min(6).max(100).optional(),
});

export const CheckInChecklistSchema = z.object({
  keysHanded: z.boolean().default(true),
  roomInventoryVerified: z.boolean().default(true),
  cleanlinessAccepted: z.boolean().default(true),
  meterReading: z.string().max(100).optional(),
  conditionNotes: z.string().max(500).optional(),
});

export const StayTransferRequestSchema = z.object({
  targetRoomId: z.string().uuid(),
  targetBedId: z.string().uuid().optional(),
  reason: z.string().min(5).max(300),
});

export const VacateNoticeSchema = z.object({
  vacateDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().min(5).max(300),
});

export const DepositRefundSettlementSchema = z.object({
  deductionsPaise: z.number().int().nonnegative().default(0),
  deductionNotes: z.string().max(300).optional(),
  refundUtr: z.string().min(6).max(30),
});

export const UpdateBookingPoliciesSchema = z.object({
  tokenAmountPaise: z.number().int().positive().optional(),
  noticePeriodDays: z.number().int().positive().optional(),
  lockInPeriodMonths: z.number().int().nonnegative().optional(),
  cancellationRules: z
    .array(
      z.object({
        daysBeforeMoveIn: z.number().int().nonnegative(),
        refundPercentage: z.number().min(0).max(100),
      })
    )
    .optional(),
  checkInRequirements: z.array(z.string()).optional(),
  agreementTemplate: z.string().optional(),
});

/**
 * Phase 8: Rent, Payments & Ledger Schemas
 */
export const PaymentMethodSchema = z.nativeEnum(PaymentMethod);
export const VerificationMethodSchema = z.nativeEnum(VerificationMethod);
export const DepositLedgerTypeSchema = z.nativeEnum(DepositLedgerType);
export const InvoiceTypeSchema = z.nativeEnum(InvoiceType);
export const LateFeeTypeSchema = z.nativeEnum(LateFeeType);

export const CreateFeeStructureSchema = z.object({
  propertyId: z.string().uuid(),
  billingCycleDay: z.number().int().min(1).max(28).default(1),
  dueDayOfMonth: z.number().int().min(1).max(28).default(5),
  gracePeriodDays: z.number().int().min(0).max(30).default(3),
  lateFeeType: LateFeeTypeSchema.default(LateFeeType.FIXED),
  lateFeeAmountPaise: MoneyPaiseSchema.default(10000), // ₹100
  lateFeeDailyPaise: MoneyPaiseSchema.default(5000), // ₹50/day
  lateFeeMaxCapPaise: MoneyPaiseSchema.default(50000), // ₹500
  defaultUtilityPaise: MoneyPaiseSchema.default(0),
  defaultMaintenancePaise: MoneyPaiseSchema.default(0),
});

export const GenerateMonthlyInvoicesSchema = z.object({
  propertyId: z.string().uuid(),
  billingMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Must be YYYY-MM format'),
  dueDate: z.string().optional(),
});

export const CreateInvoiceSchema = z.object({
  propertyId: z.string().uuid(),
  stayId: z.string().uuid().optional(),
  userId: z.string().uuid(),
  roomId: z.string().uuid().optional(),
  bedId: z.string().uuid().optional(),
  type: InvoiceTypeSchema.default(InvoiceType.RENT),
  billingMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Must be YYYY-MM format'),
  baseRentPaise: MoneyPaiseSchema,
  utilityChargesPaise: MoneyPaiseSchema.default(0),
  maintenancePaise: MoneyPaiseSchema.default(0),
  discountPaise: MoneyPaiseSchema.default(0),
  dueDate: z.string(),
  itemizedBreakdown: z.record(z.any()).optional(),
});

export const UpsertPropertyUpiConfigSchema = z.object({
  propertyId: z.string().uuid(),
  upiId: z.string().regex(/^[\w.\-_]{2,256}@[a-zA-Z]{2,64}$/, 'Invalid UPI ID / VPA format'),
  payeeName: z.string().min(2).max(100),
  merchantCode: z.string().optional(),
  accountNumber: z.string().optional(),
  ifsc: z.string().optional(),
});

export const SubmitPaymentUtrSchema = z.object({
  propertyId: z.string().uuid(),
  invoiceId: z.string().uuid(),
  upiUtr: z.string().regex(/^\d{12}$/, 'UTR must be exactly 12 digits'),
  amountPaise: MoneyPaiseSchema,
  payerUpiId: z.string().optional(),
  proofImageUrl: z.string().optional(),
});

export const VerifyPaymentSchema = z.object({
  notes: z.string().max(500).optional(),
});

export const RejectPaymentSchema = z.object({
  reason: z.string().min(3).max(500),
});

export const RecordOfflinePaymentSchema = z.object({
  propertyId: z.string().uuid(),
  invoiceId: z.string().uuid(),
  stayId: z.string().uuid().optional(),
  userId: z.string().uuid(),
  amountPaise: MoneyPaiseSchema,
  paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE']),
  referenceNumber: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
});

export const AddDepositLedgerEntrySchema = z.object({
  propertyId: z.string().uuid(),
  stayId: z.string().uuid(),
  userId: z.string().uuid(),
  entryType: DepositLedgerTypeSchema,
  amountPaise: MoneyPaiseSchema,
  description: z.string().min(3).max(300),
});

export const ImportBankStatementSchema = z.object({
  propertyId: z.string().uuid(),
  csvContent: z.string().min(10, 'CSV content is empty'),
  filename: z.string().default('bank-statement.csv'),
});

/**
 * Phase 9: Communication & Complaints Schemas
 */
export const NoticeCategorySchema = z.nativeEnum(NoticeCategory);
export const AudienceTypeSchema = z.nativeEnum(AudienceType);
export const ComplaintCategorySchema = z.nativeEnum(ComplaintCategory);
export const ComplaintPrioritySchema = z.nativeEnum(ComplaintPriority);
export const ComplaintStatusSchema = z.nativeEnum(ComplaintStatus);
export const OutpassStatusSchema = z.nativeEnum(OutpassStatus);
export const ApprovalStatusSchema = z.nativeEnum(ApprovalStatus);
export const VisitorStatusSchema = z.nativeEnum(VisitorStatus);
export const NotificationTypeSchema = z.nativeEnum(NotificationType);

export const CreateNoticeSchema = z.object({
  propertyId: z.string().uuid(),
  title: z.string().min(3).max(200),
  content: z.string().min(5),
  category: NoticeCategorySchema.default(NoticeCategory.GENERAL),
  audienceType: AudienceTypeSchema.default(AudienceType.ALL),
  targetAudienceId: z.string().optional(),
  isPinned: z.boolean().default(false),
  isEmergency: z.boolean().default(false),
  expiresAt: z.string().optional(),
  attachments: z.array(z.string()).default([]),
  acknowledgmentRequired: z.boolean().default(false),
});

export const AcknowledgeNoticeSchema = z.object({
  noticeId: z.string().uuid(),
});

export const SendNotificationSchema = z.object({
  userId: z.string().uuid(),
  propertyId: z.string().uuid().optional(),
  type: NotificationTypeSchema,
  title: z.string().min(2).max(150),
  message: z.string().min(2).max(500),
  channel: z.enum(['IN_APP', 'EMAIL', 'PUSH']).default('IN_APP'),
  data: z.record(z.any()).optional(),
});

export const UpdateNotificationPreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  emergencyOverride: z.boolean().optional(),
  rentReminders: z.boolean().optional(),
  noticeAlerts: z.boolean().optional(),
  complaintUpdates: z.boolean().optional(),
});

export const CreateEmergencyAlertSchema = z.object({
  propertyId: z.string().uuid(),
  title: z.string().min(3).max(150),
  message: z.string().min(5).max(500),
  severity: z.enum(['HIGH', 'CRITICAL']).default('CRITICAL'),
});

export const CreateComplaintSchema = z.object({
  propertyId: z.string().uuid(),
  stayId: z.string().uuid().optional(),
  category: ComplaintCategorySchema,
  title: z.string().min(3).max(150),
  description: z.string().min(10).max(1000),
  priority: ComplaintPrioritySchema.default(ComplaintPriority.MEDIUM),
  photos: z.array(z.string()).default([]),
});

export const AssignComplaintSchema = z.object({
  assignedToUserId: z.string().uuid(),
  slaHours: z.number().int().positive().default(48),
});

export const UpdateComplaintStatusSchema = z.object({
  status: ComplaintStatusSchema,
  resolutionNotes: z.string().max(1000).optional(),
  resolutionProofPhotos: z.array(z.string()).optional(),
});

export const AddComplaintCommentSchema = z.object({
  comment: z.string().min(1).max(500),
  isInternal: z.boolean().default(false),
});

export const ComplaintFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  feedback: z.string().max(500).optional(),
});

export const ReopenComplaintSchema = z.object({
  reason: z.string().min(5).max(500),
});

export const CreateOutpassRequestSchema = z.object({
  propertyId: z.string().uuid(),
  stayId: z.string().uuid(),
  departureTime: z.string(),
  expectedReturnTime: z.string(),
  destination: z.string().min(3).max(200),
  reason: z.string().min(3).max(300),
  emergencyContactPhone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone number format'),
});

export const OutpassApprovalSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  notes: z.string().max(300).optional(),
});

export const CreateVisitorPreRegistrationSchema = z.object({
  propertyId: z.string().uuid(),
  stayId: z.string().uuid(),
  visitorName: z.string().min(2).max(100),
  visitorPhone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone number format'),
  purpose: z.string().min(3).max(200),
  plannedArrivalTime: z.string(),
  plannedDepartureTime: z.string(),
});

export const UpdateVisitorStatusSchema = z.object({
  status: VisitorStatusSchema,
});

export const GateDirectionSchema = z.nativeEnum(GateDirection);
export const GatePassTypeSchema = z.nativeEnum(GatePassType);
export const GateScanStatusSchema = z.nativeEnum(GateScanStatus);
export const CurfewLateActionSchema = z.nativeEnum(CurfewLateAction);
export const CameraStatusSchema = z.nativeEnum(CameraStatus);
export const IncidentCategorySchema = z.nativeEnum(IncidentCategory);
export const IncidentSeveritySchema = z.nativeEnum(IncidentSeverity);
export const IncidentStatusSchema = z.nativeEnum(IncidentStatus);

export const GateScanRequestSchema = z.object({
  scannedToken: z.string().min(10, 'Invalid pass token'),
  direction: GateDirectionSchema,
  idempotencyKey: z.string().min(8).max(64).optional(),
  notes: z.string().max(255).optional(),
  overrideAllow: z.boolean().default(false),
});

export const GateManualScanRequestSchema = z.object({
  stayId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  roomNumber: z.string().optional(),
  direction: GateDirectionSchema,
  idempotencyKey: z.string().min(8).max(64).optional(),
  notes: z.string().max(255).optional(),
});

export const UpdateCurfewConfigSchema = z.object({
  curfewTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid 24-hr time format HH:MM'),
  morningUnlockTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid 24-hr time format HH:MM')
    .default('06:00'),
  graceMinutes: z.number().int().min(0).max(120).default(15),
  lateAction: CurfewLateActionSchema.default(CurfewLateAction.FLAG_LATE),
  notifyGuardianOnExit: z.boolean().default(true),
  notifyGuardianOnLate: z.boolean().default(true),
  isEnabled: z.boolean().default(true),
});

export const VerifyVisitorPassSchema = z.object({
  passCode: z.string().min(4).max(32),
  direction: GateDirectionSchema.default(GateDirection.ENTRY),
  idempotencyKey: z.string().min(8).max(64).optional(),
});

export const CreateWalkInVisitorSchema = z.object({
  propertyId: z.string().uuid(),
  residentStayId: z.string().uuid().optional(),
  residentUserId: z.string().uuid().optional(),
  visitorName: z.string().min(2).max(100),
  visitorPhone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone number format'),
  purpose: z.string().min(3).max(200),
  idProofType: z.enum(['AADHAAR', 'DRIVING_LICENSE', 'COLLEGE_ID', 'OTHER']).default('OTHER'),
  idPhotoUrl: z.string().url().optional(),
  idempotencyKey: z.string().min(8).max(64).optional(),
});

export const CheckoutVisitorSchema = z.object({
  notes: z.string().max(255).optional(),
});

export const CreateCameraSchema = z.object({
  propertyId: z.string().uuid(),
  name: z.string().min(2).max(100),
  location: z.string().min(2).max(150),
  rtspPath: z.string().min(5).max(255),
  webrtcStreamName: z.string().min(2).max(64),
});

export const UpdateCameraSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  location: z.string().min(2).max(150).optional(),
  rtspPath: z.string().min(5).max(255).optional(),
  webrtcStreamName: z.string().min(2).max(64).optional(),
  isOnline: z.boolean().optional(),
  status: CameraStatusSchema.optional(),
});

export const CreatePairingTokenSchema = z.object({
  propertyId: z.string().uuid(),
});

export const PairEdgeConnectorSchema = z.object({
  token: z.string().min(16),
  connectorVersion: z.string().max(32).default('1.0.0'),
  connectorIp: z.string().ip().optional(),
});

export const CreateIncidentSchema = z.object({
  propertyId: z.string().uuid(),
  title: z.string().min(3).max(150),
  description: z.string().min(10).max(1500),
  category: IncidentCategorySchema,
  severity: IncidentSeveritySchema.default(IncidentSeverity.MEDIUM),
  occurredAt: z.string(),
  location: z.string().max(150).optional(),
  evidenceUrls: z.array(z.string().url()).default([]),
  linkedCameraId: z.string().uuid().optional(),
  linkedGateEventId: z.string().uuid().optional(),
});

export const UpdateIncidentStatusSchema = z.object({
  status: IncidentStatusSchema,
  resolutionNotes: z.string().max(1000).optional(),
});

export const ReviewTypeSchema = z.nativeEnum(ReviewType);
export const ReviewStatusSchema = z.nativeEnum(ReviewStatus);
export const ReportTargetTypeSchema = z.nativeEnum(ReportTargetType);
export const ReportReasonSchema = z.nativeEnum(ReportReason);
export const ReportStatusSchema = z.nativeEnum(ReportStatus);

export const StayRatingDimensionsSchema = z.object({
  cleanliness: z.number().min(1).max(5),
  safety: z.number().min(1).max(5),
  food: z.number().min(1).max(5),
  value: z.number().min(1).max(5),
  owner: z.number().min(1).max(5),
});

export const MessRatingDimensionsSchema = z.object({
  taste: z.number().min(1).max(5),
  hygiene: z.number().min(1).max(5),
  quantity: z.number().min(1).max(5),
  value: z.number().min(1).max(5),
});

export const CreateStayReviewSchema = z.object({
  propertyId: z.string().uuid(),
  bookingId: z.string().uuid().optional(),
  stayId: z.string().uuid().optional(),
  dimensions: StayRatingDimensionsSchema,
  title: z.string().min(3).max(100),
  comment: z.string().min(10).max(1500),
  photos: z.array(z.string().url()).default([]),
});

export const CreateMessReviewSchema = z.object({
  propertyId: z.string().uuid(),
  messSubscriptionId: z.string().uuid(),
  dimensions: MessRatingDimensionsSchema,
  title: z.string().min(3).max(100),
  comment: z.string().min(10).max(1500),
  photos: z.array(z.string().url()).default([]),
});

export const CreateReviewReplySchema = z.object({
  replyText: z.string().min(5).max(1000),
});

export const CreateModerationReportSchema = z.object({
  propertyId: z.string().uuid().optional(),
  targetType: ReportTargetTypeSchema,
  targetId: z.string().min(1),
  reason: ReportReasonSchema,
  details: z.string().min(5).max(1000),
});

export const ResolveModerationReportSchema = z.object({
  status: ReportStatusSchema,
  resolutionNotes: z.string().max(1000).optional(),
  actionTaken: z.enum(['NONE', 'HIDE_CONTENT', 'SUSPEND_LISTING', 'WARN_USER']).default('NONE'),
});

/**
 * Phase 12: Dashboards, Analytics & Report Export Schemas
 */
export const ReportExportTypeSchema = z.nativeEnum(ReportExportType);
export const ExportFormatSchema = z.nativeEnum(ExportFormat);

export const ExportReportQuerySchema = z.object({
  propertyId: z.string().uuid().optional(),
  type: ReportExportTypeSchema,
  format: ExportFormatSchema.default(ExportFormat.CSV),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const GuardianOutpassDecisionSchema = z.object({
  outpassId: z.string().uuid(),
  decision: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().max(500).optional(),
});

/**
 * Phase 13: AI Layer Schemas
 */
export const AiProviderSchema = z.nativeEnum(AiProvider);
export const AiConversationModeSchema = z.nativeEnum(AiConversationMode);
export const AiMessageRoleSchema = z.nativeEnum(AiMessageRole);
export const AiActionStatusSchema = z.nativeEnum(AiActionStatus);
export const KnowledgeSourceTypeSchema = z.nativeEnum(KnowledgeSourceType);

export const AiChatRequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  propertyId: z.string().uuid().optional(),
  mode: AiConversationModeSchema.default(AiConversationMode.RESIDENT_ASSISTANT),
  message: z.string().min(1).max(2000),
  stream: z.boolean().default(false),
});

export const AiConfirmActionSchema = z.object({
  actionId: z.string().uuid(),
  decision: z.enum(['CONFIRM', 'CANCEL']),
  editedParams: z.record(z.any()).optional(),
});

export const AiConciergeQuerySchema = z.object({
  query: z.string().min(2).max(500),
  conversationId: z.string().uuid().optional(),
  compareListingIds: z.array(z.string().uuid()).max(3).optional(),
});

export const AiKnowledgeIngestSchema = z.object({
  propertyId: z.string().uuid(),
  sourceType: KnowledgeSourceTypeSchema,
  sourceId: z.string().max(120).optional(),
  title: z.string().min(2).max(200),
  content: z.string().min(5).max(8000),
  metadata: z.record(z.any()).optional(),
});

export const AiComplaintTriageSchema = z.object({
  propertyId: z.string().uuid(),
  title: z.string().min(3).max(200),
  description: z.string().min(5).max(2000),
});

export const AiListingAssistSchema = z.object({
  propertyId: z.string().uuid().optional(),
  name: z.string().min(2).max(150),
  kind: PropertyKindSchema.default(PropertyKind.PG),
  city: z.string().min(2).max(80),
  locality: z.string().min(2).max(120),
  genderPolicy: z.enum(['MALE', 'FEMALE', 'COED']).default('COED'),
  amenities: z.array(z.string()).default([]),
  rules: z.array(z.string()).default([]),
  sharingTypes: z.array(z.string()).default(['DOUBLE']),
  currentMinRentPaise: MoneyPaiseSchema.optional(),
});

export const AiFeedbackSchema = z.object({
  messageId: z.string().uuid(),
  rating: z.enum(['UP', 'DOWN']),
  reason: z.string().max(500).optional(),
});

/**
 * Phase 14: Web Push (VAPID) Subscription Schema
 */
export const PushSubscribeSchema = z.object({
  propertyId: z.string().uuid().optional(),
  subscription: z.object({
    endpoint: z.string().url(),
    keys: z.object({
      p256dh: z.string().min(10),
      auth: z.string().min(8),
    }),
  }),
  userAgent: z.string().max(300).optional(),
});

/**
 * Phase 15: DPDP Act 2023 Compliance Schemas
 */
export const DpdpConsentPurposeSchema = z.enum([
  'CORE_SERVICE',
  'GUARDIAN_COMMUNICATIONS',
  'AI_ASSISTANT',
  'MARKETING_UPDATES',
]);

export const DpdpConsentUpdateSchema = z.object({
  isMinor: z.boolean().default(false),
  guardianName: z.string().min(2).max(120).optional(),
  guardianPhone: z.string().min(8).max(20).optional(),
  consents: z
    .array(
      z.object({
        purpose: DpdpConsentPurposeSchema,
        granted: z.boolean(),
        policyVersion: z.string().max(32).default('2026-12-v1'),
      })
    )
    .min(1),
});

export const DpdpDeletionRequestSchema = z.object({
  reason: z.string().min(5).max(500),
  confirmPhrase: z.literal('ERASE MY DATA'),
});
