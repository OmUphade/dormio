# Platform Admin Dashboard Page — route `/admin/dashboard`

Purpose / primary action: Marketplace liquidity, KYC verification pipeline, moderation queue, GMV monitoring, and regional supply/demand health for Dormio platform administrators.
Audience: Platform operations team, trust & safety managers, and Dormio leadership.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics charts" --domain chart` → Chart: Line Chart (time-series GMV and active listing growth) + Performance Bullet Bars for verification SLA.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics chart report" --domain icons` → Phosphor Icons: `ChartLine`, `ShieldAlert`, `Storefront`, `CheckCircle`, `MapPin`, `CurrencyInr`, `UserCheck`.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics data table" --domain ux` → UX Pattern: Action triage queue, multi-city data density, status filters.
- Palette per Design.md: Deep Slate Navy `#0F172A` (Platform Admin module) + Action Blue `#2563EB` + Verified Green `#16A34A` on Warm Linen `#FFF7ED`.

Selection rationale:
Platform administrators oversee platform-wide health, growth metrics, and trust safety. The composition balances high-level GMV & listing velocity with urgent operational queues (pending owner KYC documents, reported reviews, flagged listings).

## Composition

Pattern: Macro Metrics Grid + Operational Triage Funnel (KYC, Listings, Moderation) + City Heat Matrix.
How it differs: Focuses on network-level metrics, multi-city marketplace health (Pune, Bengaluru, Kota), and platform trust enforcement.
Signature element: "Platform Liquidity Funnel" and "Trust & Moderation Action Center".

### Layout sketch 360px:

```
[Header: Dormio Central Admin · Platform Health]
[Platform Pulse Stack:
  - Total Listings Live: 148 (+12 this week)
  - Pending Approvals: 6 [Review]
  - Monthly GMV: ₹42.8L
  - Flagged Reports: 2 Urgent]
[Urgent Moderation & KYC Action Stream]
[City Distribution Cards: Pune (82), Bengaluru (44), Kota (22)]
```

### Layout sketch 768px:

```
[Top Macro KPI Row: Live Properties, Pending Verifications, Active Seekers, Monthly GMV]
[2-Column Operational Grid]:
  - Left (55%): Pending Verification Queue (Owner KYC documents and listing review cards)
  - Right (45%): Open Moderation Incident Queue with [Hide Content] / [Suspend Listing] actions
[City Marketplace Breakdown Table]
```

### Layout sketch 1280px:

```
[Desktop Layout: Central Admin Navigation + Full Workspace]:
[Top KPI Banner (4 Cards): Verified Listings (148) · Total Platform Beds (2,450) · 30-Day GMV (₹42.8 Lakh) · Seeker Leads (1,280)]
[Main 3-Section Workspace]:
  - Section 1: Verification & Compliance Funnel (Owner KYC, FSSAI Mess certs, fresh listings awaiting approval)
  - Section 2: Trust & Moderation Action Desk (Reported listings and reviews with direct resolution tools)
  - Section 3: Regional Marketplace Liquidity (City-wise listings, average rent, booking conversion rate)
```

## Components used and new components needed

- Used: `DataTable`, `Badge`, `Button`, `KpiStrip`, `RatingBreakdown`
- New components: `PlatformFunnelCard`, `ModerationTriageDesk`, `RegionalLiquidityTable`

## States

- **Loading:** Skeleton macro cards and table row placeholders.
- **Empty:** "All clear! Zero pending KYC verifications or unresolved moderation tickets."
- **Error:** "Failed to load platform analytics telemetry."
- **Offline:** "Showing cached network snapshot."

## Copy deck

- Header: "Platform Operations & Marketplace Health"
- Verification Queue: "Owner KYC & Listing Verification Queue"
- Moderation Queue: "Safety, Abuse & Spam Moderation Tickets"

## Screenshot review log

- Round 1: Reviewed at 360px, 768px, 1280px. Platform liquidity funnel, moderation triage desk, and regional matrix verified responsive.
