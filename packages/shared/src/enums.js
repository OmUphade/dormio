/**
 * @file enums.js - Shared system enumerations for Dormio
 */

export const PropertyKind = {
  HOSTEL: 'HOSTEL',
  PG: 'PG',
  MESS: 'MESS',
};

export const OrgKind = {
  INDIVIDUAL: 'INDIVIDUAL',
  BUSINESS: 'BUSINESS',
  INSTITUTION: 'INSTITUTION',
};

export const PlatformRole = {
  ADMIN: 'ADMIN',
  MODERATOR: 'MODERATOR',
};

export const OrgRole = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
};

export const PropertyRole = {
  OWNER: 'OWNER',
  MANAGER: 'MANAGER',
  ACCOUNTANT: 'ACCOUNTANT',
  WARDEN: 'WARDEN',
  GUARD: 'GUARD',
  MESS_MANAGER: 'MESS_MANAGER',
  MAINTENANCE: 'MAINTENANCE',
  RESIDENT: 'RESIDENT',
  SUBSCRIBER: 'SUBSCRIBER',
  GUARDIAN: 'GUARDIAN',
};

export const KycStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
};

export const UserRole = {
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
  ORG_OWNER: 'ORG_OWNER',
  PROPERTY_MANAGER: 'PROPERTY_MANAGER',
  WARDEN: 'WARDEN',
  GUARD: 'GUARD',
  RESIDENT: 'RESIDENT',
  SEEKER: 'SEEKER',
  GUARDIAN: 'GUARDIAN',
};

export const BookingStatus = {
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
};

export const PaymentStatus = {
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  PAID: 'PAID',
  REJECTED: 'REJECTED',
  REFUNDED: 'REFUNDED',
};

export const InvoiceStatus = {
  DRAFT: 'DRAFT',
  UNPAID: 'UNPAID',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  CANCELLED: 'CANCELLED',
};

export const GateStatus = {
  ALLOWED: 'ALLOWED',
  LATE: 'LATE',
  BLOCKED: 'BLOCKED',
};

export const FeatureFlag = {
  MESS_LINK: 'mess_link',
  CCTV: 'cctv',
  VISITORS: 'visitors',
  OUTPASS: 'outpass',
  REVIEWS: 'reviews',
};

