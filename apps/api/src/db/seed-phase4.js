import { db } from '../infra/db.js';
import { placesSeed, geocodeCache } from './schema/geocoding.js';
import { organizations } from './schema/orgs.js';
import { properties } from './schema/properties.js';
import { listings } from './schema/listings.js';
import { rooms, beds } from './schema/units.js';
import { media, amenities, rules, curfewRules, nearbyPlaces } from './schema/listing-details.js';
import { users } from './schema/users.js';
import { orgMembers, propertyMembers } from './schema/memberships.js';
import { hashPassword } from '../modules/auth/password.js';
import { ListingStatus, PropertyRole, OrgRole, BedStatus } from '@dormio/shared';
import { logger } from '../infra/logger.js';

export async function seedPhase4Data() {
  logger.info('Starting Phase 4 Demo Areas Seeding...');

  // 1. Seed Places & Localities for Pune, Bengaluru, Kota
  const demoPlaces = [
    // Pune
    {
      name: 'Hinjawadi Phase 1',
      category: 'IT_PARK',
      cityName: 'Pune',
      lat: '18.5913',
      lng: '73.7389',
      location: 'POINT(73.7389 18.5913)',
      aliases: ['Hinjewadi', 'Rajiv Gandhi Infotech Park'],
      metadata: { pincode: '411057' },
    },
    {
      name: 'Symbiosis International University',
      category: 'COLLEGE',
      cityName: 'Pune',
      lat: '18.5635',
      lng: '73.9142',
      location: 'POINT(73.9142 18.5635)',
      aliases: ['SIU Viman Nagar', 'Symbiosis Pune'],
      metadata: { pincode: '411014' },
    },
    {
      name: 'Viman Nagar',
      category: 'LOCALITY',
      cityName: 'Pune',
      lat: '18.5679',
      lng: '73.9143',
      location: 'POINT(73.9143 18.5679)',
      aliases: ['Viman Nagar Datta Mandir'],
      metadata: { pincode: '411014' },
    },

    // Bengaluru
    {
      name: 'Koramangala 4th Block',
      category: 'LOCALITY',
      cityName: 'Bengaluru',
      lat: '12.9339',
      lng: '77.6253',
      location: 'POINT(77.6253 12.9339)',
      aliases: ['Koramangala', 'Sony World Signal'],
      metadata: { pincode: '560034' },
    },
    {
      name: 'Christ University Main Campus',
      category: 'COLLEGE',
      cityName: 'Bengaluru',
      lat: '12.9344',
      lng: '77.6060',
      location: 'POINT(77.6060 12.9344)',
      aliases: ['Christ College Hosur Road'],
      metadata: { pincode: '560029' },
    },
    {
      name: 'HSR Layout Sector 1',
      category: 'LOCALITY',
      cityName: 'Bengaluru',
      lat: '12.9121',
      lng: '77.6446',
      location: 'POINT(77.6446 12.9121)',
      aliases: ['HSR Sector 1 BDA Complex'],
      metadata: { pincode: '560102' },
    },

    // Kota
    {
      name: 'Talwandi Circle',
      category: 'LOCALITY',
      cityName: 'Kota',
      lat: '25.1432',
      lng: '75.8456',
      location: 'POINT(75.8456 25.1432)',
      aliases: ['Talwandi Sector A'],
      metadata: { pincode: '324005' },
    },
    {
      name: 'Allen Career Institute (Sankalp)',
      category: 'COLLEGE',
      cityName: 'Kota',
      lat: '25.1328',
      lng: '75.8488',
      location: 'POINT(75.8488 25.1328)',
      aliases: ['Allen Sankalp Indraprastha'],
      metadata: { pincode: '324005' },
    },
    {
      name: 'Indraprastha Industrial Area',
      category: 'LOCALITY',
      cityName: 'Kota',
      lat: '25.1302',
      lng: '75.8504',
      location: 'POINT(75.8504 25.1302)',
      aliases: ['IPIA Kota Coaching Hub'],
      metadata: { pincode: '324005' },
    },
  ];

  await db.insert(placesSeed).values(demoPlaces).onConflictDoNothing();

  // 2. Seed Demo Owner Users
  const demoPassword = await hashPassword('Dormio@Demo2026');

  const [ownerPune] = await db
    .insert(users)
    .values({
      email: 'owner.pune@dormio.in',
      phone: '+919820011223',
      fullName: 'Rajesh Kulkarni',
      passwordHash: demoPassword,
      role: 'ORG_OWNER',
      isEmailVerified: true,
      status: 'ACTIVE',
    })
    .onConflictDoNothing()
    .returning();

  const [ownerBlr] = await db
    .insert(users)
    .values({
      email: 'owner.blr@dormio.in',
      phone: '+919845033445',
      fullName: 'Priya Venkatesh',
      passwordHash: demoPassword,
      role: 'ORG_OWNER',
      isEmailVerified: true,
      status: 'ACTIVE',
    })
    .onConflictDoNothing()
    .returning();

  const [ownerKota] = await db
    .insert(users)
    .values({
      email: 'owner.kota@dormio.in',
      phone: '+919829055667',
      fullName: 'Harish Chandra Verma',
      passwordHash: demoPassword,
      role: 'ORG_OWNER',
      isEmailVerified: true,
      status: 'ACTIVE',
    })
    .onConflictDoNothing()
    .returning();

  logger.info('Demo Places and Owners Seeded successfully');
  return { success: true, seededCount: demoPlaces.length };
}
