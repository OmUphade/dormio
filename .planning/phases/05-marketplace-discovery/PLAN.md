# Phase 5: Marketplace Discovery (Hostels & PGs)

## Objectives
Deliver the complete public discovery, search, comparison, and enquiry lifecycle (Tasks 5.1–5.12):
1. **5.1 Public Search API & `listing_public` View/DTO**: PostGIS radius search, multi-parameter filters (kind, rent range, gender, sharing, AC, food, amenities, rating, verified, CCTV), sorting, and cursor pagination. Strict exclusion of private PII.
2. **5.2 Area Autocomplete API**: Instant prefix matching across localities, colleges, and landmarks, plus "near me" coordinate radius.
3. **5.3–5.6 Marketplace Web Flow**: Home, Search with Map pins & mobile view toggle, and Listing Detail wired to live public API endpoints.
4. **5.7 Compare Flow**: Side-by-side comparison of up to 3 listings (`/compare`) contrasting rent, deposits, amenities, curfew, and room types.
5. **5.8 Saved Listings & Searches**: Bookmarking listings (`/saved`) stored in local storage / user account.
6. **5.9 SEO & Area Landing Pages**: Area landing pages (`/pg-in/[city]/[locality]`), dynamic sitemap (`/sitemap.xml`), JSON-LD accommodation schema, OpenGraph meta tags, and ISR.
7. **5.10 Enquiries & Owner Lead Inbox**: Login-to-reveal phone/contact details, enquiry submission form, and owner lead inbox (`/manage/leads`).
8. **5.11 Visit Requests & Share Links**: Schedule a physical visit modal with date/time picker and native Web Share API link builder.
9. **5.12 Search Performance & Public-Leak Tests**: Spatial GiST indexes, Valkey caching for top area searches, load test at 500 listings, and strict public-leak verification tests.
10. **Alpha Acceptance Verification**: Complete automated flow verifying guest search → view detail → login to enquire → owner listing creation & admin approval.

## Execution Waves
- **Wave 1**: Search Database View & PostGIS Search Engine (`apps/api/src/modules/search/`).
- **Wave 2**: Leads, Enquiries & Visit Requests (`apps/api/src/modules/leads/`).
- **Wave 3**: Frontend Features (Compare `/compare`, Saved `/saved`, Area SEO `/pg-in/[city]/[locality]`, Sitemap `/sitemap.xml`, Owner Lead Inbox `/manage/leads`).
- **Wave 4**: Public-Leak Tests, Valkey Caching & Performance Verification.
- **Wave 5**: Alpha Acceptance Test & Gate Checks.
