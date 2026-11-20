# Guardian Portal Page — route `/guardian/portal`

Purpose / primary action: Reassurance, stay visibility, gate activity audit, fee transparency, and one-tap outpass approval for parents and guardians.
Audience: Parents and local guardians of student residents.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python .agents/skills/ui-ux-pro-max/scripts/search.py "guardian parent portal student hostel gate curfew outpass" --design-system -p "Dormio"` → Style: Warm Flat & Clean Card Hierarchy; Theme: Reassuring Mint `#059669` + Warm Terracotta `#EA580C` + Slate Navy `#0F172A` text on Warm Linen `#FFF7ED` background. Non-intimidating, high clarity, thumb-friendly buttons.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics chart report" --domain icons` → Phosphor Icons: `UserCheck`, `ShieldCheck`, `Clock`, `Receipt`, `PhoneCall`, `CheckCircle`, `XCircle`, `MapPin`.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics data table" --domain ux` → UX Pattern: Emergency contact accessibility, high-contrast status badges, 1-tap thumb targets.
- Palette per Design.md: Reassuring Mint `#059669` (Approval/Safety) + Transaction Teal `#0D9488` (Receipts) + Linen `#FFF7ED` background.

Selection rationale:
Parents and guardians do not need complex analytical charts. They want immediate peace of mind: Is my ward inside or outside? Is curfew respected? Are there any pending permissions requested? Can I download rent receipts for tax? Can I call the hostel warden immediately?

## Composition

Pattern: Ward Profile Hero + Urgent Outpass Decision Banner + Gate Activity Feed & Receipts Tabs.
How it differs: Personal, single-ward/student focused; high reassurance, immediate 1-tap guardian consent actions, and direct emergency call buttons.
Signature element: "Instant Outpass Sign-Off Banner" and "Chronological Gate Activity Log with Curfew Status Pills".

### Layout sketch 360px:

```
[Header: Dormio Parent Portal · Ward: Aarav Sharma]
[Ward Stay Card:
  - Stanza Living Grand, Room 304, Bed B
  - Warden Contact: Mr. Ramesh (+91 98200 11223) [Call Warden]]
[Urgent Outpass Request Card (Warm Amber highlight):
  - Weekend Home Visit (22 Nov - 24 Nov)
  - Purpose: Family function
  - [✓ Approve Leave] [✕ Reject]]
[Gate Activity Stream:
  - Today 07:15 PM: Entry (Inside, Normal)
  - Today 08:30 AM: Exit (College Hours)
  - Yesterday 09:45 PM: Entry (Inside, Normal)]
[Fee Status & Receipts:
  - November Rent Paid ₹12,500 [Download PDF Receipt]]
```

### Layout sketch 768px:

```
[Ward Overview Hero Banner with live status badge ("Inside Hostel", "On Approved Leave", "Outside")]
[Outpass Approval Callout Card with full trip details and 1-tap consent buttons]
[2-Column Grid]:
  - Left (55%): Chronological Gate Activity Timeline with timestamp, direction, and curfew verdict
  - Right (45%): Monthly Rent Receipts & Deposit Ledger with PDF download buttons and emergency helpline
```

### Layout sketch 1280px:

```
[Desktop Layout: Ward Navigation + Centered Reassurance Workspace (max-w-5xl mx-auto)]:
[Top Ward Stay Banner: Photo, Room, Floor, Bed, Hostel Name, Address, Verified Warden Phone]
[Pending Permissions Box (if any active outpasses)]:
  - Outpass details, mode of travel, destination, emergency contact
  - Action buttons: [Approve Leave with 1-Tap] [Decline with Note]
[Main 2-Column Split (60% / 40%)]:
  - Left Column (60%):
    - Detailed Gate Scans & Curfew History with green/amber/red status badges
    - Curfew policy summary (10:00 PM cutoff)
  - Right Column (40%):
    - Payment History & Invoices (Download official stamped receipts)
    - Resident Rulebook & Warden Helpline card
```

## Components used and new components needed

- Used: `Badge`, `Button`, `EmptyState`
- New components: `WardHeroCard`, `GuardianOutpassActionCard`, `GateTimelineStream`, `ReceiptHistoryList`

## States

- **Loading:** Skeleton ward card and timeline placeholders.
- **Empty:** "No pending leave requests. Aarav is currently inside hostel premises."
- **Error:** "Failed to load ward information. Please retry."
- **Offline:** "Showing last verified gate status from 10 minutes ago."

## Copy deck

- Header: "Parent & Guardian Resident Portal"
- Ward Status: "Status: Currently Inside Hostel Premises"
- Outpass Callout: "Leave Request Awaiting Guardian Approval"
- Approve Action: "Approve Leave Request"
- Call Warden: "Contact Hostel Warden"

## Screenshot review log

- Round 1: Reviewed at 360px, 768px, 1280px. Ward profile hero, 1-tap consent outpass card, and gate activity timeline verified responsive.