export const ListingStatus = {
  DRAFT: 'DRAFT',
  PENDING_REVIEW: 'PENDING_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

export const SharingType = {
  SINGLE: 'SINGLE',
  DOUBLE: 'DOUBLE',
  TRIPLE: 'TRIPLE',
  FOUR_PLUS: 'FOUR_PLUS',
};

export const GenderPolicy = {
  MALE: 'MALE',
  FEMALE: 'FEMALE',
  COED: 'COED',
};

export const BedStatus = {
  AVAILABLE: 'AVAILABLE',
  OCCUPIED: 'OCCUPIED',
  RESERVED: 'RESERVED',
  MAINTENANCE: 'MAINTENANCE',
};

export const MediaType = {
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
  FLOORPLAN: 'FLOORPLAN',
};

export const AmenityCategory = {
  ESSENTIAL: 'ESSENTIAL',
  ROOM: 'ROOM',
  SAFETY: 'SAFETY',
  LIFESTYLE: 'LIFESTYLE',
};

export const RuleType = {
  HOUSE: 'HOUSE',
  GATE: 'GATE',
  VISITOR: 'VISITOR',
  DINING: 'DINING',
  CUSTOM: 'CUSTOM',
};

export const NearbyPlaceCategory = {
  COLLEGE: 'COLLEGE',
  TRANSIT: 'TRANSIT',
  IT_PARK: 'IT_PARK',
  HOSPITAL: 'HOSPITAL',
  MARKET: 'MARKET',
};

export const DietaryType = {
  PURE_VEG: 'PURE_VEG',
  VEG_NON_VEG: 'VEG_NON_VEG',
};

export const MealType = {
  BREAKFAST: 'BREAKFAST',
  LUNCH: 'LUNCH',
  SNACKS: 'SNACKS',
  DINNER: 'DINNER',
};

export const MessPlanType = {
  MONTHLY: 'MONTHLY',
  PER_MEAL: 'PER_MEAL',
  DAY_PASS: 'DAY_PASS',
  TRIAL: 'TRIAL',
};

export const SubscriptionStatus = {
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
};

export const CouponStatus = {
  ACTIVE: 'ACTIVE',
  REDEEMED: 'REDEEMED',
  EXPIRED: 'EXPIRED',
};

export const SkipMealStatus = {
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  CREDITED: 'CREDITED',
  REJECTED: 'REJECTED',
};

export const DayOfWeek = {
  MONDAY: 'MONDAY',
  TUESDAY: 'TUESDAY',
  WEDNESDAY: 'WEDNESDAY',
  THURSDAY: 'THURSDAY',
  FRIDAY: 'FRIDAY',
  SATURDAY: 'SATURDAY',
  SUNDAY: 'SUNDAY',
};

export const PaymentMethod = {
  UPI: 'UPI',
  CASH: 'CASH',
  BANK_TRANSFER: 'BANK_TRANSFER',
  CHEQUE: 'CHEQUE',
};

export const VerificationMethod = {
  STAFF_MANUAL: 'STAFF_MANUAL',
  BANK_STATEMENT_AUTO: 'BANK_STATEMENT_AUTO',
  OFFLINE_RECORDING: 'OFFLINE_RECORDING',
};

export const DepositLedgerType = {
  DEPOSIT_COLLECTED: 'DEPOSIT_COLLECTED',
  DEDUCTION_DAMAGE: 'DEDUCTION_DAMAGE',
  DEDUCTION_UNPAID_RENT: 'DEDUCTION_UNPAID_RENT',
  REFUND_TRANSFER: 'REFUND_TRANSFER',
  REFUND_SETTLED: 'REFUND_SETTLED',
};

export const InvoiceType = {
  RENT: 'RENT',
  DEPOSIT: 'DEPOSIT',
  TOKEN: 'TOKEN',
  UTILITY: 'UTILITY',
  DAMAGE: 'DAMAGE',
};

export const LateFeeType = {
  FIXED: 'FIXED',
  DAILY_FIXED: 'DAILY_FIXED',
  PERCENTAGE_DAILY: 'PERCENTAGE_DAILY',
};

export const NoticeCategory = {
  GENERAL: 'GENERAL',
  MAINTENANCE: 'MAINTENANCE',
  DINING: 'DINING',
  EVENT: 'EVENT',
  EMERGENCY: 'EMERGENCY',
  RULES: 'RULES',
};

export const AudienceType = {
  ALL: 'ALL',
  RESIDENTS: 'RESIDENTS',
  STAFF: 'STAFF',
  BLOCK: 'BLOCK',
  FLOOR: 'FLOOR',
};

export const ComplaintCategory = {
  PLUMBING: 'PLUMBING',
  ELECTRICAL: 'ELECTRICAL',
  CARPENTRY: 'CARPENTRY',
  CLEANLINESS: 'CLEANLINESS',
  INTERNET_WIFI: 'INTERNET_WIFI',
  NOISE_SECURITY: 'NOISE_SECURITY',
  MESS_FOOD: 'MESS_FOOD',
  OTHER: 'OTHER',
};

export const ComplaintPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
};

export const ComplaintStatus = {
  OPEN: 'OPEN',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
};

export const OutpassStatus = {
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  ACTIVE_OUT: 'ACTIVE_OUT',
  RETURNED: 'RETURNED',
  EXPIRED: 'EXPIRED',
};

export const ApprovalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  NOT_REQUIRED: 'NOT_REQUIRED',
};

export const VisitorStatus = {
  PRE_REGISTERED: 'PRE_REGISTERED',
  CHECKED_IN: 'CHECKED_IN',
  CHECKED_OUT: 'CHECKED_OUT',
  DENIED: 'DENIED',
  CANCELLED: 'CANCELLED',
};

export const NotificationType = {
  NOTICE: 'NOTICE',
  COMPLAINT: 'COMPLAINT',
  RENT_DUE: 'RENT_DUE',
  EMERGENCY: 'EMERGENCY',
  OUTPASS: 'OUTPASS',
  VISITOR: 'VISITOR',
  GATE_ALERT: 'GATE_ALERT',
  CURFEW_ALERT: 'CURFEW_ALERT',
  GENERAL: 'GENERAL',
};

export const GateDirection = {
  ENTRY: 'ENTRY',
  EXIT: 'EXIT',
};

