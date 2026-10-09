# Phase 2 Plan: UI Foundation via UI UX Pro Max

**Phase Goal:** Implement the Dormio Design System foundation from `design-system/dormio/MASTER.md` into code: Tailwind configuration, CSS variables, `next/font` Google fonts (Outfit + Plus Jakarta Sans), restyled shadcn/ui primitives, app shells (marketplace, stay, manage, guard, admin), shared components (ListingCard, FilterBar, Gallery, RatingBreakdown, TrustBadges, MapView, DataTable, KpiStrip, Chips, Empty/Error/Skeleton, FileUpload), `/dev/components` interactive showcase page with Playwright baseline screenshots (360/768/1280), axe accessibility verification, and CI automation.

## Tasks & Acceptance Criteria

### Task 2.3: Implement tokens into Tailwind & CSS Variables
- Align `apps/web/src/styles/tokens.css` with `MASTER.md` §2:
  - Core colors, surfaces, borders, ring, and feedback colors.
  - Distinct module colors: `--color-hostel` (`#EA580C`), `--color-mess` (`#059669`), `--color-payment` (`#0D9488`), `--color-security` (`#0369A1`), `--color-notice` (`#D97706`), `--color-ai` (`#2563EB`).
  - Spacing scale (`--space-1` to `--space-16`), radius scale (`--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-arch`, `--radius-pill`), and elevation shadows.
- Verify `packages/config/tailwind.config.js` and `apps/web/tailwind.config.js` map these semantic utilities cleanly.

### Task 2.4: Fonts via `next/font`
- In `apps/web/src/app/layout.jsx`, load Google Fonts:
  - `Outfit` for headings (`--font-heading`).
  - `Plus Jakarta Sans` for body (`--font-body`).
- Apply `--font-heading` and `--font-body` to `<html>` and `<body>` without layout shift.

### Task 2.5: Restyled shadcn/ui Primitives
- Create accessible, headless Radix-like UI primitives styled with Dormio tokens in `apps/web/src/components/ui/`:
  - `button.jsx` (primary, secondary, outline, ghost, with min 44px touch targets).
  - `input.jsx` (form input with warm focus ring).
  - `badge.jsx` (pill badges with module colors).
  - `dialog.jsx` (accessible modal dialog without black backdrop/blur).
  - `accordion.jsx` (accessible collapsible panels).
  - `select.jsx` (custom accessible dropdown).
  - `tabs.jsx` (pill and line tabs with active indicator).
  - `table.jsx` (accessible table markup with clean borders).

### Task 2.6: App Shells
- `MarketplaceShell` (`apps/web/src/components/layout/MarketplaceShell.jsx`): Top navbar + category bar + footer.
- `StayShell` (`apps/web/src/components/layout/StayShell.jsx`): Resident mobile bottom navigation bar (Home, Rent, Food, Pass, Support).
- `ManageShell` (`apps/web/src/components/layout/ManageShell.jsx`): Property operator sidebar (Occupancy, Residents, Bookings, Rent, Mess, Gate).
- `GuardShell` (`apps/web/src/components/layout/GuardShell.jsx`): Gate scanner full-screen header & quick status banner.
- `AdminShell` (`apps/web/src/components/layout/AdminShell.jsx`): Platform verification and moderation bar.

### Task 2.7: Shared Components
- Shared components in `apps/web/src/components/`:
  - `ListingCard.jsx` (supporting both Hostel/PG variant and Mess meal variant).
  - `FilterBar.jsx` (horizontal sticky rail with active filter pills and counter).
  - `Gallery.jsx` (`PhotoCollageGallery.jsx` 5-photo collage with modal lightbox).
  - `RatingBreakdown.jsx` (multidimensional score bars and verified resident reviews).
  - `TrustBadges.jsx` (verified owner, CCTV, zero brokerage, direct UPI).
  - `MapView.jsx` (MapLibre/OSM canvas with price pins and clustering).
  - `DataTable.jsx` (sortable, paginated table with empty state).
  - `KpiStrip.jsx` (metric summary cards with trend badges and module color accents).
  - `Chips.jsx` (amenity and filter chip selection pills).
  - `EmptyState.jsx`, `ErrorState.jsx`, `LoadingSkeleton.jsx`.
  - `FileUpload.jsx` (drag-and-drop document/photo upload with preview and progress).
- Register all components in `design-system/dormio/COMPONENTS.md`.

### Task 2.8: Component Showcase `/dev/components` & Playwright Baselines
- Create showcase page `apps/web/src/app/dev/components/page.jsx` demonstrating all tokens, primitives, shells, and shared components with interactive state toggles.
- Add Playwright baseline screenshot captures at 360px, 768px, and 1280px in `design-system/dormio/screenshots/components/`.
- Review screenshots against `docs/Design.md` §8.

### Task 2.9: UI Gate Automation & Accessibility (axe-core)
- Install `@axe-core/playwright` and create automated accessibility test `apps/web/tests/accessibility.spec.js`.
- Ensure `bash scripts/check-ui-rules.sh` and `bash scripts/check-ui-provenance.sh` pass.
- Update `design-system/dormio/COMPONENTS.md` and `design-system/dormio/PAGES.md`.
- Tick tasks in `docs/task.md` and update `docs/memory.md`.
