# Complaints & Maintenance Page — route `/stay/complaints`

Purpose / primary action: Raise maintenance and facility complaints with photos, track ticket lifecycle with SLA timers, view staff updates, reopen tickets, and rate resolutions.
Audience: Residents logging room/mess issues and viewing resolution progress.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "forms" --domain ux` → Inline validation on description; category chip selection; clear image preview during upload.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "bell alert warning megaphone" --domain icons` → Phosphor Icons: `Wrench`, `Clock`, `CheckCircle`, `WarningCircle`, `ChatCircleText`, `ArrowClockwise`, `Star`, `Camera`, `Plus`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "tickets issues tracker" --domain style` → Color-coded SLA countdown badge (Urgent red, High amber, Medium primary, Low muted); clean stepper timeline.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "complaint modal" --stack shadcn` → Dialog primitive with accessible category grid selector and star rating feedback component.

Selection rationale:
Hostel complaints must show unambiguous progress to eliminate anxiety. SLA countdown timers and color-coded status badges (Open, Assigned, In Progress, Resolved) give residents complete transparency into maintenance turnaround.

## Composition

Pattern: Active Ticket Tracker + "Log New Complaint" Action Drawer + Historical Ticket Timeline.
How it differs from neighbouring pages (`/stay`, `/stay/notices`): Two-way interactive workflow with file attachments, status stepper, internal comments, and post-resolution satisfaction rating.
Signature element: "Live SLA Countdown Timer Pill" and "Before/After Resolution Proof Photo Viewer".

### Layout sketch 360px:

```
[Header: Back to Stay · "Complaints & Service"]
[Floating CTA / Top Button: "+ Raise New Complaint"]
[Active Tickets Tab (2) · Resolved Tab (5)]
[Ticket Card:
  - Category: [ Electrical ] · Priority: [ High ]
  - Title: "Geyser not heating in Room B-204"
  - SLA: [ 18h remaining to resolve ]
  - Status: [ Assigned to Ramesh (Electrician) ]
  - Photo thumbnail
  - [ View Ticket & Timeline ]]
```

### Layout sketch 768px:

```
[Header with Stats KPI: 1 Active Ticket · 0 Escalated · 4.8★ Avg Resolution Rating]
[Split Layout]:
  - Left Column (45%): New Complaint Form / Category selector (Plumbing, Electrical, Wi-Fi, Cleanliness)
  - Right Column (55%): Ticket Stream with Live SLA timer, assigned technician, and status stepper
```

### Layout sketch 1280px:

```
[Container max-w-6xl]:
[KPI Header: Open Tickets (1) · In Progress (1) · Resolved this month (8) · Avg SLA: 6.4 Hours]
[2-Column Grid (7 cols Ticket Stream / 5 cols Raise Ticket / Details Panel)]:
  - Left 7 cols: Filterable Ticket Cards (All, Open, In Progress, Resolved) with expandable timeline
  - Right 5 cols: "Raise a Maintenance Request" card with category tiles, priority selector, photo dropzone, and instant submit
```

## Components used and new components needed

- Used: `Button`, `Badge`, `EmptyState`, `FileUpload`
- New components: `SlaTimerPill`, `ComplaintCategoryTiles`, `ComplaintTimeline`, `ReopenTicketModal`, `RatingFeedbackModal`

## States

- **Loading:** Shimmering ticket skeleton cards.
- **Empty:** "No active complaints! Everything in your room is running smoothly."
- **Error:** "Could not load complaint history. Retry."
- **Offline:** "Showing cached tickets. Creating tickets requires connection."

## Copy deck

- Form title: "Describe the Issue"
- Category choices: "Plumbing", "Electrical", "Wi-Fi / Internet", "Cleanliness", "Carpentry", "Mess & Food"
- Priority notes: "High priority tickets trigger an alert to the duty warden within 30 minutes"
- Reopen CTA: "Issue not resolved? Reopen ticket within 48 hours"

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
