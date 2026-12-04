/**
 * @file seed-pilot.test.js - Task 15.10 / 15.11 Verification of >=30 Pilot Listings Dataset & Role Seeds
 */
import { describe, it, expect } from 'vitest';
import { PILOT_LISTINGS_CATALOG, PILOT_ROLE_ACCOUNTS } from '../src/db/seed-pilot.js';

describe('Task 15.10 & 15.11: Pune Pilot Cluster Seed Integrity', () => {
  it('provides at least 30 verified listings clustered across Pune pilot localities', () => {
    expect(PILOT_LISTINGS_CATALOG.length).toBeGreaterThanOrEqual(30);

    const slugs = new Set(PILOT_LISTINGS_CATALOG.map((l) => l.slug));
    expect(slugs.size).toBe(PILOT_LISTINGS_CATALOG.length);

    const kinds = new Set(PILOT_LISTINGS_CATALOG.map((l) => l.kind));
    expect(kinds.has('HOSTEL')).toBe(true);
    expect(kinds.has('PG')).toBe(true);
    expect(kinds.has('MESS')).toBe(true);

    for (const listing of PILOT_LISTINGS_CATALOG) {
      expect(listing.minRentPaise).toBeGreaterThan(0);
      expect(listing.lat).toBeGreaterThan(18.4);
      expect(listing.lng).toBeGreaterThan(73.7);
      expect(listing.upiId).toContain('@');
    }
  });

  it('includes demo credentials across all platform and property roles', () => {
    const roles = new Set(PILOT_ROLE_ACCOUNTS.map((a) => a.propRole || a.role));
    expect(roles.has('PLATFORM_ADMIN')).toBe(true);
    expect(roles.has('ORG_OWNER')).toBe(true);
    expect(roles.has('WARDEN')).toBe(true);
    expect(roles.has('ACCOUNTANT')).toBe(true);
    expect(roles.has('GUARD')).toBe(true);
    expect(roles.has('MESS_MANAGER')).toBe(true);
    expect(roles.has('MAINTENANCE')).toBe(true);
    expect(roles.has('RESIDENT')).toBe(true);
    expect(roles.has('SUBSCRIBER')).toBe(true);
    expect(roles.has('GUARDIAN')).toBe(true);
    expect(roles.has('SEEKER')).toBe(true);
  });
});
