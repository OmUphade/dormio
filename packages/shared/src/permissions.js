/**
 * @file permissions.js - Permission matrix & actions for Dormio authorization
 */

import { UserRole, PlatformRole, OrgRole, PropertyRole } from './enums.js';

export const Actions = {
  MANAGE: 'manage',
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
};

export const Subjects = {
  ALL: 'all',
  USER: 'User',
  ORG: 'Organization',
  PROPERTY: 'Property',
  LISTING: 'Listing',
  BOOKING: 'Booking',
  PAYMENT: 'Payment',
  INVOICE: 'Invoice',
  COMPLAINT: 'Complaint',
  GATE: 'Gate',
  MESS: 'Mess',
  AUDIT: 'AuditLog',
  KYC: 'KycDocument',
  INVITE: 'Invite',
  CCTV: 'CCTV',
  INCIDENT: 'Incident',
  REVIEW: 'Review',
  MODERATION: 'Moderation',
  ANALYTICS: 'Analytics',
  REPORT: 'Report',
  AI: 'AiAssistant',
};

/**
 * Base permission matrix by Role across Platform, Org, and Property
 */
export const PermissionRules = {
  // Platform roles
  [PlatformRole.ADMIN]: [{ action: Actions.MANAGE, subject: Subjects.ALL }],
  [PlatformRole.MODERATOR]: [
    { action: Actions.READ, subject: Subjects.ALL },
    { action: Actions.UPDATE, subject: Subjects.LISTING },
    { action: Actions.UPDATE, subject: Subjects.KYC },
  ],

  // Legacy / UserRole compatibility
  [UserRole.PLATFORM_ADMIN]: [{ action: Actions.MANAGE, subject: Subjects.ALL }],
  [UserRole.SEEKER]: [
    { action: Actions.READ, subject: Subjects.LISTING },
    { action: Actions.CREATE, subject: Subjects.BOOKING },
    { action: Actions.READ, subject: Subjects.BOOKING },
    { action: Actions.CREATE, subject: Subjects.AI },
    { action: Actions.READ, subject: Subjects.AI },
  ],

  // Org roles
  [`ORG_${OrgRole.OWNER}`]: [
    { action: Actions.MANAGE, subject: Subjects.ORG },
    { action: Actions.MANAGE, subject: Subjects.PROPERTY },
    { action: Actions.MANAGE, subject: Subjects.LISTING },
    { action: Actions.MANAGE, subject: Subjects.BOOKING },
    { action: Actions.MANAGE, subject: Subjects.PAYMENT },
    { action: Actions.MANAGE, subject: Subjects.INVITE },
    { action: Actions.READ, subject: Subjects.AUDIT },
    { action: Actions.READ, subject: Subjects.ANALYTICS },
    { action: Actions.READ, subject: Subjects.REPORT },
  ],
  [`ORG_${OrgRole.ADMIN}`]: [
    { action: Actions.READ, subject: Subjects.ORG },
    { action: Actions.MANAGE, subject: Subjects.PROPERTY },
    { action: Actions.MANAGE, subject: Subjects.LISTING },
    { action: Actions.MANAGE, subject: Subjects.BOOKING },
    { action: Actions.READ, subject: Subjects.PAYMENT },
    { action: Actions.UPDATE, subject: Subjects.PAYMENT },
    { action: Actions.MANAGE, subject: Subjects.INVITE },
    { action: Actions.READ, subject: Subjects.ANALYTICS },
    { action: Actions.READ, subject: Subjects.REPORT },
  ],
  [`ORG_${OrgRole.MEMBER}`]: [
    { action: Actions.READ, subject: Subjects.ORG },
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.READ, subject: Subjects.LISTING },
  ],

  // Property roles
  [`PROP_${PropertyRole.OWNER}`]: [
    { action: Actions.MANAGE, subject: Subjects.PROPERTY },
    { action: Actions.MANAGE, subject: Subjects.LISTING },
    { action: Actions.MANAGE, subject: Subjects.BOOKING },
    { action: Actions.MANAGE, subject: Subjects.PAYMENT },
    { action: Actions.MANAGE, subject: Subjects.COMPLAINT },
    { action: Actions.MANAGE, subject: Subjects.GATE },
    { action: Actions.MANAGE, subject: Subjects.MESS },
    { action: Actions.MANAGE, subject: Subjects.INVITE },
    { action: Actions.MANAGE, subject: Subjects.CCTV },
    { action: Actions.MANAGE, subject: Subjects.INCIDENT },
    { action: Actions.MANAGE, subject: Subjects.REVIEW },
    { action: Actions.READ, subject: Subjects.AUDIT },
    { action: Actions.READ, subject: Subjects.ANALYTICS },
    { action: Actions.READ, subject: Subjects.REPORT },
    { action: Actions.MANAGE, subject: Subjects.AI },
  ],
  [`PROP_${PropertyRole.MANAGER}`]: [
    { action: Actions.MANAGE, subject: Subjects.PROPERTY },
    { action: Actions.MANAGE, subject: Subjects.LISTING },
    { action: Actions.MANAGE, subject: Subjects.BOOKING },
    { action: Actions.READ, subject: Subjects.PAYMENT },
    { action: Actions.UPDATE, subject: Subjects.PAYMENT },
    { action: Actions.MANAGE, subject: Subjects.COMPLAINT },
    { action: Actions.MANAGE, subject: Subjects.GATE },
    { action: Actions.MANAGE, subject: Subjects.MESS },
    { action: Actions.MANAGE, subject: Subjects.INVITE },
    { action: Actions.MANAGE, subject: Subjects.CCTV },
    { action: Actions.MANAGE, subject: Subjects.INCIDENT },
    { action: Actions.MANAGE, subject: Subjects.REVIEW },
    { action: Actions.READ, subject: Subjects.ANALYTICS },
    { action: Actions.READ, subject: Subjects.REPORT },
    { action: Actions.MANAGE, subject: Subjects.AI },
  ],
  [`PROP_${PropertyRole.ACCOUNTANT}`]: [
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.READ, subject: Subjects.BOOKING },
    { action: Actions.MANAGE, subject: Subjects.PAYMENT },
    { action: Actions.MANAGE, subject: Subjects.INVOICE },
    { action: Actions.READ, subject: Subjects.REPORT },
  ],
  [`PROP_${PropertyRole.WARDEN}`]: [
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.MANAGE, subject: Subjects.GATE },
    { action: Actions.MANAGE, subject: Subjects.COMPLAINT },
    { action: Actions.READ, subject: Subjects.BOOKING },
    { action: Actions.READ, subject: Subjects.CCTV },
    { action: Actions.MANAGE, subject: Subjects.INCIDENT },
    { action: Actions.READ, subject: Subjects.ANALYTICS },
    { action: Actions.READ, subject: Subjects.REPORT },
  ],
  [`PROP_${PropertyRole.GUARD}`]: [
    { action: Actions.READ, subject: Subjects.GATE },
    { action: Actions.CREATE, subject: Subjects.GATE },
    { action: Actions.UPDATE, subject: Subjects.GATE },
    { action: Actions.READ, subject: Subjects.CCTV },
    { action: Actions.CREATE, subject: Subjects.INCIDENT },
    { action: Actions.READ, subject: Subjects.INCIDENT },
  ],
  [`PROP_${PropertyRole.MESS_MANAGER}`]: [
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.MANAGE, subject: Subjects.MESS },
  ],
  [`PROP_${PropertyRole.MAINTENANCE}`]: [
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.READ, subject: Subjects.COMPLAINT },
    { action: Actions.UPDATE, subject: Subjects.COMPLAINT },
  ],
  [`PROP_${PropertyRole.RESIDENT}`]: [
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.CREATE, subject: Subjects.COMPLAINT },
    { action: Actions.READ, subject: Subjects.COMPLAINT },
    { action: Actions.READ, subject: Subjects.PAYMENT },
    { action: Actions.READ, subject: Subjects.MESS },
    { action: Actions.READ, subject: Subjects.GATE },
    { action: Actions.CREATE, subject: Subjects.INCIDENT },
    { action: Actions.READ, subject: Subjects.INCIDENT },
    { action: Actions.CREATE, subject: Subjects.REVIEW },
    { action: Actions.READ, subject: Subjects.REVIEW },
    { action: Actions.CREATE, subject: Subjects.AI },
    { action: Actions.READ, subject: Subjects.AI },
    { action: Actions.UPDATE, subject: Subjects.AI },
  ],
  [`PROP_${PropertyRole.SUBSCRIBER}`]: [
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.READ, subject: Subjects.MESS },
    { action: Actions.READ, subject: Subjects.PAYMENT },
    { action: Actions.CREATE, subject: Subjects.REVIEW },
    { action: Actions.READ, subject: Subjects.REVIEW },
    { action: Actions.CREATE, subject: Subjects.AI },
    { action: Actions.READ, subject: Subjects.AI },
    { action: Actions.UPDATE, subject: Subjects.AI },
  ],
  [`PROP_${PropertyRole.GUARDIAN}`]: [
    { action: Actions.READ, subject: Subjects.PROPERTY },
    { action: Actions.READ, subject: Subjects.GATE },
    { action: Actions.READ, subject: Subjects.PAYMENT },
    { action: Actions.READ, subject: Subjects.ANALYTICS },
    { action: Actions.UPDATE, subject: Subjects.GATE },
  ],
};
