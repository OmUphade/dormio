# Admin Verification Page — route `/admin/verification`

Purpose / primary action: Backoffice moderation console for platform administrators to review owner KYC submissions and verify new property listings before public marketplace indexing.
Audience: Platform admins and moderation staff.

## UI UX Pro Max evidence

Commands run:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "admin review moderation queue audit verification approve reject" --design-system --persist -p "Dormio" --page "admin-verification"` → Pattern: Dual Tab Queue with Inspection Split View; Style: High-Density Flat Admin; Primary `#EA580C`, Danger Red `#DC2626`, Success Emerald `#16A34A`, Surface `#FFFFFF`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "table" --domain ux` → Clear status pills; sticky action column; keyboard shortcuts for approve/reject; modal reason prompt on rejection.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "admin moderation" --domain icons` → Phosphor Icons: `Check`, `X`, `Eye`, `FileText`, `ShieldAlert`, `Clock`.

Selection rationale:
Platform administrators require speed and clarity. Dual tabs ("Owner KYC" and "Property Listings") present pending queues with key verification metrics, document inspection previews, and single-click approval or structured rejection.

## Composition

Pattern: Split Admin Workspace with Tab Filter and Detailed Review Drawer.
Signature element: "Instant Document Inspector" and Rejection Reason modal.

### Layout sketch 360px:

```
[Header: Admin Moderation Console]
[Tabs: (Pending KYC: 4) (Pending Listings: 7)]
[Queue Cards List:
  - Property Title & Location
  - Owner Name & Registered Type
  - [ Review & Inspect ] Button]
```

### Layout sketch 1280px:

```
[Container max-w-7xl mx-auto py-8]:
  [Header with Metrics: 4 Owner Verifications · 7 Listings in Review]
  [Tabs: Owner KYC | Property Listings]
  [Data Table:
    - ID, Entity Name, Kind, Submitter, Submitted At, Document Link, Actions ([Approve] [Reject])]
  [Review Modal / Drawer for detailed photo, amenity, and rule inspection]
```

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
