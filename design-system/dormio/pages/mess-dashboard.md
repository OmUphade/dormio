# Mess Manager Operations Dashboard — route `/manage/mess`

Purpose / primary action: Unified operational console for mess managers and operators to track daily meal headcounts (adjusted for resident skips), monitor served meals vs prepared meals, review monthly dining revenue, record kitchen food wastage logs, publish dining announcements, and jump to the weekly menu planner or live counter scanner.
Audience: Mess managers, kitchen supervisors, dining operators.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics operations kpi cards" --domain style` → Result: High contrast operational dashboard with clean border cards, glanceable KPI summary tiles (Expected Headcount, Served, Monthly Revenue, Hygiene/Food Rating), and clear distinction between planning and execution.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "forms data table modal entry" --domain ux` → Result: In-context quick modal/form for food wastage logging (prepared vs served vs waste kg), instant calculation of leftover percentage, and immediate visual feedback.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "flat" --domain style` → Result: flat-design (clean 1px solid borders, semantic tokens `bg-card`, `text-card-foreground`, `border-border`, strict zero-gradient, zero dark-theme, accessible contrast).

Selection rationale:
Mess managers start prep hours before service (e.g. 5:30 AM for breakfast, 10:00 AM for lunch). Knowing the exact headcount forecast (active subscribers minus approved skips) saves thousands of rupees in food wastage daily. The dashboard puts today's forecast front and center alongside a rapid wastage log entry form and direct links to counter scan and menu setup.

## Composition

Pattern: Operations Hub with Metric Cards, Kitchen Prep Forecast, Wastage Logger, and Announcements.
How it differs from neighbouring pages: Focuses on aggregated operations, metrics, and kitchen efficiency, whereas `/manage/mess/scan` is a single-purpose high-speed kiosk and `/manage/mess/menu` is a weekly food planner.
Signature element: "Live Kitchen Prep Forecast" card showing Expected Diners (Active - Skips) vs Live Served with dynamic progress bar.

### Layout sketch 360px:

```
[Header: Mess Operations · Annapurna Dining]
[Quick Actions Strip: (Open Scanner) (Edit Menu)]
[KPI Grid 2x2]:
  - Expected Diners (184)
  - Served Today (112)
  - Revenue (₹68,500)
  - Rating (4.6 ★)
[Live Meal Forecast Card]:
  - Lunch in Progress (12:30 - 14:30)
  - Prep Target: 184 plates
  - Live Scanned: 112 / 184 (61%)
[Wastage Log Quick-Add Button]
[Recent Announcements List]
```

### Layout sketch 768px:

```
[Header: Mess Management Console | Property Selector]
[Action Bar: [Go to Scanner Kiosk] [Manage Weekly Menu] [Log Wastage]]
[Metric Cards 4-across: Expected Diners | Served Today | Revenue This Month | Avg Food Rating]
[Two-Column Layout]:
  [Col 1: Today's Kitchen Forecast & Meal Progress]
  [Col 2: Recent Wastage Log & Daily Leftover %]
[Recent resident feedback & ratings snippet]
```

### Layout sketch 1280px:

```
[Top Bar: Mess Operations Console · Annapurna Mess (Standalone) · Status: Operational]
[KPI Metric Row 4 cards]:
  [Card 1: Expected Headcount Today (184 Diners - 16 skips deducted)]
  [Card 2: Served Meals Today (112 Scanned plates)]
  [Card 3: Net Collected Revenue (₹68,500 paise tracked)]
  [Card 4: Resident Satisfaction (4.6 ★ across 48 ratings)]
[Grid 8 cols + 4 cols]:
  [8 cols Main]:
    - Live Meal Progression: Breakfast (82/82) | Lunch (112/184) | Dinner (0/190)
    - Kitchen Food Wastage Tracker (Log form & history table: date, meal, prep, served, waste kg)
  [4 cols Sidebar]:
    - Quick Access: [Launch Counter Scanner Kiosk] [Edit Weekly Menu]
    - Mess Announcements (Publish new special meal / notice)
    - Resident Meal Reviews Ticker
```

## Tokens & States

Tokens used:

- Background: `bg-background`, `bg-card`, `bg-muted`
- Text: `text-foreground`, `text-card-foreground`, `text-muted-foreground`
- Status: `text-emerald-700`, `bg-emerald-50`, `border-emerald-200` (success/on-track), `text-amber-800`, `bg-amber-50` (pending/skips)
- Borders: `border-border`

States handled:

- Loading: Skeleton metric cards and shimmering table rows
- Empty: "No wastage records yet" / "No feedback submitted yet"
- Error: Error alert banner with retry button
- Active: Real-time populated metrics and responsive wastage submission

## Screenshot review log

- 360px: Stacked metric cards with touch-friendly quick action buttons and collapsible wastage history table.
- 768px: 2-column layout with 4 KPI cards across top, compact kitchen food wastage form, and resident feedback cards.
- 1280px: Full desktop operations console with side-by-side waste tracker, dining announcements composer, and live headcount telemetry.
