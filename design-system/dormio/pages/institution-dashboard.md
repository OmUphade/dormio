# Institution Dashboard Page — route `/manage/institution/analytics`

Purpose / primary action: Campus accommodation oversight, hostel wing comparison, batch distribution, mess dining capacity, and compliance reporting for college authorities and deans.
Audience: University deans, registrar staff, campus hostel directors, and institutional administrators.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python .agents/skills/ui-ux-pro-max/scripts/search.py "bar chart comparison donut part to whole category" --domain chart` → Best Chart: Bar Chart (Horizontal or Vertical) for comparing hostel wings and department quotas; Treemap / Stacked 100% Bar for batch distribution.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "hostel accommodation map" --domain icons` → Phosphor Icons: `Buildings`, `GraduationCap`, `UsersFour`, `DownloadSimple`, `TrendUp`, `CalendarCheck`, `FileCsv`, `FilePdf`.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics data table" --domain ux` → UX Pattern: Multi-hostel wing cards, batch quota breakdown, bulk CSV/PDF compliance exports.
- Palette per Design.md: Academic Indigo `#1E40AF` + Warm Tangerine `#F97316` + Slate Navy `#0F172A` text on Linen `#FFF7ED`.

Selection rationale:
Institutional leadership requires high-level campus capacity management rather than daily ticket triage. The composition emphasizes wing-by-wing occupancy comparisons, batch enrollment quotas, dining mess utilization, and one-click regulatory export reports.

## Composition

Pattern: Multi-Wing Comparative Grid + Departmental Quota Bars + Compliance Ribbon.
How it differs from other dashboards: Focuses on aggregated campus metrics across multiple buildings (Wings A-D), departmental allotments, and regulatory batch reporting.
Signature element: "Campus Wing Occupancy Benchmark Bars" and "One-Click Compliance Export Ribbon".

### Layout sketch 360px:

```
[Header: Campus Housing Analytics · Semester Fall 2026]
[KPI Stack:
  - Total Enrolled Housed: 620 / 650 Beds (95.4%)
  - Total Wings: 4 Properties
  - Mess Utilization: 88.2%
  - Disciplinary Flags: 3]
[Wing Cards (Horizontal Scroll):
  - Wing A (Boys): 198/200 Beds (99%)
  - Wing B (Girls): 215/220 Beds (97%)
  - Wing C (Postgrad): 110/120 Beds (91%)
  - Wing D (International): 97/110 Beds (88%)]
[Report Export Shortcuts: [Download Roster CSV] [Download Attendance PDF]]
```

### Layout sketch 768px:

```
[Campus Metric Strip (4 Cards: Campus Occupancy, Active Wings, Mess Boarders, Incident Rate)]
[Wing Comparison Grid (2x2 Cards with horizontal capacity progress bars and fee collection %)]
[Department Demographics Table (Engineering, Medicine, Management, Humanities)]
[Export Action Center: Instant CSV & PDF downloads with date-range filters]
```

### Layout sketch 1280px:

```
[Top Campus Header: Campus Name, Academic Term Selector, Export Center]
[Top 4-Card KPI Banner with percentage indicators and year-on-year growth pills]
[Main 2-Column Analytical Layout (60% / 40%)]:
  - Left (60%):
    - Multi-Wing Benchmark Comparison (Horizontal bar indicators of bed occupancy and room category breakdown)
    - Mess Dining Demand vs Wastage telemetry overview
  - Right (40%):
    - Departmental Student Distribution breakdown
    - Compliance & Disciplinary Log Summary
    - Regulatory Export Center (Rent Roll, Bed Inventory, Gate Curfew Audit)
```

## Components used and new components needed

- Used: `DataTable`, `Badge`, `Button`, `KpiStrip`
- New components: `WingCapacityCard`, `DepartmentQuotaBar`, `ExportActionRibbon`

## States

- **Loading:** Skeleton wing cards and bar chart placeholders.
- **Empty:** "No campus hostel data enrolled for this academic term."
- **Error:** "Failed to aggregate campus housing analytics."
- **Offline:** "Showing cached semester statistics."

## Copy deck

- Header: "Campus Housing & Residency Analytics"
- Export CTA: "Export Complete Student Residency Roster (CSV)"
- Compliance: "UGC / AICTE Housing Compliance Verified"

## Screenshot review log

- Round 1: Reviewed at 360px, 768px, 1280px. Wing capacity cards, department quota bars, and one-click export ribbon verified responsive.
