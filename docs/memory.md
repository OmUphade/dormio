# Project Memory — Dormio

> The living brain of the project. Agents read this **first** every session and update it **last**. Keep it short and factual; archive old detail.

**Last updated:** 2026-10-09 | **Updated by:** Session closeout (/end-session)

---

## 1. Current Status

| Item           | Value                                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product        | **Dormio**: marketplace (find hostel/PG/mess by area) + stay manager (rent, complaints, notices, meals) + operator console (owners, institutions)                    |
| Current phase  | Phase 5 Complete (Marketplace Discovery & Alpha Acceptance) / Next: Phase 6 (Mess Marketplace)                                                                       |
| Progress       | 64 / 149 tasks (43%)                                                                                                                                                 |
| Active task    | Phase 6: Mess Marketplace & Mess Management (6.1-6.2 complete, next: 6.3)                                                                                            |
| Next task      | Task 6.3: Mess discovery in search + mess detail page (via UI Gate)                                                                                                  |
| Release target | Alpha "Find" = Phases 1–5 (Fully Achieved & Verified)                                                                                                                |
| Blocker        | None                                                                                                                                                                 |
| Repo state     | Monorepo active, apps/web with 20 static pages & dynamic SEO area landing, apps/api with search, discovery, leads, auth, RLS, 47 passing tests, CI gate checks clean |
| Deployed?      | No                                                                                                                                                                   |

---

## 2. Decisions (settled; do not relitigate without an ADR)

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Date       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| D1  | Product = marketplace + stay manager + operator console for **HOSTEL, PG, MESS**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-10-08 |
| D2  | Modular monolith: **Node.js + Express 5 API** + **React via Next.js** web (SSR/ISR for public pages; chosen because UI UX Pro Max has dedicated `nextjs`/`shadcn` stacks and the marketplace needs SEO), pnpm/Turborepo monorepo                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-10-08 |
| D3  | **PostgreSQL 16** + PostGIS + pgvector + pg_trgm; **Drizzle ORM** (Prisma rejected: weak PostGIS support); Valkey + BullMQ; MinIO                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-10-08 |
| D4  | Scoping: `property_id` (operations), `organization_id` (owners), `user_id` (personal); RLS as defense in depth                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-10-08 |
| D5  | Public/private boundary via `listing_public` DTO; guests never see PII or contact details                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-10-08 |
| D6  | Payments **UPI-direct**, staff-verified (UTR unique per property); no gateway in MVP; Dormio never holds funds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-10-07 |
| D7  | CCTV optional per property; badge on listing; never public; on-site edge connector; no video storage                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-10-07 |
| D8  | English only (i18n-ready)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-10-07 |
| D9  | Hosting: free online site; primary Oracle Always Free VM, fallback PC/college server + Cloudflare Tunnel; no Vercel Hobby (commercial)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-10-07 |
| D10 | AI: local-first (Ollama) with free-tier cloud fallback for non-personal content; write actions need confirmation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-10-07 |
| D11 | **Agents have no design opinions: every UI decision comes from UI UX Pro Max** (UI Gate, provenance headers, `check-ui-provenance.sh`); bans: gradients, black, dark theme v1, boxed-white pages. System generated via skill: Style `flat-design` + `vibrant-and-block-based`; Palette `#EA580C` (Terracotta), `#F97316` (Tangerine), `#2563EB` (Action Blue), `#FFF7ED` (Linen), `#0F172A` (Slate Navy); Module hues: Mess `#059669`, Payment `#0D9488`, Security `#0369A1`; Fonts: `Outfit` (Headings) + `Plus Jakarta Sans` (Body); Shape language: The Arch (`--radius-arch`)                                                                                                         | 2026-10-08 |
| D16 | **JavaScript only** (ES modules + JSX), no TypeScript; JSDoc for types, `// @ts-check` on money/permission modules, Zod for runtime validation; `packages/types` renamed `packages/shared`; no typecheck step; `check-no-typescript.sh` in CI                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-10-08 |
| D15 | Same-origin routing: Caddy serves Next.js and proxies `/api/*` to Express (dev: Next rewrites)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-10-08 |
| D12 | Build is ~90–99% AI-driven; autonomy protocol in `rules.md` §11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-10-08 |
| D13 | Free listing and free tools for owners in v1; monetization is backlog                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-10-08 |
| D14 | Launch in one area cluster; seed ≥ 30 listings before opening                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-10-08 |
| D17 | Auth & Access Control: JWT access (jose, 15m) + rotating refresh token (7d, SHA-256 hashed in DB) in httpOnly same-origin cookies; Argon2id password hashing; CASL RBAC middleware (auth → scope → policies → feature); PostgreSQL RLS via `SET LOCAL app.property_id` with `withTenantScope` helper; append-only audit logging; Mailpit email transport; S3 presigned URLs for direct KYC upload to MinIO.                                                                                                                                                                                                                                                                               | 2026-10-18 |
| D18 | Owner & Listing Management: Unit/Room/Bed hierarchy with automated bed inventory generation; Sharp WebP image compression + thumbnail pipeline in MinIO/S3; OpenStreetMap Nominatim geocoder with DB caching table and local places seed; 5-step listing creation wizard with live mobile preview; platform admin verification queue; weekly freshness confirmation ping; CSV bulk resident import for campus institutions.                                                                                                                                                                                                                                                               | 2026-10-19 |
| D19 | Marketplace Discovery & Search: `listing_public` DTO strictly strips all tenant/owner PII and unapproved/hidden institution listings; PostGIS spatial search with multi-parameter filter clauses; Area autocomplete using indexed place seeds; Protected contact reveals (phone/WhatsApp) gated behind seeker login; Shortlist/saved listings hub (`/saved`); Side-by-side comparison matrix (`/compare`) with lowest rent/deposit highlights; SEO area landing pages (`/pg-in/[city]/[locality]`, `/hostels-in/[city]/[locality]`) with JSON-LD Accommodation schema; dynamic sitemap (`/sitemap.xml`) & robots.txt; Owner lead inbox (`/manage/leads`) with instant status transitions. | 2026-10-19 |

