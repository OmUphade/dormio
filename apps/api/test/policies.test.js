import { describe, it, expect } from 'vitest';
import { defineAbilityFor } from '../src/modules/auth/policies.js';
import { Actions, Subjects } from '@dormio/shared';

describe('CASL Authorization Policies', () => {
  it('Platform Admin can manage all subjects', () => {
    const user = { id: 'admin-1', role: 'PLATFORM_ADMIN' };
    const ability = defineAbilityFor(user);

    expect(ability.can(Actions.MANAGE, Subjects.ALL)).toBe(true);
    expect(ability.can(Actions.DELETE, Subjects.PROPERTY)).toBe(true);
    expect(ability.can(Actions.MANAGE, Subjects.PAYMENT)).toBe(true);
    expect(ability.can(Actions.READ, Subjects.AUDIT)).toBe(true);
  });

  it('Platform Moderator can read all and update listings/KYC but cannot delete properties', () => {
    const user = { id: 'mod-1', role: 'MODERATOR' };
    const ability = defineAbilityFor(user);

    expect(ability.can(Actions.READ, Subjects.ALL)).toBe(true);
    expect(ability.can(Actions.UPDATE, Subjects.LISTING)).toBe(true);
    expect(ability.can(Actions.UPDATE, Subjects.KYC)).toBe(true);
    expect(ability.can(Actions.DELETE, Subjects.PROPERTY)).toBe(false);
  });

  it('Org Owner can manage org, properties, listings, and payments', () => {
    const user = { id: 'owner-1', role: 'SEEKER' };
    const scope = { orgRole: 'OWNER', organizationId: 'org-1' };
    const ability = defineAbilityFor(user, scope);

    expect(ability.can(Actions.MANAGE, Subjects.ORG)).toBe(true);
    expect(ability.can(Actions.MANAGE, Subjects.PROPERTY)).toBe(true);
    expect(ability.can(Actions.MANAGE, Subjects.LISTING)).toBe(true);
    expect(ability.can(Actions.MANAGE, Subjects.PAYMENT)).toBe(true);
    expect(ability.can(Actions.READ, Subjects.AUDIT)).toBe(true);
  });

  it('Property Manager can manage property, complaints, and bookings, but only read/update payments', () => {
    const user = { id: 'pm-1', role: 'SEEKER' };
    const scope = { propertyRole: 'MANAGER', propertyId: 'prop-1' };
    const ability = defineAbilityFor(user, scope);

    expect(ability.can(Actions.MANAGE, Subjects.PROPERTY)).toBe(true);
    expect(ability.can(Actions.MANAGE, Subjects.BOOKING)).toBe(true);
    expect(ability.can(Actions.MANAGE, Subjects.COMPLAINT)).toBe(true);
    expect(ability.can(Actions.READ, Subjects.PAYMENT)).toBe(true);
    expect(ability.can(Actions.UPDATE, Subjects.PAYMENT)).toBe(true);
    expect(ability.can(Actions.DELETE, Subjects.PAYMENT)).toBe(false); // cannot delete ledger
  });

  it('Property Guard can read gate, create gate events, update gate scans, but cannot manage property or view payments', () => {
    const user = { id: 'guard-1', role: 'SEEKER' };
    const scope = { propertyRole: 'GUARD', propertyId: 'prop-1' };
    const ability = defineAbilityFor(user, scope);

    expect(ability.can(Actions.READ, Subjects.GATE)).toBe(true);
    expect(ability.can(Actions.CREATE, Subjects.GATE)).toBe(true);
    expect(ability.can(Actions.UPDATE, Subjects.GATE)).toBe(true);
    expect(ability.can(Actions.READ, Subjects.PAYMENT)).toBe(false);
    expect(ability.can(Actions.MANAGE, Subjects.PROPERTY)).toBe(false);
  });

  it('Resident can create complaints, view meals, and view gate pass, but cannot manage listings or gate', () => {
    const user = { id: 'res-1', role: 'SEEKER' };
    const scope = { propertyRole: 'RESIDENT', propertyId: 'prop-1' };
    const ability = defineAbilityFor(user, scope);

    expect(ability.can(Actions.READ, Subjects.PROPERTY)).toBe(true);
    expect(ability.can(Actions.CREATE, Subjects.COMPLAINT)).toBe(true);
    expect(ability.can(Actions.READ, Subjects.COMPLAINT)).toBe(true);
    expect(ability.can(Actions.READ, Subjects.MESS)).toBe(true);
    expect(ability.can(Actions.READ, Subjects.GATE)).toBe(true);
    expect(ability.can(Actions.MANAGE, Subjects.GATE)).toBe(false);
    expect(ability.can(Actions.MANAGE, Subjects.LISTING)).toBe(false);
  });

  it('Unauthenticated seeker can only read published listings and cannot access gate or complaints', () => {
    const ability = defineAbilityFor(null);

    expect(ability.can(Actions.READ, Subjects.LISTING)).toBe(true);
    expect(ability.can(Actions.CREATE, Subjects.BOOKING)).toBe(false);
    expect(ability.can(Actions.READ, Subjects.GATE)).toBe(false);
    expect(ability.can(Actions.READ, Subjects.COMPLAINT)).toBe(false);
  });
});
