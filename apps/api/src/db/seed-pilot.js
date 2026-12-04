/**
 * @file seed-pilot.js - Task 15.10 / 15.11 Pune Pilot Cluster Seed (>= 30 Listings + All Role Accounts)
 * Idempotent execution: safe to re-run against PostgreSQL via `pnpm --filter @dormio/api db:seed:pilot`.
 */
import { pathToFileURL } from 'node:url';
import { db, client } from '../infra/db.js';
import {
  users,
  organizations,
  properties,
  listings,
  orgMembers,
  propertyMembers,
} from './schema/index.js';
import { hashPassword } from '../modules/auth/password.js';
import { ListingStatus, OrgRole, PropertyRole } from '@dormio/shared';
import { eq } from 'drizzle-orm';

export const PILOT_ROLE_ACCOUNTS = [
  {
    email: 'admin.pilot@dormio.in',
    role: 'PLATFORM_ADMIN',
    fullName: 'Dormio Platform Admin',
    phone: '+919820000001',
  },
  {
    email: 'owner.pilot@dormio.in',
    role: 'ORG_OWNER',
    fullName: 'Rajesh Kulkarni',
    phone: '+919820000002',
  },
  {
    email: 'warden.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.WARDEN,
    fullName: 'Sunita Deshpande',
    phone: '+919820000003',
  },
  {
    email: 'accountant.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.ACCOUNTANT,
    fullName: 'Mahesh Joshi',
    phone: '+919820000004',
  },
  {
    email: 'guard.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.GUARD,
    fullName: 'Vikram Pawar',
    phone: '+919820000005',
  },
  {
    email: 'mess.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.MESS_MANAGER,
    fullName: 'Anil Shinde',
    phone: '+919820000006',
  },
  {
    email: 'maintenance.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.MAINTENANCE,
    fullName: 'Ramesh Kale',
    phone: '+919820000007',
  },
  {
    email: 'resident.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.RESIDENT,
    fullName: 'Aarav Sharma',
    phone: '+919820000008',
  },
  {
    email: 'subscriber.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.SUBSCRIBER,
    fullName: 'Priya Nair',
    phone: '+919820000009',
  },
  {
    email: 'guardian.pilot@dormio.in',
    role: 'SEEKER',
    propRole: PropertyRole.GUARDIAN,
    fullName: 'Suresh Sharma',
    phone: '+919820000010',
  },
  {
    email: 'seeker.pilot@dormio.in',
    role: 'SEEKER',
    fullName: 'Rohan Patil',
    phone: '+919820000011',
  },
];

const LOCALITIES = [
  { name: 'Kothrud', pincode: '411038', lat: 18.5074, lng: 73.8077 },
  { name: 'Shivajinagar', pincode: '411004', lat: 18.5246, lng: 73.8415 },
  { name: 'Viman Nagar', pincode: '411014', lat: 18.5679, lng: 73.9143 },
  { name: 'Hinjawadi Phase 1', pincode: '411057', lat: 18.5913, lng: 73.7389 },
  { name: 'Wakad', pincode: '411057', lat: 18.5987, lng: 73.7684 },
  { name: 'Karve Nagar', pincode: '411052', lat: 18.4914, lng: 73.8165 },
  { name: 'Katraj', pincode: '411046', lat: 18.4529, lng: 73.8652 },
  { name: 'Baner', pincode: '411045', lat: 18.559, lng: 73.7868 },
];

