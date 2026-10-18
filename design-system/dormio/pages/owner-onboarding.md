# Owner Onboarding Page — route `/owner/onboarding`

Purpose / primary action: Onboard property owners into the Dormio platform by creating their organization (Individual, Business, or Institution), configuring their direct-to-bank UPI ID, and submitting KYC documents for verification.
Audience: Hostel, PG, and Mess owners starting their journey on Dormio.

## UI UX Pro Max evidence

Commands run:

- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "owner operator business onboarding kyc upi setup" --design-system --persist -p "Dormio" --page "owner-onboarding"` → Pattern: Focused Multi-Card Stepper; Style: Clean Flat High-Trust; Primary `#EA580C`, Accent Blue `#2563EB`, Surface `#FFFFFF`.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "forms" --domain ux` → Clear category selection pills; live validation on UPI VPA; transparent privacy reassurance for KYC document upload.
- `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "trust verification shield" --domain icons` → Phosphor Icons: `ShieldCheck`, `Buildings`, `QrCode`, `UploadSimple`, `CheckCircle`.

Selection rationale:
Owners must feel total confidence that Dormio is a direct, zero-commission partner. The onboarding interface clearly communicates that 100% of resident payments go directly to their registered UPI ID, and simplifies KYC upload into a 3-step structured card.

## Composition

Pattern: Centered High-Trust Onboarding Card (max-w-2xl) with Progress Stepper.
Signature element: "Direct-to-Bank UPI Promise" trust callout banner.

### Layout sketch 360px:

```
[Header: Dormio · Owner Onboarding]
[Progress Bar: Step 1 of 3]
[Card:
  - Select Business Type: (Individual) (Business / LLP) (Institution)
  - Entity / Trade Name
  - Direct UPI ID (e.g. rajesh@okicici)
  - KYC Identity Document Upload]
[Submit for Verification Button]
```

### Layout sketch 1280px:

```
[Container max-w-4xl mx-auto py-12]:
  [Header with Trust Badges: "Zero Commission · Direct Rent · Verified Network"]
  [Stepper: 1. Organization Type -> 2. Direct Rent UPI -> 3. Verification KYC]
  [Card with Subtle Arch Border: Form inputs, inline validation, document dropzone]
  [Submit Action with SLA note: "Verified within 24 business hours"]
```

## Copy deck

- Title: "List Your Hostel, PG, or Mess on Dormio"
- Subtitle: "Reach thousands of verified residents with zero middleman commissions."
- UPI Helper: "Residents scan and pay directly to this UPI ID. Dormio never holds your funds."
- KYC Note: "Required by local law for accommodation operator verification."

## Screenshot review log

- Round 1: Planned for 360px, 768px, 1280px responsive review.
