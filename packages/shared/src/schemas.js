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
