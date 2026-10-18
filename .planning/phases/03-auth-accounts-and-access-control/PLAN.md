# Phase 3 Plan: Auth, Accounts & Access Control

**Phase Goal:** Implement a production-grade, secure, zero-trust authentication and access control layer for Dormio:
- Argon2id password hashing + JOSE JWT access tokens (15m) and rotating refresh tokens (7d) in `httpOnly` same-origin cookies.
- Email verification and password reset workflows via dev Mailpit / SMTP.
- Multi-tier RBAC: Platform roles (ADMIN, MODERATOR), Org roles (OWNER, ADMIN, MEMBER), and Property roles (`property_members`: OWNER, MANAGER, ACCOUNTANT, GUARD, MESS_MANAGER, MAINTENANCE, RESIDENT, SUBSCRIBER, GUARDIAN).
- CASL authorization policies integrated into Express middleware chain (`requestId → rateLimit → auth → scope → policies → feature → validate`).
- Multi-tenancy scoping (`organization_id` / `property_id`) with scoped repository helpers and Postgres RLS (`SET LOCAL app.property_id`) + tenant isolation and public-leak tests.
- Profile and KYC document verification with MinIO presigned upload URLs.
- Tokenized invite system for staff, residents, and guardians.
- Append-only audit logging service for compliance and admin investigation.
- Production security posture: Helmet security headers, CSRF origin verification, and Valkey/memory rate limiting.
- Responsive, accessible Auth UI pages designed via the UI UX Pro Max skill.

---

## Tasks & Acceptance Criteria

### Task 3.1: Signup, Login, Token Refresh & Logout
- **Libraries:** `argon2` (argon2id algorithm), `jose` (JWT sign & verify).
- **Database Schema:**
  - `users` extensions: `is_email_verified`, `status`.
  - `refresh_tokens`: `id`, `user_id`, `token_hash`, `device_info`, `expires_at`, `revoked_at`, `created_at`.
- **API Endpoints:**
  - `POST /api/v1/auth/signup`: Validates input, hashes password with argon2id, creates user with SEEKER role, issues access + refresh tokens.
  - `POST /api/v1/auth/login`: Verifies credentials, rotates/issues tokens in `httpOnly` cookies.
  - `POST /api/v1/auth/refresh`: Verifies rotating refresh token, revokes old token, issues new pair.
  - `POST /api/v1/auth/logout`: Revokes refresh token, clears auth cookies.
  - `GET /api/v1/auth/me`: Returns current user info and active memberships.
- **Verification:** Unit and Supertest integration tests for auth flows, password security, and cookie rotation.

---

### Task 3.2: Email Verification and Password Reset
- **Database Schema:**
  - `auth_tokens`: `id`, `user_id`, `token_hash`, `type` (`EMAIL_VERIFY`, `PASSWORD_RESET`), `expires_at`, `used_at`, `created_at`.
- **Mailer Infra:**
  - Nodemailer transporter configured for Mailpit (`localhost:1025`) in dev, `.env` driven.
  - Branded email templates (text & clean accessible HTML).
- **API Endpoints:**
  - `POST /api/v1/auth/verify-email/request`: Sends verification email with single-use secure link.
  - `POST /api/v1/auth/verify-email/confirm`: Validates token and marks user verified.
  - `POST /api/v1/auth/password-reset/request`: Issues reset token (1 hour TTL) and emails user.
  - `POST /api/v1/auth/password-reset/confirm`: Verifies token, updates password with argon2id, revokes existing refresh tokens.
- **Verification:** Supertest tests verifying token generation, expiry checks, single-use enforcement, and email dispatch.

---

### Task 3.3: Auth UI Pages (via UI Gate) + Route Protection + Context Switcher
- **UI UX Pro Max Research:**
  - Research auth layouts, styling, accessible form interactions, and error states.
  - Persist spec in `design-system/dormio/pages/auth.md`.
- **Pages Built (`apps/web/src/app/(auth)/`):**
  - `login/page.jsx`: Login with email/password, "Remember me", link to reset & register.
  - `register/page.jsx`: Signup with full name, phone, email, password strength meter.
  - `verify-email/page.jsx`: Email verification prompt & token confirmation handler.
  - `reset-password/page.jsx`: Forgot password request & new password entry.
- **Components & Navigation:**
  - `ContextSwitcher.jsx`: Header dropdown for users with multiple memberships (e.g., PG Resident + Mess Subscriber + Org Owner).
  - Next.js route protection middleware (`apps/web/src/middleware.js`) checking session cookies and redirecting unauthenticated users.
- **Verification:** Playwright screenshots (360/768/1280), `scripts/check-ui-rules.sh`, and `scripts/check-ui-provenance.sh`.

---

