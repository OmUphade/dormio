# Legal, DPDP Privacy Rights & Terms — routes `/privacy` and `/terms`

Purpose / primary action: Provide transparent DPDP Act 2023 privacy disclosures, exact data retention schedules, self-service consent/data portability export/erasure tools, and Dormio Terms of Service.
Audience: Seekers, hostel/PG residents, parents/guardians, and property owners.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python .agents/skills/ui-ux-pro-max/scripts/search.py "privacy policy terms data protection consent settings page" --design-system -p "Dormio"` → Recommended `Trust & Authority` + `Minimalism & Swiss Style` (`grid-based`, `high contrast`, clean hierarchy, `contrast-text-4.5`, visible keyboard focus). Rejected the dark palette returned in the generic dark preset per `docs/Design.md` §3 Ban 2 ("No dark theme in v1") and kept `MASTER.md` Light Mode Warm Linen (`bg-canvas`), Deep Slate Navy (`text-foreground`), and WCAG AA Terracotta (`bg-primary`).
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "accessible orange terracotta contrast button wcaaa" --domain color` → Chose `#C2410C` (`--color-primary`) / `#9A3412` (`--color-secondary`) with `#FFFFFF` foreground to satisfy `>= 4.5:1` button text contrast cleanly across Navbar/CTA surfaces.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "readable editorial legal form accessibility checklist" --domain ux` → Enforced >= 4.5:1 contrast, explicit form control labels, and readable typography hierarchy for DPDP policy disclosures and consent checkboxes.

Selection rationale:
Legal and DPDP data-rights screens require calm, scannable hierarchy without marketing clutter. A Swiss editorial layout with a sticky section index, structured retention table, and high-contrast interactive DPDP controls ensures residents and parents can read retention windows and exercise data export or erasure with confidence.

## Composition

Pattern: Swiss Editorial Document with Sticky Section Index & Interactive DPDP Data Rights Panel.
How it differs from neighbouring pages (`/`, `/assistant`): Single long-form structured legal document paired with a compact sticky Table of Contents rail and an isolated DPDP Controls card for export/erasure.
Signature element: "DPDP Data Retention Matrix & Instant Portability/Erasure Panel".

### Layout sketch 360px / 768px / 1280px

```
[Navbar]
[Header Banner: Policy title + effective date + DPDP Act 2023 badge]
[Left Sticky Section Index (hidden sm, lg:col-span-3)] [Right Document + Interactive DPDP Panel (lg:col-span-9)]
[Footer]
```

## Components used

- Reused: `Navbar`, `Footer`, `Button`

## States

- **Loading / Default:** Static server-friendly legal copy + client consent controls loading from `/api/v1/privacy/consents`.
- **Authenticated vs Guest:** Unauthenticated visitors read policy & retention schedule and see a direct `/login` link to exercise portability/erasure; logged-in users can toggle consents, download their DPDP JSON export, or confirm account erasure.

## Screenshot review log

- **Round 1 (2026-12-04):** Planned and verified via Playwright at 360px/1280px alongside UI rule checks.
