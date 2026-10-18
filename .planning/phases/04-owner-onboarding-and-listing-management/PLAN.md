# Phase 4: Owner Onboarding & Listing Management

## Objectives
Deliver the complete end-to-end operator and listing management lifecycle (Tasks 4.1–4.11):
1. **4.1 Comprehensive Data Model**: Properties (HOSTEL/PG/MESS), Listings, Units/Rooms/Beds, Media, Amenities, Rules, CurfewRules, NearbyPlaces, and property_features with PostGIS and vector support.
2. **4.2 "Become an Owner" Onboarding**: Organization setup (INDIVIDUAL, BUSINESS, INSTITUTION), KYC verification submission, and UPI ID settings.
3. **4.3 Listing Wizard with Live Preview**: 5-step responsive creation flow (Basics, Rooms, Amenities/Rules, Media/UPI, Review) with real-time mobile preview following `design-system/dormio/pages/owner-wizard.md`.
4. **4.4 Inventory & Availability Management**: Room types, bed allocation status, vacancy dates, and pricing in integer paise.
5. **4.5 Media Pipeline**: Image upload with WebP conversion, thumbnail generation, reordering, and primary cover image selection.
6. **4.6 Location Pin, Address & Geocoding**: OSM/Nominatim geocoder with DB caching table, pin picker, and seed data for 3 demo areas (Pune, Bengaluru, Kota).
7. **4.7 Publish Workflow**: Draft → Pending Review → Approved / Rejected / Suspended with live preview.
8. **4.8 Admin Verification Queue**: Backoffice queue for reviewing owner KYC and pending property listings.
9. **4.9 Feature Flags Management**: Per-property toggles for mess link, CCTV, visitor logging, outpass, and reviews.
10. **4.10 Institution Workspace**: Bulk resident import from CSV, hidden listing flag, allotment list, institution branding.
11. **4.11 Freshness Nudges**: Weekly confirmation timestamp, stale labeling for unconfirmed inventory, and "last updated" badges.

## Execution Waves
- **Wave 1**: Drizzle Schemas & Database Migration (Units, Rooms, Beds, Media, Amenities, Rules, GeocodeCache, Places).
- **Wave 2**: Shared Enums, Zod Schemas & Geocoding / Media Pipeline Services.
- **Wave 3**: API Modules (Properties, Listings, Inventory, Admin Review, Institutions, Geocoding).
- **Wave 4**: UI Pages via UI Gate (`/owner/onboard`, `/owner/properties/new`, `/manage/inventory`, `/admin/verification`, `/manage/institution`).
- **Wave 5**: Seed script for 3 demo areas, integration tests, and full CI gate verification.