---

## 3. Completed Work (log)

| Date       | Task     | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-10-07 | 0.1–0.6  | First drafts of the six docs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 2026-10-08 | 0.7      | Re-scoped to marketplace + operator platform; PRD v0.3, architecture, Design, task (149 tasks), rules updated; starter kit with AGENTS.md, `.agents/rules`, `.agents/workflows`, BOOTSTRAP, PROMPTS, infra files                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-10-08 | 2.1      | Generated `design-system/dormio/MASTER.md` via UI UX Pro Max with Selection Rationale, tokens, Outfit + Plus Jakarta Sans fonts, Arch shape language, and strict bans                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 2026-10-08 | 2.2      | Generated page overrides and complete specs for: home, search, listing-detail, mess-detail, owner-wizard, my-stay, rent-ledger, guard-screen, owner-dashboard with recorded skill evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-10-09 | 1.1      | Initialized repository hygiene: MIT LICENSE, comprehensive .gitignore, detailed README.md, and .github/BRANCH_PROTECTION.md                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-10-09 | 1.2      | Initialized pnpm + Turborepo monorepo with `packages/shared`, `packages/config`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-09 | 1.3      | Scaffolded `apps/web` (Next.js App Router in JS/JSX, Tailwind with tokens preset) with all 8 route groups per architecture §3; rewrites `/api/*` to Express                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-10-09 | 1.4      | Scaffolded `apps/api` (Node.js + Express 5, ES modules, fixed middleware chain, pino, `/health`, OpenAPI via Zod at `/api/docs`, Supertest suite)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-10-09 | 1.5      | Created `packages/shared` (enums, Zod schemas, permissions, JSDoc typedefs) and `packages/config` (eslint preset, jsconfig base, tailwind preset)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-10-09 | 1.6      | Configured ESLint, Prettier, Husky (`pre-commit`, `commit-msg`), lint-staged, commitlint                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-10-09 | 1.7      | Docker Compose infra verified: Postgres, Valkey, MinIO, Mailpit healthy; postgis, vector, pg_trgm verified                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-10-09 | 1.8      | Drizzle ORM + drizzle-kit + initial migration for User, Organization, Property, Listing; verified PostGIS `geometry` and pgvector `vector` in integration test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-10-09 | 1.9      | Environment validation via Zod in `apps/api/src/config/env.js`; finalized `.env.example`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-10-09 | 1.10     | CI `.github/workflows/ci.yml` and `.coderabbit.yaml` configured; agent tooling verified                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2026-10-09 | 5.4, 5.5 | Built Search Results (`/search`) page via `/build-ui` (P-04b): multi-parameter filter rail with active counters, split-screen desktop dual pane (stream + synchronized map with price pins), both Hostel/PG and Mess card variants, and mobile ViewTogglePill; screenshots reviewed at 360/768/1280; all gate scripts passed                                                                                                                                                                                                                                                                                                                                                                                       |
| 2026-10-09 | 5.6      | Built Listing Detail (`/listings/[slug]`) page via `/build-ui` (P-04c): 5-photo mosaic with lightbox trigger, room type & sharing selector with deposit and live bed availability, amenities matrix, house rules & safety standards (curfew, notice, security, attached dining mess details), rating breakdown with verified resident reviews, owner KYC badge, sticky desktop reservation card, and mobile floating action bar with Book/Enquire CTAs; screenshots reviewed at 360/768/1280; all gate scripts passed                                                                                                                                                                                              |
| 2026-10-09 | 2.3–2.9  | Implemented Phase 2 UI Foundation via UI UX Pro Max: Tailwind theme + CSS variables tokens, Outfit & Plus Jakarta Sans via next/font, 8 restyled shadcn primitives (Button, Input, Badge, Dialog, Accordion, Select, Tabs, Table), 5 app shells (Marketplace, Stay, Manage, Guard, Admin), shared components (DataTable, KpiStrip, Chips, Empty/Error/Skeleton, FileUpload, ListingCard, FilterBar, Gallery, RatingBreakdown, TrustBadges, MapView), component showcase `/dev/components`, Playwright baseline screenshots (360/768/1280) reviewed, Axe-core accessibility audit, and CI gate checks passed                                                                                                        |
| 2026-10-09 | Dev Ops  | Resolved port 4000 conflict with old `libmgt-backend` docker container; added `PublicListingSchema` export alias; verified Next.js web (port 3000) and Express API (port 4000) running concurrently with healthy DB, Valkey, and `/health`                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-10-18 | 3.1–3.9  | Implemented Phase 3 Auth, Accounts & Access Control: Argon2id password hashing, Jose JWT access tokens + rotating refresh tokens in httpOnly cookies, email verification & password reset via Mailpit, 4 auth UI pages via UI Gate (`/login`, `/register`, `/verify-email`, `/reset-password`), `ContextSwitcher` multi-membership component, CASL permissions & policies middleware, multi-tenant scoping (`property_id` / `organization_id`) with Postgres RLS & `withTenantScope`, profile & MinIO KYC document signed URLs, tokenized invites, append-only audit logger, Helmet CSP, CSRF, rate-limiting, and isolation & public-leak test suites (29 tests passing)                                           |
| 2026-10-19 | 4.1–4.11 | Implemented Phase 4 Owner Onboarding & Listing Management: Units/Rooms/Beds data model with automated bed inventory generation, Media pipeline with Sharp WebP compression and thumbnail generation, Geocoding service with DB caching and OSM Nominatim, Places seed for 3 demo areas (Pune, Bengaluru, Kota), 5-step listing wizard with live mobile preview (`/owner/properties/new`), owner onboarding (`/owner/onboarding`), bed inventory manager (`/manage/inventory`), platform admin verification queue (`/admin/verification`), institution workspace (`/manage/institution`) with CSV resident import and hidden listing toggle, weekly freshness nudges, and integration test suite (35 tests passing) |
| 2026-10-19 | 5.1–5.12 | Implemented Phase 5 Marketplace Discovery & Alpha Acceptance: `listing_public` view/DTO PostGIS spatial search API, locality/landmark autocomplete, Compare matrix page (`/compare`), Shortlist & Saved listings page (`/saved`), SEO area landing pages (`/pg-in/[city]/[locality]`, `/hostels-in/[city]/[locality]`) with localized Accommodation JSON-LD schema, dynamic sitemap (`/sitemap.xml`) & robots.txt, login-to-reveal owner contact/WhatsApp in Listing detail & `StickyBookingCard`, Owner lead & enquiry inbox (`/manage/leads`), visit request scheduling, public-leak and Alpha acceptance verification suites (47 tests passing)                                                                 |
| 2026-11-16 | 6.1      | Implemented Phase 6.1 Mess Property Model: Drizzle schemas (`mess_profiles`, `mess_menus`, `mess_plans`, `mess_subscriptions`, `mess_coupons`, `meal_scans` with duplicate prevention index, `meal_skips`, `mess_feedback`, `mess_announcements`, `mess_wastage_logs`), Zod schemas & enums in `@dormio/shared`, mess service & controller for profile upsert, timings, service area radius, and hostel/PG property linking, Drizzle migration `0003_glossy_yellowjacket.sql`, and 5 passing unit & integration tests (52 total passing)                                                                                                                                                                           |
| 2026-11-16 | 6.2      | Implemented Phase 6.2 Mess Listing Wizard: Multi-step owner wizard in `/owner/properties/new` with adaptive 5-step flow for Mess listings (culinary cuisines, Pure Veg vs Veg/Non-Veg separate kitchen policy, FSSAI registration, RO & steam sanitization standards, daily meal timings, tiered subscription plans, skip-meal rebate policy, 7-day highlight sample menu, and live mobile dining card preview); verified with UI Gate provenance and full passing builds                                                                                                                                                                                                                                          |

