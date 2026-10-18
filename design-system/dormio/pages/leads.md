# Owner Lead Inbox Page — route `/manage/leads`

Purpose / primary action: High-velocity lead management console for property owners and wardens to process prospective student/guest enquiries, follow up on scheduled visits, and transition prospects through the booking funnel.
Audience: Hostel, PG, and mess operators managing booking enquiries.

## UI UX Pro Max evidence

Commands run:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "leads enquiry pipeline crm inbox guest booking request" --design-system --persist -p "Dormio" --page "leads"` → Pattern: Status-Filtered Inbox with Quick Response Tray; Style: Clean Operational Flat; Primary `#EA580C`, Accent `#0D9488`, Canvas `#F8FAFC`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "real estate crm" --domain ux` → Quick WhatsApp / phone dialer shortcuts; visible requested move-in date countdown; inline status update without page reload; filter by stage (New, Contacted, Visited, Converted, Lost).
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "crm leads communication" --domain icons` → Phosphor Icons: `ChatCircleDots`, `PhoneCall`, `CalendarCheck`, `UserCheck`, `Funnel`, `CheckCircle`, `XCircle`, `Clock`.

Selection rationale:
Hostel owners receive enquiries during admission and college placement rush seasons. Speed of response determines conversion. The lead inbox prioritizes 'NEW' leads with quick WhatsApp / call actions and straightforward stage transitioning.

## Composition

Pattern: Top Metric Ribbon + Filter Tabs (All, New, Contacted, Visited, Converted) + Interactive Lead Cards with inline status dropdown.
Signature element: "Quick Contact Bar" with 1-click WhatsApp web link and phone launcher.

### Layout sketch 360px:

```
[Header: Leads & Enquiries (12 active)]
[Tabs: All (12) · New (4) · Scheduled Visits (3)]
[Lead Card:
  - Seeker Name: Rahul Sharma (Interested in Double AC)
  - Requested Move-in: 1 Nov 2026
  - [ WhatsApp ] [ Call: 9876543210 ]
  - Status Dropdown: [ NEW ▾ ]
  - Notes: Looking for quiet study room]
```

### Layout sketch 1280px:

```
[Sidebar Navigation: Properties · Inventory · Leads (4 New) · Payments]
[Top KPI Ribbon: Total Leads (28) · Response Rate (92%) · Visits Scheduled (5) · Converted (11)]
[Filter & Search Bar: Search by name/phone · Stage Filter · Property Selector]
[Table / Card Stream]:
  - Seeker details (Name, contact revealed, requested sharing)
  - Property name & unit interest
  - Move-in date & timestamp
  - Direct Action buttons: WhatsApp / Phone / Schedule Visit
  - Pipeline Status selector: [ NEW | CONTACTED | VISITED | CONVERTED | LOST ]
```

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