const TITLES_AND_KINDS = [
  ['Greenview Scholars Hostel', 'HOSTEL', 'MALE', 850000],
  ['Sahyadri Girls Residency', 'HOSTEL', 'FEMALE', 920000],
  ['MIT Corner Student PG', 'PG', 'MALE', 750000],
  ['Annapurna Homely Mess & Tiffin', 'MESS', 'COED', 320000],
  ['Deccan Gymkhana Heritage Hostel', 'HOSTEL', 'COED', 980000],
  ['Fergusson Lane Comfort PG', 'PG', 'FEMALE', 880000],
  ['Symbiosis Elite Co-Living', 'PG', 'COED', 1150000],
  ['Viman Nagar Scholars Hub', 'HOSTEL', 'FEMALE', 960000],
  ['Saffron Spice Student Mess', 'MESS', 'COED', 350000],
  ['Infosys Gate Executive PG', 'PG', 'COED', 1050000],
  ['Wipro Circle Smart Hostel', 'HOSTEL', 'MALE', 890000],
  ['BlueRidge Co-Living Studios', 'PG', 'COED', 1200000],
  ['Wakad Bridge Professionals PG', 'PG', 'MALE', 780000],
  ['Swastik Pure Veg Dining Hall', 'MESS', 'COED', 300000],
  ['Karve Statue Study Residency', 'HOSTEL', 'MALE', 740000],
  ['Cummins Campus Safe Girls PG', 'PG', 'FEMALE', 840000],
  ['BVDU Scholar Wing Hostel', 'HOSTEL', 'MALE', 680000],
  ['Bharati Vidyapeeth Girls Hostel', 'HOSTEL', 'FEMALE', 720000],
  ['Baner High-Street Executive PG', 'PG', 'COED', 1120000],
  ['Pashan Road Quiet Study PG', 'PG', 'MALE', 760000],
  ['Paud Road Sunrise Mess', 'MESS', 'COED', 330000],
  ['Ideal Colony Boys Hostel', 'HOSTEL', 'MALE', 790000],
  ['Model Colony Boutique PG', 'PG', 'FEMALE', 990000],
  ['Law College Road Residency', 'HOSTEL', 'COED', 950000],
  ['Kalyani Nagar Annexe PG', 'PG', 'FEMALE', 1080000],
  ['Phoenix Corner Campus Hostel', 'HOSTEL', 'COED', 940000],
  ['Phase 1 IT Park Tiffin Mess', 'MESS', 'COED', 360000],
  ['Marunji Road Tech Hostel', 'HOSTEL', 'MALE', 820000],
  ['Bhumkar Chowk Co-Living PG', 'PG', 'COED', 870000],
  ['Dahanukar Colony Girls Residency', 'HOSTEL', 'FEMALE', 810000],
  ['Warje Bypass Budget Mess', 'MESS', 'COED', 290000],
  ['Balewadi High-Tech Stay PG', 'PG', 'COED', 1090000],
];

export const PILOT_LISTINGS_CATALOG = TITLES_AND_KINDS.map(
  ([title, kind, genderPolicy, rentPaise], idx) => {
    const loc = LOCALITIES[idx % LOCALITIES.length];
    const jitterLat = Number((loc.lat + ((idx % 5) - 2) * 0.0018).toFixed(4));
    const jitterLng = Number((loc.lng + ((idx % 4) - 1.5) * 0.0018).toFixed(4));
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return {
      slug: `${slug}-pune`,
      title: `${title} (${loc.name})`,
      kind,
      genderPolicy,
      minRentPaise: rentPaise,
      depositPaise: kind === 'MESS' ? 50000 : rentPaise * 2,
      locality: loc.name,
      pincode: loc.pincode,
      lat: jitterLat,
      lng: jitterLng,
      cctvMonitored: kind !== 'MESS' && idx % 3 !== 2,
      verifiedListing: true,
      ratingAvg: 42 + (idx % 8),
      ratingCount: 8 + idx * 2,
      upiId: `dormio.pilot${idx + 1}@okaxis`,
      description: `Verified ${kind.toLowerCase()} in ${loc.name}, Pune with transparent rent, direct UPI payment ledger, and inspected amenities.`,
    };
  }
);

