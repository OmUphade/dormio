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