### Task 3.4: Multi-Tier Roles, CASL Policies & Express Middleware
- **Database Schema:**
  - `org_members`: `id`, `organization_id`, `user_id`, `role` (`OWNER`, `ADMIN`, `MEMBER`), `created_at`.
  - `property_members`: `id`, `property_id`, `user_id`, `role` (`OWNER`, `MANAGER`, `ACCOUNTANT`, `WARDEN`, `GUARD`, `MESS_MANAGER`, `MAINTENANCE`, `RESIDENT`, `SUBSCRIBER`, `GUARDIAN`), `room_id`, `unit_id`, `status` (`ACTIVE`, `PENDING`, `TERMINATED`), `created_at`.
- **CASL Ability:**
  - Ability factory mapping user's platform role, active org membership, and active property membership to fine-grained action/subject permissions using `@casl/ability`.
- **Middleware Enforcement:**
  - Pipeline: `requestId → rateLimit → auth → scope → policies → feature → validate → controller`.
- **Verification:** Automated unit tests covering all matrix permutations across platform, org, and property scopes.

---

### Task 3.5: Multi-Tenant Scoping, Scoped Repositories & RLS Isolation
- **Postgres RLS Policies:**
  - SQL migrations enabling RLS on operational tables (`property_members`, `bookings`, `complaints`, `gate_events`, etc.).
  - Session variables: `SET LOCAL app.property_id`, `SET LOCAL app.organization_id`, `SET LOCAL app.user_id`.
- **Scoped Repository Helpers:**
  - Transaction-bound db client wrapping tenant boundaries so queries automatically enforce tenant isolation.
- **Verification:**
  - **Isolation Tests:** Tenant A cannot read, insert, update, or delete Tenant B data.
  - **Public-Leak Tests:** Public endpoints (`/api/v1/listings`, etc.) never leak PII or internal keys.

---

### Task 3.6: User Profile & KYC Document Upload via Signed URLs
- **Database Schema:**
  - `user_profiles`: `user_id`, `avatar_url`, `emergency_contact_name`, `emergency_contact_phone`, `blood_group`, `guardian_name`, `guardian_phone`.
  - `kyc_documents`: `id`, `user_id`, `document_type` (`AADHAAR`, `PAN`, `COLLEGE_ID`, `EMPLOYMENT_ID`, `POLICE_VERIFICATION`), `file_key`, `status` (`PENDING`, `VERIFIED`, `REJECTED`), `verified_by`, `verified_at`, `rejection_reason`.
- **Storage Service:**
  - MinIO / S3 presigned URL generation for secure direct client upload (`PutObjectCommand`).
  - Read-URL presigning (`GetObjectCommand`) restricted to authorized staff/owner and user themselves.
- **API Endpoints:**
  - `GET /api/v1/users/me/profile`, `PUT /api/v1/users/me/profile`.
  - `POST /api/v1/users/me/kyc/presign-upload`: Returns presigned upload URL and S3 key.
  - `POST /api/v1/users/me/kyc/submit`: Confirms upload and marks KYC document pending.
  - `GET /api/v1/admin/kyc/pending`: Admin queue.
  - `POST /api/v1/admin/kyc/:id/review`: Approve or reject KYC with reason.
- **Verification:** Integration tests verifying signed URL generation, upload lifecycle, and review flow.

---

### Task 3.7: Invites (Staff, Resident, Guardian)
- **Database Schema:**
  - `invites`: `id`, `property_id`, `organization_id`, `email`, `phone`, `role`, `token_hash`, `invited_by`, `expires_at`, `accepted_at`, `status` (`PENDING`, `ACCEPTED`, `REVOKED`, `EXPIRED`).
- **Flow:**
  - Owner/Manager creates invite with email and intended role.
  - Secure token email sent to invitee.
  - Invitee clicks link → accepts invite → automatically assigned membership in `property_members` or `org_members`.
- **Verification:** Supertest tests verifying creation, token acceptance, and expiration handling.

---

### Task 3.8: Audit Log Service & Admin Viewer
- **Database Schema:**
  - `audit_logs`: `id`, `actor_id`, `organization_id`, `property_id`, `action`, `resource_type`, `resource_id`, `ip_address`, `user_agent`, `metadata`, `created_at`.
- **Service:**
  - Central `auditService.log({ req, action, resourceType, resourceId, metadata })`.
  - Hooked into security-sensitive events: logins, role changes, KYC reviews, invite creations, permission checks.
- **Admin Endpoints:**
  - `GET /api/v1/admin/audit-logs`: Query logs with filters by date, actor, property, and action.
- **Verification:** Automated tests checking log creation on sensitive events and query filtering.

---

### Task 3.9: Production Security Hardening (Rate Limiting, Helmet, CSRF)
- **Helmet:** Production-grade CSP, HSTS, no-sniff, frameguard.
- **CSRF:** Strict SameSite Lax cookies + Origin/Referer check for state-mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Rate Limiting:** IP and user-based rate limiting on sensitive routes (`/auth/login`, `/auth/signup`, `/auth/password-reset`, `/kyc/presign-upload`).
- **Security Audit:** Verification tests ensuring all headers, CSRF protections, and rate limiters work as intended.
