# Auth Pages — routes `/login`, `/register`, `/verify-email`, `/reset-password`

Purpose / primary action: Secure sign-in, user onboarding, email verification, and password recovery.
Audience: Seekers, residents, guardians, property managers, wardens, guards, and owners.

## UI UX Pro Max evidence

Commands run (exact) and the result chosen from each:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "auth login register reset verify" --design-system --persist -p "Dormio" --page "auth"` → Pattern: Focused card on linen canvas; Style: Flat Design, high contrast, clean sans-serif; Palette: Terracotta (`#EA580C`), Action Blue (`#2563EB`), Linen Canvas (`#FFF7ED`), Slate Navy (`#0F172A`).
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "form input error states accessibility" --domain ux` → Inline field validation, password strength checklist (8+ chars, upper, lower, number), min 44px touch targets on buttons, explicit error envelopes.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "flat" --domain style` → Flat Design: Solid fills, clear single-pixel borders (`#FCEAE1` / `#E2E8F0`), zero gradients, zero pure black.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "modern" --domain typography` → Headings in `Outfit` (600/700); Body in `Plus Jakarta Sans` (400/500).

Selection rationale:
Authentication must be distraction-free, accessible, and fast. Centered card on warm linen canvas with Dormio arch mark. No corporate clutter, no confusing social buttons in MVP. Live password strength indicator prevents frustrating registration rejections. All forms have clear keyboard focus rings and minimum 44px touch targets.

## Composition

Pattern: Centered Form Card + Brand Arch Badge + Reassurance Copy.
How it differs from neighbouring pages: Auth pages omit the full marketplace navigation header and footer to eliminate exit leaks, focusing 100% of the viewport on task completion with a clean breadcrumb back to the home page.
Signature element: Dormio Arched initial logo icon (`rounded-t-xl rounded-b-none bg-primary`) at the card crest with clean typography hierarchy.

### Layout sketch 360px:

```
[Brand Arch Icon: "D" + "Dormio"]
[H1: "Welcome back" / "Create your account"]
[Subhead text]
[White Card:
  - Form Fields with Floating/Top Labels
  - Password strength checklist (on signup)
  - Full-width CTA Button (min 44px height)
  - Inline Error / Success Alert
  - Secondary switch link (Login <-> Register)]
```

### Layout sketch 768px:

```
[Centered container max-w-md]
[Logo + Title centered]
[Elevated White Card with subtle border border-slate-200]
[Clean padding p-8 sm:p-10]
[Footer reassurance text]
```

### Layout sketch 1280px:

```
[Full-height flex center container]
[Max-w-md centered card with generous vertical breathing room]
[Clear tab/switch between Login and Register]
```

## Components used and new components needed

- Used: `Button`, `Input`, `Badge`
- New components: `ContextSwitcher` (for users with multiple memberships across stays and properties)

## States

- **Loading:** Button state with spinner and disabled inputs during submission.
- **Empty / Pristine:** Clean inputs with informative placeholders (`you@example.com`, `+919876543210`).
- **Error:** Warm red alert banner (`bg-red-50 text-red-700 border-red-200`) detailing validation failures without clearing user inputs.
- **Success:** Friendly confirmation badge with clear single CTA ("Proceed to Sign In" / "Check your inbox").

## Copy deck

- Login H1: "Welcome back"
- Login Subhead: "Sign in to manage your stays, bookings, and verified messes"
- Register H1: "Create your account"
- Register Subhead: "Find verified hostels, PGs and messes with zero brokerage"
- Verify Email H1: "Check your inbox"
- Reset Password H1: "Reset your password"

## Screenshot review log

- Round 1: Captured at 360px, 768px, 1280px viewports across login, register, verify-email, and reset-password. Verified token colors, Outfit headings, Plus Jakarta Sans body, arch badges, 44px min targets, and password checklists. Passed all criteria.
