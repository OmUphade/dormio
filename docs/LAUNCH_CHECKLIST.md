# Dormio Pilot Launch Checklist — Pune Cluster (>= 30 Listings) (Task 15.11)

**Target Area:** Pune Student & IT Corridor (Kothrud, Shivajinagar/FC Road, Viman Nagar, Hinjawadi Phase 1, Wakad, Karve Nagar, Katraj, Baner)

---

## 1. Automated Readiness Gates (Verified)

- [x] Unit test suite (`critical-logic.test.js`) passing for late fees, IST curfew, refunds, CASL permissions, and Bayesian ranking.
- [x] Cross-module isolation & public-leak suite (`isolation-all-modules.test.js`, `search-public-leak.test.js`) verified across every API module.
- [x] Playwright E2E critical journeys (`apps/web/tests/e2e/critical-journeys.mjs`) passing 5/5 (Search/Book/UTR/My Stay, Owner List/Approve, Complaints, Guard Scan, Mess Scan).
- [x] OWASP review (`docs/security/OWASP_REVIEW.md`) & zero secret leak scan (`scripts/check-secrets.js`).
- [x] DPDP Act 2023 compliance module, retention job, consent controls, export/delete workflows, `/privacy`, and `/terms` live.
- [x] Production `docker-compose.prod.yml`, Caddy TLS, `backup.sh`, `restore-drill.sh`, `uptime-check.sh`, and `/ready` probe created.
- [x] Pilot seed catalog (`apps/api/src/db/seed-pilot.js`) validated with **32 Pune listings** and all **11 role test accounts**.

## 2. Live Deployment & Pilot Operations (Requires Owner Accounts / Decisions)

- [ ] **Domain / Hosting Setup:** Provision Oracle Cloud Always Free ARM VM (or spare PC + Cloudflare Tunnel) per `docs/deploy/DEPLOYMENT_GUIDE.md` and point domain/subdomain.
- [ ] **Production Secrets:** Populate `.env.prod` (`JWT_*`, `POSTGRES_PASSWORD`, `VAPID_*`, `SMTP_*` via Brevo/Resend, optional `SENTRY_DSN`).
- [ ] **Run Live Postgres Verification & Pilot Seed:**
  - `docker compose --env-file .env.prod -f docker-compose.prod.yml exec api pnpm --filter @dormio/api db:migrate`
  - `docker compose --env-file .env.prod -f docker-compose.prod.yml exec api node apps/api/src/db/seed-pilot.js`
  - `node apps/api/node_modules/vitest/vitest.mjs run apps/api/test/integration-postgres.test.js` (against live Postgres)
- [ ] **Real Owner Verification & Legal Review:** Replace sample/pilot owner listings with real inspected Pune partner properties and verified merchant UPI VPAs; publish Grievance Officer email/address in `/privacy` and `/terms`.
- [ ] **Dependency Upgrade Decision:** Decide whether to upgrade `next@14.2.35` → `next@15.5.29` (backport security patch line) prior to opening public internet traffic.

## 3. Pilot Feedback & Bug Triage Loop

1. Residents & wardens submit issues via in-app Complaints or the pilot feedback link; Platform Admin monitors `/admin/dashboard` moderation queue daily.
2. Daily automated `pg_dump` backups run at 02:00 UTC; run `restore-drill.sh` within 48 hours of launch and monthly thereafter.
3. Review k6/production latency metrics weekly (`infra/load-test/k6-search-and-api.js`) and monitor `/health` & `/ready` every 5 minutes.
