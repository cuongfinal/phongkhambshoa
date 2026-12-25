CREATE TYPE "public"."follow_up_status" AS ENUM('cho_kham', 'da_kham', 'vang', 'huy');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('nam', 'nu', 'khac');--> statement-breakpoint
CREATE TYPE "public"."medication_status" AS ENUM('dang_dung', 'da_ngung');--> statement-breakpoint
CREATE TABLE "follow_ups" (
	"id" serial PRIMARY KEY NOT NULL,
	"patient_id" integer NOT NULL,
	"scheduled_date" date NOT NULL,
	"scheduled_time" text,
	"reason" text,
	"status" "follow_up_status" DEFAULT 'cho_kham' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medicines" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"active_ingredient" text,
	"strength" text,
	"dosage_form" text,
	"unit" text,
	"usage_notes" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"search_text" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patient_medications" (
	"id" serial PRIMARY KEY NOT NULL,
	"patient_id" integer NOT NULL,
	"medicine_id" integer NOT NULL,
	"dosage" text NOT NULL,
	"frequency" text NOT NULL,
	"instructions" text,
	"start_date" date NOT NULL,
	"end_date" date,
	"status" "medication_status" DEFAULT 'dang_dung' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text GENERATED ALWAYS AS ('BN' || lpad(id::text, 5, '0')) STORED NOT NULL,
	"full_name" text NOT NULL,
	"gender" "gender" DEFAULT 'khac' NOT NULL,
	"date_of_birth" date,
	"phone" text,
	"address" text,
	"id_number" text,
	"insurance_number" text,
	"allergies" text,
	"medical_history" text,
	"notes" text,
	"search_text" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_medications" ADD CONSTRAINT "patient_medications_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_medications" ADD CONSTRAINT "patient_medications_medicine_id_medicines_id_fk" FOREIGN KEY ("medicine_id") REFERENCES "public"."medicines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "follow_ups_date_idx" ON "follow_ups" USING btree ("scheduled_date");--> statement-breakpoint
CREATE INDEX "follow_ups_patient_idx" ON "follow_ups" USING btree ("patient_id");--> statement-breakpoint
CREATE INDEX "patient_medications_patient_idx" ON "patient_medications" USING btree ("patient_id");--> statement-breakpoint
CREATE INDEX "patient_medications_medicine_idx" ON "patient_medications" USING btree ("medicine_id");--> statement-breakpoint
CREATE INDEX "patients_search_idx" ON "patients" USING btree ("search_text");--> statement-breakpoint
CREATE INDEX "patients_code_idx" ON "patients" USING btree ("code");