# Compare Page — route `/compare`

Purpose / primary action: Side-by-side matrix contrasting up to 3 shortlisted properties across monthly rent, security deposit, sharing types, amenities, curfew policy, safety standards, and verified ratings.
Audience: Students, parents, and working professionals deciding between their top accommodation options.

## UI UX Pro Max evidence

Commands run:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "comparison matrix table property side by side features pricing" --design-system --persist -p "Dormio" --page "compare"` → Pattern: Sticky Column Matrix Table; Style: Data-Dense Clean Flat; Primary `#EA580C`, Accent Blue `#2563EB`, Surface `#FFFFFF`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "table" --domain ux` → Sticky left feature labels column; horizontal swipe on mobile; highlight best price/deposit with green pill; clear remove button per column.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "compare scale" --domain icons` → Phosphor Icons: `Scales`, `Check`, `X`, `ArrowRight`, `Trash`, `Plus`.

Selection rationale:
Comparing PG options in Indian cities is notoriously stressful with hidden costs and strict house rules. This dedicated comparison view lines up all critical variables (rent, deposit, curfew, attached bath, meals) with 100% transparency.

## Composition

Pattern: Sticky Header Column Comparison Matrix with Mobile Horizontal Carousel.
Signature element: "Best Value Pill" automatically highlighting the lowest monthly rent and lowest deposit.

### Layout sketch 360px:

```
[Header: Compare Listings (2/3)]
[Sticky Top Property Card Swiper:
  - Property A (₹8,500/mo) | Property B (₹9,200/mo)]
[Comparison Rows:
  - Monthly Rent
  - Security Deposit
  - Food Included
  - Curfew Time
  - CCTV Monitored
  - Attached Washroom]
[Direct Book/Enquire CTAs at bottom]
```

### Layout sketch 1280px:

```
[Container max-w-7xl mx-auto py-8]:
  [Header with Slot Selector: "Comparing 3 Properties" · [Clear All]]
  [3-Column Table with Sticky Property Headers]:
    - Header Row: Photo thumbnail, title, locality, price tag, [Remove]
    - Financials: Rent, Deposit, Notice Period
    - Room & Facilities: Sharing types, AC, Washroom, Power Backup
    - Safety & Rules: Curfew time, Visitors policy, CCTV
    - Action Row: Sticky [ Book / Enquire ] buttons
```

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