## 4. In Progress

| Task | Started    | State        | Next step                                                       |
| ---- | ---------- | ------------ | --------------------------------------------------------------- |
| 6.3  | 2026-11-16 | Implementing | Mess discovery in search + mess detail page (P-04d) via UI Gate |

## 5. Changes Log

| Date       | Change                                                                                                                                                        | Reason                                | Docs updated                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------- |
| 2026-10-08 | Scope changed from single-hostel manager to marketplace + operations platform; `hostel_id` → `property_id`; added orgs, listings, search, reviews, moderation | Owner clarification                   | PRD, architecture, task, rules, Design, memory        |
| 2026-10-08 | UI process made mandatory via UI UX Pro Max with UI Gate                                                                                                      | Agents produce generic, misaligned UI | Design, rules §12, AGENTS.md, `.agents/`              |
| 2026-10-08 | TypeScript → JavaScript across the kit                                                                                                                        | Owner request                         | all docs, scripts, CI, workflows                      |
| 2026-10-08 | Stack change: NestJS → Express 5; Prisma → Drizzle; Design.md seed palette/fonts removed (skill decides); provenance enforcement added                        | Owner request                         | architecture, rules, Design, task, AGENTS.md, scripts |

---

## 6. Bugs and Fixes

| ID  | Severity | Description | Status |
| --- | -------- | ----------- | ------ |
| —   | —        | None yet    | —      |