export async function seedPilotData() {
  const passwordHash = await hashPassword('Dormio@Pilot2026');
  const userMap = new Map();

  for (const acc of PILOT_ROLE_ACCOUNTS) {
    const [existing] = await db.select().from(users).where(eq(users.email, acc.email)).limit(1);
    if (existing) {
      userMap.set(acc.email, existing);
    } else {
      const [created] = await db
        .insert(users)
        .values({
          email: acc.email,
          phone: acc.phone,
          fullName: acc.fullName,
          role: acc.role,
          passwordHash,
          isEmailVerified: true,
          status: 'ACTIVE',
        })
        .returning();
      userMap.set(acc.email, created);
    }
  }

  const ownerUser = userMap.get('owner.pilot@dormio.in');
  let [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.name, 'Pune Pilot Hostels & Mess Collective'))
    .limit(1);

  if (!org) {
    [org] = await db
      .insert(organizations)
      .values({
        name: 'Pune Pilot Hostels & Mess Collective',
        kind: 'BUSINESS',
        upiId: 'pune.pilot@okhdfcbank',
        kycStatus: 'VERIFIED',
      })
      .returning();

    if (ownerUser) {
      await db.insert(orgMembers).values({
        organizationId: org.id,
        userId: ownerUser.id,
        role: OrgRole.OWNER,
      });
    }
  }

  let firstHostelPropertyId = null;
  let insertedListings = 0;

  for (const item of PILOT_LISTINGS_CATALOG) {
    const [existingListing] = await db
      .select()
      .from(listings)
      .where(eq(listings.slug, item.slug))
      .limit(1);
    if (existingListing) {
      if (!firstHostelPropertyId && item.kind === 'HOSTEL') {
        firstHostelPropertyId = existingListing.propertyId;
      }
      continue;
    }

    const [prop] = await db
      .insert(properties)
      .values({
        organizationId: org.id,
        name: item.title,
        kind: item.kind,
        address: {
          line1: `${item.locality} Main Road`,
          city: 'Pune',
          locality: item.locality,
          state: 'Maharashtra',
          pincode: item.pincode,
        },
        location: { x: item.lng, y: item.lat },
        features: {
          cctv: item.cctvMonitored,
          mess_link: item.kind !== 'MESS',
          visitors: item.kind !== 'MESS',
          outpass: item.kind === 'HOSTEL',
          reviews: true,
          ai_assistant: true,
        },
        upiId: item.upiId,
        availabilityConfirmedAt: new Date(),
      })
      .returning();

    if (!firstHostelPropertyId && item.kind === 'HOSTEL') {
      firstHostelPropertyId = prop.id;
    }

    await db.insert(listings).values({
      propertyId: prop.id,
      slug: item.slug,
      title: item.title,
      description: item.description,
      status: ListingStatus.APPROVED,
      minRentPaise: item.minRentPaise,
      depositPaise: item.depositPaise,
      ratingAvg: item.ratingAvg,
      ratingCount: item.ratingCount,
      verifiedListing: item.verifiedListing,
      cctvMonitored: item.cctvMonitored,
      genderPolicy: item.genderPolicy,
      freshnessStatus: 'FRESH',
      lastAvailabilityConfirmedAt: new Date(),
      publishedAt: new Date(),
    });
    insertedListings++;
  }

  if (firstHostelPropertyId) {
    for (const acc of PILOT_ROLE_ACCOUNTS) {
      if (!acc.propRole) continue;
      const u = userMap.get(acc.email);
      if (!u) continue;
      await db
        .insert(propertyMembers)
        .values({
          propertyId: firstHostelPropertyId,
          userId: u.id,
          role: acc.propRole,
          status: 'ACTIVE',
        })
        .onConflictDoNothing();
    }
  }

  return {
    totalCatalogCount: PILOT_LISTINGS_CATALOG.length,
    insertedListings,
    accountsReady: userMap.size,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedPilotData()
    .then((summary) => {
      console.log('✓ Pilot seed finished:', JSON.stringify(summary));
    })
    .catch((err) => {
      console.error('✗ Pilot seed failed:', err);
      process.exitCode = 1;
    })
    .finally(() => client.end().catch(() => null));
}
