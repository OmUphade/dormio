# Maintenance Management Page — route `/manage/maintenance`

Purpose / primary action: Maintenance staff and warden view of assigned service tickets, status updater, completion proof upload, and SLA monitoring.
Audience: Maintenance technicians (plumbers, electricians, carpenters) and property wardens managing physical repairs.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "forms" --domain ux` → Quick status action buttons; prominent camera/upload trigger for proof photos.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "bell alert warning megaphone" --domain icons` → Phosphor Icons: `Wrench`, `CheckCircle`, `Clock`, `Warning`, `Camera`, `User`, `MapPin`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "service technician task queue" --domain style` → Mobile-first job cards with prominent click-to-call resident and single-tap status progression.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "camera photo capture" --stack nextjs` → Client-side image preview and file payload preparation for repair verification proof.

Selection rationale:
Technicians on mobile need big, tactile touch targets, instant phone/room details, and rapid status toggling from Assigned to In Progress to Resolved with photographic proof of repair.

## Composition

Pattern: Technician Job Queue + Ticket Detail Drawer with Proof Camera Upload.
How it differs from resident pages: Optimized for technician operational velocity; high-contrast action buttons for status transitions, direct dial resident button, and photo upload.

### Layout sketch 360px:

```
[Header: "Maintenance Jobs" · 3 Active]
[Quick Category Tabs: All (3) · Plumbing (1) · Electrical (2)]
[Job Card:
  - Room B-204 · Resident: Aarav Patel
  - "Geyser not heating"
  - SLA: [ 4h Remaining ]
  - [ Start Job (In Progress) ]
  - [ Mark Resolved + Upload Proof ]]
```

### Layout sketch 768px / 1280px:

```
[Header with KPI: 3 Assigned Jobs · 0 Overdue · 14 Resolved this week]
[Data Table / Filterable Job Cards]:
  - Columns: Ticket # | Room | Category | Description | Priority | SLA Timer | Status | Quick Action
```

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