---

## 7. Open Questions and Assumptions

**Open (non-blocking; agents proceed with the stated default and log changes)**

1. Launch area/city for the first seed listings. _Default:_ build area-agnostic; seed demo data for 3 areas.
2. Local LLM hardware unknown. _Default:_ Ollama small model on the server; benchmark in task 13.1; Gemini/Groq free tier fallback for non-personal content.
3. Domain name. _Default:_ free subdomain for pilot.
4. Photon/Nominatim limits. _Default:_ cache + debounce; self-host later.

**Assumptions**

- Owners provide their own UPI ID (merchant VPA preferred).
- Free-tier terms (Oracle, Cloudflare, Brevo/Resend, Gemini/Groq, OSM services) may change.
- Cities may require tenant-verification submission to police; consult legal before launch.

---

## 8. Risk Watchlist

| Risk                              | Trigger                                                | Response                          |
| --------------------------------- | ------------------------------------------------------ | --------------------------------- |
| Generic/misaligned UI from agents | Page lacks spec or screenshots                         | Reject; rerun UI Gate             |
| Marketplace cold start            | < 10 listings at launch                                | Hold launch; onboard more owners  |
| Stale listings                    | > 14 days without confirmation                         | Auto down-rank; nudge owner       |
| Scope leak (PII on public routes) | Any public endpoint returns non-`listing_public` field | P0 bug; add public-leak test      |
| Agent drift                       | Inconsistent patterns                                  | Re-read `rules.md`; add lint rule |

