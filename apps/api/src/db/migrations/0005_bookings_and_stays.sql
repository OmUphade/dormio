CREATE TABLE IF NOT EXISTS "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"room_id" uuid,
	"bed_id" uuid,
	"move_in_date" text NOT NULL,
	"duration_months" integer DEFAULT 11 NOT NULL,
	"status" text DEFAULT 'REQUESTED' NOT NULL,
	"rejection_reason" text,
	"token_amount_paise" integer DEFAULT 200000 NOT NULL,
	"rent_monthly_paise" integer DEFAULT 0 NOT NULL,
	"deposit_paise" integer DEFAULT 0 NOT NULL,
	"upi_utr" text,
	"token_paid_at" timestamp with time zone,
	"token_verified_by" uuid,
	"idempotency_key" text,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "stays" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"booking_id" uuid NOT NULL,
	"room_id" uuid,
	"bed_id" uuid,
	"status" text DEFAULT 'PENDING_CHECKIN' NOT NULL,
	"check_in_date" timestamp with time zone,
	"check_out_date" timestamp with time zone,
	"agreement_url" text,
	"agreement_signed_at" timestamp with time zone,
	"check_in_checklist" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"vacate_notice_date" timestamp with time zone,
	"vacate_date" timestamp with time zone,
	"vacate_reason" text,
	"deposit_refund_amount_paise" integer DEFAULT 0 NOT NULL,
	"deposit_deductions_paise" integer DEFAULT 0 NOT NULL,
	"deposit_deduction_notes" text,
	"deposit_refund_status" text DEFAULT 'NONE' NOT NULL,
	"deposit_refund_utr" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "booking_policies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"token_amount_paise" integer DEFAULT 200000 NOT NULL,
	"notice_period_days" integer DEFAULT 30 NOT NULL,
	"lock_in_period_months" integer DEFAULT 3 NOT NULL,
	"cancellation_rules" jsonb DEFAULT '[{"daysBeforeMoveIn":7,"refundPercentage":100},{"daysBeforeMoveIn":3,"refundPercentage":50},{"daysBeforeMoveIn":0,"refundPercentage":0}]'::jsonb NOT NULL,
	"agreement_template" text,
	"check_in_requirements" jsonb DEFAULT '["Government Photo ID","College or Work Proof","Emergency Contact Info"]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_policies_property_id_unique" UNIQUE("property_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_bed_id_beds_id_fk" FOREIGN KEY ("bed_id") REFERENCES "public"."beds"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_token_verified_by_users_id_fk" FOREIGN KEY ("token_verified_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "stays" ADD CONSTRAINT "stays_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "stays" ADD CONSTRAINT "stays_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "stays" ADD CONSTRAINT "stays_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "stays" ADD CONSTRAINT "stays_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "stays" ADD CONSTRAINT "stays_bed_id_beds_id_fk" FOREIGN KEY ("bed_id") REFERENCES "public"."beds"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "booking_policies" ADD CONSTRAINT "booking_policies_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "idx_bookings_idempotency" ON "bookings" USING btree ("idempotency_key");
