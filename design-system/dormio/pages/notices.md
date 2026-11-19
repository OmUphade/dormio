# Notices Page — route `/stay/notices`

Purpose / primary action: Display official property circulars, pinned bulletin announcements, audience-filtered notices, and emergency broadcasts with mandatory read acknowledgment.
Audience: Residents and staff staying informed of hostel/PG operations, maintenance cutoffs, rules, and alerts.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "notifications" --domain ux` → Transient banner/alert guidance; clear unread vs acknowledged status indicators.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "bell alert warning megaphone" --domain icons` → Phosphor Icons: `Megaphone`, `PushPin`, `WarningCircle`, `Warning`, `CheckCircle`, `Clock`, `ShieldWarning`, `DownloadSimple`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "announcements feed cards" --domain style` → Visual hierarchy: sticky emergency alert at top, pinned circulars with warm accent borders, chronological card stream.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "alerts" --stack nextjs` → Real-time SSE alert banner with auto-reconnect and instant acknowledgment mutation.

Selection rationale:
Official property announcements require high visual hierarchy: critical emergency alerts flash at the very top with immediate acknowledgment CTAs; pinned administrative notices stay sticky above standard routine updates; circulars require verifiable acknowledgment tracking.

## Composition

Pattern: Emergency Banner + Pinned Highlights + Chronological Notice Stream with Audience Filter Tabs.
How it differs from neighbouring pages (`/stay`, `/stay/rent`): Information broadcast and compliance hub rather than transactional checkout or personal status deck; card feed with category tags, attachment previews, and acknowledgment tracking.
Signature element: "Sticky Emergency Broadcast Banner" with high-contrast warning badge and 1-click "Acknowledge Notice" action.

### Layout sketch 360px:

```
[Header: Back to Stay · "Notice Board"]
[Emergency Alert Card (Red tint):
  - Warning icon · "Water supply shutoff from 2 PM to 5 PM"
  - [ Acknowledge Receipt ]]
[Audience Chips: All · Floor 2 · Mess · General]
[Notice Card (Pinned):
  - Pin icon · "Diwali Break & Gate Curfew Timings"
  - Date & Warden signature
  - Attachment: [ Rules_Oct.pdf ]]
[Notice Card (Routine):
  - "Wi-Fi Router Maintenance on Block B" · 2 hours ago]
```

### Layout sketch 768px:

```
[Header with Property Notice Counter: 4 Active · 1 Acknowledgment Required]
[Audience Selector Filter Bar (All, Block B, Dining, Administrative)]
[Pinned Announcement Showcase (Full width card with highlighted border)]
[2-Column Feed:
  - Left: Main Circular Stream with expandable read details
  - Right: Quick Links (House Rules PDF, Warden Contacts, Emergency Contacts)]
```

### Layout sketch 1280px:

```
[Container max-w-6xl]:
[Emergency Broadcast Alert Header Bar]
[Filter Bar with Search & Target Audience Dropdown: All Residents, Block B, Floor 2]
[Grid Layout (8 cols Stream / 4 cols Sidebar)]:
  - Left 8 cols:
    - Pinned Circulars (Amber/Terracotta highlight bar)
    - Routine Notice Cards with author avatar, time ago, full body, file attachments, and acknowledgment button
  - Right 4 cols:
    - Circular Compliance Box (You have acknowledged 8/9 circulars)
    - Important Helplines & Warden on duty
```

## Components used and new components needed

- Used: `Badge`, `Button`, `EmptyState`
- New components: `EmergencyBanner`, `NoticeCard`, `AudienceFilterPills`, `AcknowledgmentButton`, `CircularDrawer`

## States

- **Loading:** Skeleton notice cards with shimmering lines.
- **Empty:** "No new notices posted for your block."
- **Error:** "Could not load notice board. Please retry."
- **Offline:** "Showing cached notices. Live acknowledgment requires internet."

## Copy deck

- Banner: "Critical Notice: Scheduled electrical shutdown today 3:00 PM – 6:00 PM"
- Action: "Acknowledge & Mark Read"
- Acknowledged: "Acknowledged on 20 Oct, 02:15 PM"
- Pinned: "Pinned by Warden Office"

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