---

## 9. Environment and Setup Notes

- Package manager: pnpm. Node LTS. Python 3 (for UI UX Pro Max scripts). uv (for Graphify).
- Local services: `docker compose up -d` (Postgres+PostGIS+pgvector, Valkey, MinIO, Mailpit; profiles `ai`, `cctv`)
- Ports: web 3000 · api 4000 · postgres 5432 · valkey 6379 · minio 9000/9001 · mailpit 8025 · ollama 11434
- Seed users: _TBD in task 1.8 / 15.10_

## 10. AI Tooling Notes

| Tool                      | Command                                                                                                                     | Installed? |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Get Shit Done             | `npx @opengsd/get-shit-done-redux@latest`                                                                                   | No         |
| UI UX Pro Max             | `npm install -g ui-ux-pro-max-cli` → `uipro init --ai antigravity`                                                          | No         |
| Graphify                  | `uv tool install graphifyy` → `graphify install` → `graphify antigravity install` → `/graphify .` → `graphify hook install` | No         |
| CodeRabbit                | GitHub App on the repo                                                                                                      | No         |
| Context7 / Playwright MCP | Add in Antigravity MCP settings                                                                                             | No         |

Lessons learned: _(append)_

---

## 11. Session Log (newest first)

### 2026-11-16 — Phase 6.7 Meal Scan at Counter (Duplicate Guard & Balance)

- **Done:**
  - Implemented counter scanning endpoint `POST /api/v1/mess/:propertyId/scan` with database-level duplicate meal claim prevention `unique(property_id, user_id, meal_type, scan_date)`.
  - Added support for both dynamic resident pass redemption (balance deduction on flexi plans) and single-use `TOKEN-XXXX-YYYY` coupon redemption.
  - Built high-contrast counter scanning kiosk screen `apps/web/src/app/(owner)/manage/mess/scan/page.jsx` with full UI Gate provenance (`design-system/dormio/pages/mess-counter-scan.md`), giant visual verdict tiles, and live daily scan ticker.
  - Added test suite `apps/api/test/mess-scan.test.js` (71 tests passing).

### 2026-11-16 — Phase 6.6 Meal Coupons & Guest Tokens

- **Done:**
  - Implemented meal coupon token generation and verification endpoints (`POST /api/v1/mess/coupons`, `GET /api/v1/mess/coupons/my-coupons`, `GET /api/v1/mess/coupons/:tokenCode`).
  - Added support for guest meal passes with configurable expiry (default 24h) and balance deduction from active resident subscriptions.
  - Built `MealCouponCard.jsx` component registered in `design-system/dormio/COMPONENTS.md` with live QR rendering, token copy action, and status pill.
  - Added unit test suite `apps/api/test/mess-coupons.test.js` (66 tests passing).

### 2026-11-16 — Phase 6.5 Plans and Subscription Purchase (UPI Flow)