export const GatePassType = {
  ROTATING_QR: 'ROTATING_QR',
  MANUAL_ROOM: 'MANUAL_ROOM',
  OUTPASS: 'OUTPASS',
  VISITOR_PASS: 'VISITOR_PASS',
  WALK_IN_VISITOR: 'WALK_IN_VISITOR',
};

export const GateScanStatus = {
  APPROVED: 'APPROVED',
  LATE: 'LATE',
  BLOCKED: 'BLOCKED',
  DENIED: 'DENIED',
};

export const CurfewLateAction = {
  FLAG_LATE: 'FLAG_LATE',
  BLOCK: 'BLOCK',
  REQUIRE_WARDEN: 'REQUIRE_WARDEN',
};

export const CameraStatus = {
  ACTIVE: 'ACTIVE',
  OFFLINE: 'OFFLINE',
  MAINTENANCE: 'MAINTENANCE',
};

export const PairingTokenStatus = {
  PENDING: 'PENDING',
  PAIRED: 'PAIRED',
  REVOKED: 'REVOKED',
};

export const IncidentCategory = {
  THEFT: 'THEFT',
  DAMAGE: 'DAMAGE',
  DISCIPLINE: 'DISCIPLINE',
  TRESPASS: 'TRESPASS',
  SAFETY: 'SAFETY',
  OTHER: 'OTHER',
};

export const IncidentSeverity = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

export const IncidentStatus = {
  REPORTED: 'REPORTED',
  INVESTIGATING: 'INVESTIGATING',
  RESOLVED: 'RESOLVED',
  DISMISSED: 'DISMISSED',
};

export const ReviewType = {
  STAY: 'STAY',
  MESS: 'MESS',
};

export const ReviewStatus = {
  PUBLISHED: 'PUBLISHED',
  FLAGGED: 'FLAGGED',
  HIDDEN: 'HIDDEN',
  REMOVED: 'REMOVED',
};

export const ReportTargetType = {
  LISTING: 'LISTING',
  REVIEW: 'REVIEW',
  MESSAGE: 'MESSAGE',
};

export const ReportReason = {
  INACCURATE: 'INACCURATE',
  SPAM: 'SPAM',
  HARASSMENT: 'HARASSMENT',
  FRAUD: 'FRAUD',
  OFFENSIVE: 'OFFENSIVE',
  OTHER: 'OTHER',
};

export const ReportStatus = {
  PENDING: 'PENDING',
  INVESTIGATING: 'INVESTIGATING',
  RESOLVED: 'RESOLVED',
  DISMISSED: 'DISMISSED',
};

export const ReportExportType = {
  RENT_ROLL_DUES: 'RENT_ROLL_DUES',
  OCCUPANCY_VACANCY: 'OCCUPANCY_VACANCY',
  GATE_ATTENDANCE: 'GATE_ATTENDANCE',
  COMPLAINTS_SLA: 'COMPLAINTS_SLA',
};

export const ExportFormat = {
  CSV: 'CSV',
  PDF: 'PDF',
};

/**
 * Phase 13: AI Layer Enums
 */
export const AiProvider = {
  OLLAMA: 'OLLAMA',
  GEMINI: 'GEMINI',
  GROQ: 'GROQ',
  FALLBACK_RULE: 'FALLBACK_RULE',
};

export const AiConversationMode = {
  RESIDENT_ASSISTANT: 'RESIDENT_ASSISTANT',
  SEARCH_CONCIERGE: 'SEARCH_CONCIERGE',
  OWNER_ASSISTANT: 'OWNER_ASSISTANT',
};

export const AiMessageRole = {
  USER: 'USER',
  ASSISTANT: 'ASSISTANT',
  SYSTEM: 'SYSTEM',
  TOOL: 'TOOL',
};

export const AiActionStatus = {
  PROPOSED: 'PROPOSED',
  CONFIRMED: 'CONFIRMED',
  EXECUTED: 'EXECUTED',
  CANCELLED: 'CANCELLED',
  REJECTED: 'REJECTED',
  FAILED: 'FAILED',
};

export const KnowledgeSourceType = {
  RULE: 'RULE',
  FAQ: 'FAQ',
  NOTICE: 'NOTICE',
  MENU: 'MENU',
  HOUSE_POLICY: 'HOUSE_POLICY',
};
