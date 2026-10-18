# Saved Listings Page — route `/saved`

Purpose / primary action: Personal shortlist hub where seekers review bookmarked hostels, PGs, and messes, check real-time availability updates, and initiate visits or booking enquiries.
Audience: Seekers managing their active shortlist.

## UI UX Pro Max evidence

Commands run:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "saved shortlisted favorites bookmarks property grid" --design-system --persist -p "Dormio" --page "saved"` → Pattern: Card Grid with Quick Action Tray; Style: Clean Modern Flat; Primary `#EA580C`, Surface `#FFFFFF`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "ecommerce" --domain ux` → Visual empty state with direct link to trending areas; instant removal with undo snackbar; "Compare Selected" bulk action.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "heart bookmark" --domain icons` → Phosphor Icons: `Heart`, `BookmarkSimple`, `Trash`, `Scales`, `ShareNetwork`.

Selection rationale:
Seekers save multiple options over days before booking. This dedicated board presents live availability badges (e.g. "Only 1 bed left in Double sharing") and empowers 1-click comparison or enquiries.

## Composition

Pattern: Responsive 3-Column Card Grid with Header Actions ("Compare All", "Share Shortlist").
Signature element: "Live Availability Pill" reflecting real-time inventory on saved cards.

### Layout sketch 360px:

```
[Header: My Shortlist (3 saved)]
[Saved Listing Card 1:
  - Photo, Title, Locality, Rent
  - Availability Badge
  - [ Enquire ] [ Remove ]]
[Saved Listing Card 2...]
```

### Layout sketch 1280px:

```
[Container max-w-7xl mx-auto py-8]:
  [Header: "Saved Accommodations" · [ Compare Top 3 ] · [ Share Shortlist ]]
  [3-Column Responsive Grid of Listing Cards]:
    - Full photo thumbnail, price tag, verified badge
    - Quick actions: Enquire, Schedule Visit, Remove
```

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