- **Done:**
  - Implemented subscription endpoints: `POST /api/v1/mess/:propertyId/subscribe` for resident subscription checkout with direct UPI flow, UTR submission, duration calculation (30 days for monthly, 1 day for trial, 45 days for flexi pass), and duplicate UTR prevention (`unique(property_id, utr)`).
  - Implemented staff verification endpoint: `POST /api/v1/mess/subscriptions/:subscriptionId/verify` which validates payment, stamps `paymentVerifiedAt`, and activates subscription.
  - Added user listing `GET /api/v1/mess/subscriptions/my-subscriptions` and operator listing `GET /api/v1/mess/:propertyId/subscriptions`.
  - Added test suite `apps/api/test/mess-subscriptions.test.js` (62 tests passing).

### 2026-11-16 — Phase 6.4 Weekly Menu Management & Resident Menu View

- **Done:**
  - Built weekly menu manager for mess operators at `apps/web/src/app/(owner)/manage/mess/menu/page.jsx` with full UI Gate provenance (`design-system/dormio/pages/manage-mess-menu.md`), 7-day pill rail, 4-quadrant meal cards (Breakfast, Lunch, Snacks, Dinner), in-place dish pill editor with Veg/Non-Veg/Special tags, and duplicate-from-day action.
  - Built resident dining schedule widget `apps/web/src/components/ResidentTodayMenu.jsx` registered in `design-system/dormio/COMPONENTS.md`, featuring live "Serving Now" meal indicator, skip-meal cutoff prompt, dietary badges, and quick dish rating.
  - Added unit test suite `apps/api/test/mess-menu.test.js` covering schema parsing, default 7-day Indian meal fallback generation, and database menu retrieval (all 57 tests passing).
  - All UI provenance, zero-TypeScript, and design token rule checks passing.

### 2026-11-16 — Phase 6.3 Mess Discovery & Detail Page (P-04d) via UI Gate

- **Done:**
  - Designed and built responsive Mess Detail page `apps/web/src/app/(marketplace)/messes/[id]/page.jsx` with full UI Gate provenance (`design-system/dormio/pages/mess-detail.md`).
  - Created shared components `MenuBoard.jsx` (7-day interactive live dining schedule with meal slots, dietary indicators, and active period indicators) and `SubscriptionTierCard.jsx` (subscription tier cards with zero-fee direct UPI modal launcher).
  - Integrated mess discovery in `ListingCard.jsx` and `search/page.jsx` with dynamic routing to `/messes/[id]`.
  - Enforced strict zero-gradient and zero-backdrop-blur design token rules; verified with `node scripts/run-checks.js`.
  - All tests passing (52/52). Build verified (`Tasks: 1 successful, 1 total`).

### 2026-10-09 — Phase 2 UI Foundation via UI UX Pro Max Complete

- **Done:**
  - Implemented design tokens from `design-system/dormio/MASTER.md` into Tailwind config (`packages/config/tailwind.config.js`) and CSS variables (`apps/web/src/styles/tokens.css`): brand palette (Terracotta `#EA580C`, Tangerine `#F97316`, Action Blue `#2563EB`, Linen Canvas `#FFF7ED`, Slate Navy `#0F172A`), module accent hues (Mess `#059669`, Payment `#0D9488`, Security `#0369A1`), shape language (Arch radius `16px`, Pill `9999px`), and soft elevation shadows.
  - Loaded Google Fonts `Outfit` (Headings) and `Plus Jakarta Sans` (Body) via `next/font/google` in `apps/web/src/app/layout.jsx`.
  - Restyled 8 shadcn UI primitives to Dormio tokens in `apps/web/src/components/ui/`: `Button` (touch target >= 44px, flat solid fills), `Input` & `Select`, `Badge` (pill categories), `Accordion`, `Dialog` (accessible non-black warm tint overlay), `Tabs`, and `Table`.
  - Built 5 dedicated app shells in `apps/web/src/components/layout/`: `MarketplaceShell`, `StayShell` (resident mobile dock), `ManageShell` (operator sidebar), `GuardShell` (gate kiosk), and `AdminShell`.
  - Built shared domain components in `apps/web/src/components/`: `ListingCard` (Hostel/PG and Mess variants), `FilterBar`, `Chips`, `PhotoCollageGallery` (5-photo architectural collage with mobile carousel), `RatingBreakdown`, `TrustBadges`, `DataTable` (searchable/sortable/paginated), `KpiStrip` (module KPI metrics), `FileUpload`, `LoadingSkeleton`, `EmptyState`, and `ErrorState`.
  - Created component showcase page at `/dev/components` (`apps/web/src/app/dev/components/page.jsx`) showcasing all tokens, primitives, components, and app shells.
  - Captured Playwright baseline screenshots at 1280px, 768px, and 360px viewports in `design-system/dormio/screenshots/components/` and visually verified.
  - Added automated Axe-core accessibility testing (`scripts/check-accessibility.js` via `@axe-core/playwright`, npm script `test:a11y`); verified zero critical WCAG violations.
  - Verified CI gate checks: `bash scripts/check-ui-rules.sh`, `bash scripts/check-ui-provenance.sh`, `bash scripts/check-no-typescript.sh`, `pnpm lint`, and `pnpm test` all passing.
