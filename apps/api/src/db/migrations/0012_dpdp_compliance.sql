-- Migration 0012: DPDP Act 2023 Consent & Data Erasure Tables
CREATE TABLE IF NOT EXISTS "user_consents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "purpose" text NOT NULL,
  "granted" boolean DEFAULT false NOT NULL,
  "policy_version" text DEFAULT '2026-12-v1' NOT NULL,
  "is_minor" boolean DEFAULT false NOT NULL,
  "guardian_name" text,
  "guardian_phone" text,
  "guardian_consented_at" timestamp with time zone,
  "ip_address" text,
  "withdrawn_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_user_consents_user_purpose" ON "user_consents" ("user_id", "purpose");

CREATE TABLE IF NOT EXISTS "data_deletion_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "reason" text NOT NULL,
  "completed_at" timestamp with time zone,
  "audit_note" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_deletion_requests_user" ON "data_deletion_requests" ("user_id", "status");
