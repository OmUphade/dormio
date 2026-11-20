CREATE TABLE IF NOT EXISTS "curfew_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL UNIQUE,
	"curfew_time" text DEFAULT '22:00' NOT NULL,
	"morning_unlock_time" text DEFAULT '06:00' NOT NULL,
	"grace_minutes" integer DEFAULT 15 NOT NULL,
	"late_action" text DEFAULT 'FLAG_LATE' NOT NULL,
	"notify_guardian_on_exit" boolean DEFAULT true NOT NULL,
	"notify_guardian_on_late" boolean DEFAULT true NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "gate_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"user_id" uuid,
	"stay_id" uuid,
	"direction" text NOT NULL,
	"pass_type" text NOT NULL,
	"status" text NOT NULL,
	"minutes_late" integer DEFAULT 0 NOT NULL,
	"outpass_id" uuid,
	"visitor_registration_id" uuid,
	"visitor_name" text,
	"visitor_phone" text,
	"guard_user_id" uuid NOT NULL,
	"idempotency_key" text UNIQUE,
	"notes" text,
	"scanned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "idx_gate_events_property_idempotency" ON "gate_events" USING btree ("property_id","idempotency_key");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "walk_in_visitors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"resident_user_id" uuid,
	"resident_stay_id" uuid,
	"visitor_name" text NOT NULL,
	"visitor_phone" text NOT NULL,
	"purpose" text NOT NULL,
	"id_proof_type" text DEFAULT 'OTHER' NOT NULL,
	"id_photo_url" text,
	"check_in_time" timestamp with time zone DEFAULT now() NOT NULL,
	"check_out_time" timestamp with time zone,
	"guard_user_id" uuid NOT NULL,
	"status" text DEFAULT 'CHECKED_IN' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cameras" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"name" text NOT NULL,
	"location" text NOT NULL,
	"rtsp_path" text NOT NULL,
	"webrtc_stream_name" text NOT NULL,
	"is_online" boolean DEFAULT true NOT NULL,
	"last_heartbeat_at" timestamp with time zone,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "edge_pairing_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"token" text NOT NULL UNIQUE,
	"expires_at" timestamp with time zone NOT NULL,
	"paired_at" timestamp with time zone,
	"connector_version" text,
	"connector_ip" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cctv_view_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"camera_id" uuid NOT NULL,
	"viewer_user_id" uuid NOT NULL,
	"viewer_role" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"duration_seconds" integer DEFAULT 0 NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "incidents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"reporter_user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"severity" text DEFAULT 'MEDIUM' NOT NULL,
	"status" text DEFAULT 'REPORTED' NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"location" text,
	"evidence_urls" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"linked_camera_id" uuid,
	"linked_gate_event_id" uuid,
	"resolution_notes" text,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "curfew_rules" ADD CONSTRAINT "curfew_rules_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "gate_events" ADD CONSTRAINT "gate_events_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "gate_events" ADD CONSTRAINT "gate_events_guard_user_id_users_id_fk" FOREIGN KEY ("guard_user_id") REFERENCES "users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "walk_in_visitors" ADD CONSTRAINT "walk_in_visitors_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "cameras" ADD CONSTRAINT "cameras_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "cctv_view_audit_logs" ADD CONSTRAINT "cctv_view_audit_logs_camera_id_cameras_id_fk" FOREIGN KEY ("camera_id") REFERENCES "cameras"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "incidents" ADD CONSTRAINT "incidents_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