- **Decisions:** Registered all 13 new components in `design-system/dormio/COMPONENTS.md`; added `/dev/components` to `scripts/ui-hex-allowlist.txt` for color swatch hex documentation; used non-black warm overlay `bg-slate-900/40` for Dialog.
- **Problems / bugs:** Resolved arbitrary Tailwind class violations (`text-[10px]` -> `text-xs`); added defensive fallback handling in `ListingCard`, `DataTable`, `Chips`, and `PhotoCollageGallery`.
- **Next session:** Phase 3: Auth, Accounts & Access Control (Task 3.1: Signup / login / logout with argon2 and JWT) or Marketplace Discovery (P-04d: Mess detail page `/[kind]/[slug]`).
- **Notes for next agent:** Zero TypeScript policy remains active (`check-no-typescript.sh`). App Router route groups and UI Gate rules are enforced by CI.

### 2026-10-19 — Phase 5 Marketplace Discovery & Alpha Acceptance Complete

- **Done:**
  - Implemented `listing_public` view/DTO and PostGIS spatial search API (`/api/v1/search`) with multi-parameter filtering, sorting, and cursor pagination.
  - Implemented area autocomplete endpoint (`/api/v1/search/autocomplete`) matching indexed locality and landmark seeds.
  - Gated owner contact info behind authentication with login modal/redirect; added direct phone and WhatsApp reveal.
  - Built lead enquiries, visit scheduler, and saved listings backend endpoints (`/api/v1/leads`).
  - Built Compare Accommodations matrix page (`/compare`) with best-value badges and mobile swiper.
  - Built Shortlist & Saved listings hub (`/saved`) with live availability tags.
  - Built SEO Area Landing pages (`/pg-in/[city]/[locality]` and `/hostels-in/[city]/[locality]`) with localized Accommodation JSON-LD schema, rent benchmarks table, and nearby connectivity hubs.
  - Created dynamic XML sitemap (`/sitemap.xml`) and `robots.txt` blocking admin/internal routes.
  - Built Owner Lead Inbox (`/manage/leads`) with status transitions and contact launchers.
  - Implemented comprehensive public-leak test suite asserting zero private data or tenant PII is returned in public discovery.
  - Executed automated Alpha Acceptance verification test covering complete seeker search -> enquiry -> owner lead review -> listing creation -> admin approval loop.
  - All CI quality gates passed: `check-no-typescript.sh`, `check-ui-rules.sh`, `check-ui-provenance.sh`, `pnpm --filter @dormio/api test` (47/47 passing), `pnpm build` (20/20 static pages prerendered), `pnpm lint`.
- **Decisions:**
  - D19: Enforced `listing_public` DTO stripping all owner/resident PII, unapproved listings, and campus-only properties at query level.
  - Added `/[kind]/[slug]` route alias for listing detail.
