# Dormio Owner & Operator Handbook (Task 15.10)

Welcome to **Dormio**. Zero listing fees, zero rent commissions, and 100% direct-to-bank UPI settlement.

---

## 1. Onboarding & KYC Verification

1. Sign up and complete **Become an Owner** (`/owner/onboarding`): choose **Individual**, **Business**, or **Institution**.
2. Upload your PAN/Aadhaar/Registration proof via encrypted signed URL and enter your **Merchant/Current-Account UPI ID** (recommended over personal VPA so amount-prefilled `upi://` links work on all apps).
3. Wait for Platform Admin approval (`/admin/verification`), usually within 24 hours.

## 2. Listing Your Property (Hostel, PG, or Mess)

- Use `/owner/properties/new` (5-step wizard with live mobile preview):
  - **Hostels / PGs:** add rooms, sharing types, monthly rent, security deposit, house rules, curfew hours, and optional **linked Mess**.
  - **Standalone Messes:** configure Pure Veg / Veg & Non-Veg kitchen rules, FSSAI number, meal slots, skip-meal rebate cutoff, and subscription tiers.
  - **Optional Modules:** toggle `cctv`, `visitors`, `outpass`, `mess_link`, and `ai_assistant` per property.
- **Weekly Freshness Ping:** confirm room/bed availability once a week (`Confirm Freshness`) to keep high marketplace ranking.

## 3. Bookings, Rent Ledger & Direct UPI Verification

- Review incoming requests and token UTR submissions in `/owner/dashboard`.
- **Golden Rule:** Dormio never holds your money and never marks rent PAID automatically from a resident screenshot. Either:
  1. Match the 12-digit UTR in your bank app and click **Verify & Mark Paid**; or
  2. Upload your monthly bank statement CSV to bulk auto-match submitted UTRs by exact amount + reference.
- Record cash/NEFT collections via **Record Offline Payment** so the resident ledger and deposit balances stay audit-clean.

## 4. CCTV Edge Connector (Optional)

- Only properties enabling `cctv` display the **CCTV-monitored** listing badge.
- Generate a 24-hour pairing token in property settings and run `infra/edge-connector/docker-compose.yml` (`go2rtc` + Cloudflare Tunnel) on an on-site PC. No continuous video is stored on Dormio servers, and every live view is logged.
