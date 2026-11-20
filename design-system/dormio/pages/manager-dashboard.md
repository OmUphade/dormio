# Manager / Warden Dashboard Page — route `/manage/warden`

Purpose / primary action: Operational security, student well-being, and SLA command console for hostel wardens, security heads, and facility managers.
Audience: Wardens, assistant wardens, and campus facility managers.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python .agents/skills/ui-ux-pro-max/scripts/search.py "warden hostel manager operational dashboard curfew complaints outpass" --design-system -p "Dormio"` → Style: Minimalism & Swiss Style; Theme: Security Navy `#0369A1` (Security module) + Deep Slate Navy `#0F172A` on Warm Linen `#FFF7ED` background. High contrast, clear numbers, real-time alert badges.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics charts" --domain chart` → Chart: Performance vs Target Bullet Chart & Anomaly Alert Line/Stream; Secondary: SLA countdown meters with high-contrast alert markers.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics chart report" --domain icons` → Phosphor Icons: `ShieldCheck`, `Clock`, `WarningTriangle`, `Door`, `Users`, `CheckSquare`, `FileText`.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "dashboard analytics data table" --domain ux` → UX Pattern: Actionable triage streams, countdown SLA badges, horizontal scroll cards for mobile, bulk verification.

Selection rationale:
Wardens operate under high time sensitivity (curfew hours, maintenance emergencies, parent calls). Unlike property owners who focus on revenue and leases, the warden console prioritizes real-time safety, curfew breaches, pending outpass decisions, and SLA countdowns on repairs.

## Composition

Pattern: Live Operational Command Center (Status Pill Bar + 3-Stream Operational Grid).
How it differs from `/owner/dashboard`: Owner dashboard focuses on financial revenue & floor occupancy; Warden dashboard focuses on active residents, curfew status, SLA countdown timers, and gate traffic.
Signature element: "SLA Urgency Badges" with dynamic countdown indicators and real-time gate scan feed.

### Layout sketch 360px:

```
[Header: Warden Console · Property Switcher]
[Security Pulse Card:
  - Inside: 142 | Outside: 14 | Late/Breach: 2
  - Curfew: Active at 10:00 PM]
[Quick Action Banner: 2 Outpasses awaiting Warden sign-off [Review]]
[Tab Switcher: (SLA Tickets) (Outpasses) (Gate Feed)]
[Active Tab Content Stream with high-contrast status cards]
```

### Layout sketch 768px:

```
[Top Security Status Ribbon: In Campus (142), Outside (14), Curfew Breaches (2), Pending Outpass (5)]
[2-Column Grid]:
  - Left (50%): Complaints SLA Countdown Queue with priority tags and timer pills
  - Right (50%): Active Outpasses & Today's Real-time Gate Log Stream
```

### Layout sketch 1280px:

```
[Desktop 3-Column Command Center (33% / 34% / 33%)]:
[Top Security KPI Strip: Total Residents (156) · Currently In (142) · On Outpass (12) · Late Flags (2) · SLA Breach Risk (1)]
[Grid]:
  - Column 1 (SLA Maintenance): Tickets ranked by remaining SLA time; [Assign Technician] / [Verify Fix]
  - Column 2 (Outpass & Leave Registry): Student name, destination, expected return, guardian consent status, [1-Click Approve]
  - Column 3 (Real-Time Gate Activity): Live stream of gate scans (IN/OUT), with amber/red curfew breach flags and visitor badges
```

## Components used and new components needed

- Used: `Badge`, `Button`, `DataTable`, `EmptyState`
- New components: `SlaTimerBadge`, `CurfewStatusStrip`, `GateActivityStream`, `OutpassApprovalCard`

## States

- **Loading:** Skeleton stream cards with shimmering lines.
- **Empty:** "No active curfew breaches or open maintenance tickets. Campus all clear."
- **Error:** "Failed to load operational warden data. Reconnect to retry."
- **Offline:** "Offline mode: Showing cached roll call from 15 mins ago."

## Copy deck

- Header: "Warden Operations & Resident Safety"
- Curfew Alert: "Curfew Active (10:00 PM - 06:00 AM)"
- Breach Notice: "Curfew Breach: Returned 42 mins past cutoff"
- Approve Outpass: "Sign-Off Outpass"

## Imagery needs

- Clean SVG status indicators, resident thumbnail avatars, and verified checkmark badges.

## Screenshot review log

- Round 1: Reviewed at 360px, 768px, 1280px. Status pill bar, SLA countdown meters, outpass approval card, and real-time gate log stream layout verified responsive and accessible.
