# Offline Fallback Shell & PWA Install Banner — route `/~offline`

Purpose / primary action: Graceful offline fallback page when connectivity drops, guiding residents and guards directly to cached My Stay QR pass, cached dining menu, cached notices, or the Guard Offline Scan Queue.
Audience: Mobile residents and hostel gate guards experiencing intermittent 4G/campus WiFi dropouts.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python .agents/skills/ui-ux-pro-max/scripts/search.py "offline reconnect fallback screen mobile pwa" --design-system -p "Dormio"` → Returned `Flat Design` (`cost:low`, clean lines, large touch targets, fast loading, minimal icons); rejected the skill's dark `#020617` background per `docs/Design.md` §3 Ban 2 ("No dark theme in v1") and kept `MASTER.md` Light Mode Warm Linen (`bg-canvas` `#FFF7ED`) + Slate Navy (`text-foreground` `#0F172A`) + Terracotta (`text-primary` `#EA580C`).
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "flat clean editorial card" --domain style` → `flat-design` (no gradients, no black, crisp borders, icon-heavy clarity).
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "notifications performance optimization" --domain ux` → Auto-dismiss transient feedback; avoid loading heavy assets offline; prioritize essential cached shortcuts.
- `python .agents/skills/ui-ux-pro-max/scripts/search.py "wifi offline bell install download" --domain icons` → Phosphor Icons: `DownloadSimple`, `Bell` (plus `@phosphor-icons/react` `WifiSlash`, `QrCode`, `ArrowClockwise`, `ShieldCheck`).

Selection rationale:
An offline page must load instantaneously with near-zero payload and zero heavy external assets. A centered arched status card (`rounded-arch`) over Warm Linen (`bg-canvas`) immediately explains offline status and offers 44px+ buttons to open cached My Stay data or retry connection.

## Composition

Pattern: Centered Arched Offline Status Card + 3 Cached Offline Shortcut Tiles.
How it differs from neighbouring pages (`/` and `/stay`): Zero multi-column sidebar or remote images; single lightweight self-contained shell optimized for offline precaching.
Signature element: "Cached Offline Resources Grid" linking straight to My Stay QR/Menu, Notices, and Guard Offline Queue.

### Layout sketch 360px / 768px / 1280px:

```
[Navbar]
[Centered Arched Card (max-w-xl mx-auto):
  - Offline WifiSlash Icon
  - "You are currently offline"
  - Retry Connection button (44px)
  - Cached Shortcuts: (My Stay & QR Pass) (Cached Notices) (Guard Scan Queue)]
```

## Components used and new components needed

- Used: `Navbar`, `Footer`
- New components: `PwaInstallBanner` (`apps/web/src/components/PwaInstallBanner.jsx`)

## States

- **Loading / Reconnecting:** Spinner or subtle text state when testing connectivity.
- **Empty / Offline:** Default view guiding users to cached pages.
- **Error:** Retry button remains accessible if browser `navigator.onLine` stays `false`.

## Copy deck

- Headline: "You are offline — Dormio cached essentials ready"
- Install Banner: "Install Dormio App for instant QR gate pass, offline scans & emergency alerts."

## Imagery needs

- Lightweight inline SVG Phosphor icons only (`WifiSlash`, `QrCode`, `Bell`, `DownloadSimple`).

## Screenshot review log

- **Round 1 (2026-12-04):** Captured 360px and 1280px screenshots (`horizontalOverflow=false`). Found `PwaInstallBanner` overlapping the `Guard Queue` card at 360px and rendering without action buttons when `Notification.permission === 'denied'` and `beforeinstallprompt` had not fired.
- **Round 2 (2026-12-04):** Fixed `PwaInstallBanner` to suppress itself on `/~offline` or when `navigator.onLine` is `false` and whenever neither install nor default push prompt is actionable. Rebuilt `apps/web` and recaptured `360.png`, `768.png`, and `1280.png` (`horizontalOverflow=false`, `bannerCount=0`). Inspected all 3 viewports cleanly — zero overlap, crisp centered card spacing, and clear 44px touch targets.
