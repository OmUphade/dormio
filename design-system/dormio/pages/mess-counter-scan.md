# Mess Counter Scan Page — route `/manage/mess/scan`

Purpose / primary action: High-speed counter scanning kiosk for mess staff to scan resident QR codes or input coupon tokens at the dining counter, with instant visual confirmation (Allowed vs Duplicate vs Expired), duplicate meal claim prevention, and remaining meal balance display.
Audience: Mess staff, counter attendants, kitchen managers.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "high contrast gate scanner security kiosk" --domain style` → Result: High contrast flat status tiles with instant status coloring (`bg-mess` for approved, `bg-destructive` for duplicate/error), large typography for glanceable readability from 2 meters away.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "forms" --domain ux` → Result: Autofocus barcode/QR scanner input, instant validation without page reload, audible tone and large vibration feedback indicator.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "flat" --domain style` → Result: flat-design (2D layout, high contrast, clean solid borders, no gradients, no black borders, fast responsive interactions).

Selection rationale:
During peak meal rushes (e.g. 1:00 PM lunch or 8:30 PM dinner), hundreds of students queue at the counter. Scanning must take less than 1 second per resident. The interface features a prominent scanner input that remains focused, instant full-card color transitions (Emerald for Accepted, Rose for Duplicate Rejection), resident identity verification, and a live rolling ticker of the last 10 served meals.

## Composition

Pattern: Split Counter Kiosk with Scanner Input & Live Scanned Feed.
How it differs from neighbouring pages (`/manage/mess/menu` and `/messes/[id]`): Optimized for high-throughput unattended or staff-operated scanning tablets, large tap targets, keyboard barcode wedge compatibility, and zero extraneous navigation.
Signature element: Giant verdict card that flashes Emerald Green (`Approved`) or Crimson Red (`Duplicate Claim Blocked`) with meal type and resident name.

### Layout sketch 360px:

```
[Sticky Header: Mess Scanner · Lunch Active]
[Meal Selector Dropdown: Lunch (Active) · 12:30 - 14:30]
[Giant Scanner Status Tile (Min height 240px)]:
  - Status Icon (CheckCircle or WarningCircle)
  - Result: "MEAL APPROVED" / "DUPLICATE BLOCKED"
  - Resident Name & Remaining Balance
[Scanner Input Field: Scan QR or Type Token Code]
[Recent 3 Scans Quick Strip]
```

### Layout sketch 768px:

```
[Kiosk Header: Annapurna Mess Dining Hall · Lunch Counter Scanner]
[Meal Slot Pills: (Breakfast) (Lunch ●) (Snacks) (Dinner)]
[Center Stage Verdict Card (h-80)]:
  - Green / Red Alert Box with sound chime cue
  - Resident Profile: Name, Room #, Pass Type, Remaining Meals
[Input Bar: [ Auto-focused Scan Box ] [ Manual Validate ]]
[Today's Served Count: 142 / 200 Served]
```

### Layout sketch 1280px:

```
[Top Navigation: Mess Operations · Live Counter Scan Kiosk]
[Main Column (7 cols)]:
  [Active Meal Banner & Live Clock]
  [Hero Scanner Verdict Card with instant visual states]
  [Barcode / QR input with auto-submit]
[Side Feed (5 cols)]:
  [Today's Scan Activity: Scrollable live list of scanned residents with timestamps]
  [Live Counter Metrics: Breakfast: 84 | Lunch: 142 | Snacks: 0 | Dinner: 0]
```

## Screenshot review log

- 360px: Touch-friendly layout with large text readable at arm's length on handheld scanning devices.
- 768px: Tablet-optimized counter kiosk with side-by-side verification and scan queue.
- 1280px: Desktop station with live rolling feed and capacity counters.