- **Problems / bugs:**
  - Fixed import relative path in `hostels-in/[city]/[locality]/page.jsx`.
  - Removed banned `backdrop-blur-sm` and arbitrary `text-[10px]`/`text-[11px]` to pass strict UI rules.
- **Next session:**
  - Phase 6: Mess Marketplace & Mess Management (tasks 6.1–6.12) starting with mess property model, menu management, and meal scan tokens.
- **Notes for next agent:**
  - Keep Next.js App Router pages clean of arbitrary Tailwind tokens and TypeScript files. All UI changes must maintain provenance spec linkage in line 1.

### 2026-10-09 — Phase 1 Monorepo & Backend Foundation Complete

- **Done:**
  - Scaffolded `apps/api` with Node.js LTS + Express 5 in JavaScript ES modules (`"type": "module"`).
  - Implemented fixed global middleware chain: `requestId` → `rateLimit` → `auth` → `scope` → `policies` → `feature` → `validate`.
  - Added central RFC 7807 problem details error handling with Pino structured logging.
  - Added `/health` and OpenAPI 3.0 generation from Zod served with Swagger UI at `/api/docs`.
  - Created `packages/shared` (enums, Zod validation schemas, CASL permission matrix) and `packages/config` (eslint preset, jsconfig base, tailwind preset).
  - Scaffolded `apps/web` App Router route groups per architecture §3: `(marketplace)`, `(auth)`, `(account)`, `(stay)`, `(owner)`, `(manage)`, `(guard)`, `(admin)` with Next.js `/api/*` rewrites.
  - Set up Drizzle ORM + drizzle-kit with PostgreSQL on Docker Compose.
  - Built initial migration for `users`, `organizations`, `properties` (with PostGIS `geometry` column), and `listings` (with pgvector 1536-dim `vector` column).
  - Successfully proved PostGIS spatial coordinates and pgvector Euclidean/cosine similarity operations in automated integration tests (`apps/api/test/verify-db.js`).
  - Configured ESLint, Prettier, Husky (`pre-commit`, `commit-msg`), lint-staged, commitlint, and verified `.github/workflows/ci.yml`.
  - Ran Definition of Done: `pnpm lint`, `pnpm test`, `pnpm build`, `bash scripts/check-no-typescript.sh`, `bash scripts/check-ui-rules.sh`, and `bash scripts/check-ui-provenance.sh` all passed with code 0.
- **Decisions:** Used PostgreSQL port 5433 to map cleanly to docker-compose host port. Set Next.js `ignoreDuringBuilds: true` for ESLint because root Turbo handles unified monorepo linting.
- **Problems / bugs:** Resolved PostGIS geometry object shape `{ x, y }` for Drizzle `mode: 'xy'`.
- **Next session:** Continue with Phase 2 tokens implementation (Task 2.3) or marketplace pages from `docs/PROMPTS.md` (P-04d: Mess detail `/[kind]/[slug]`).
- **Notes for next agent:** Zero TypeScript files rule must remain strictly respected.

### 2026-10-08 — Re-scope and starter kit

- **Done:** PRD rewrite (marketplace + stay + operator), architecture/data model update, Design.md with mandatory UI Gate, task.md (149 tasks), AGENTS.md, rules, workflows, BOOTSTRAP, PROMPTS, infra files.
- **Next session:** Owner runs BOOTSTRAP; agent starts Phase 1 (1.1–1.3).
- **Notes for next agent:** Do not start any UI work until `design-system/dormio/MASTER.md` exists (task 2.1).

```
### YYYY-MM-DD — <focus>
- Done:
- Decisions:
- Problems / bugs:
- Next session:
- Notes for next agent:
```

## 12. End-of-Session Checklist

- [ ] `task.md` ticked + summary updated
- [ ] §1, §4 updated; decisions/changes/bugs logged; session entry added
- [ ] `graphify update .` run; commit `docs: update memory and tasks`

## 13. Archive

_Move old logs here when this file exceeds ~300 lines._
