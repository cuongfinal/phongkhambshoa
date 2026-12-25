import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const genderEnum = pgEnum("gender", ["nam", "nu", "khac"]);
export const medicationStatusEnum = pgEnum("medication_status", ["dang_dung", "da_ngung"]);
export const followUpStatusEnum = pgEnum("follow_up_status", [
  "cho_kham",
  "da_kham",
  "vang",
  "huy",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

export const patients = pgTable(
  "patients",
  {
    id: serial("id").primaryKey(),
    /** Mã bệnh nhân hiển thị, sinh tự động từ id: BN00001 */
    code: text("code")
      .notNull()
      .generatedAlwaysAs(sql`'BN' || lpad(id::text, 5, '0')`),
    fullName: text("full_name").notNull(),
    gender: genderEnum("gender").notNull().default("khac"),
    dateOfBirth: date("date_of_birth", { mode: "string" }),
    phone: text("phone"),
    address: text("address"),
    idNumber: text("id_number"),
    insuranceNumber: text("insurance_number"),
    allergies: text("allergies"),
    medicalHistory: text("medical_history"),
    notes: text("notes"),
    /** Lowercased, diacritics-stripped name/phone/code for accent-insensitive search. */
    searchText: text("search_text").notNull().default(""),
    ...timestamps,
  },
  (t) => [index("patients_search_idx").on(t.searchText), index("patients_code_idx").on(t.code)],
);

export const medicines = pgTable("medicines", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  activeIngredient: text("active_ingredient"),
  strength: text("strength"),
  dosageForm: text("dosage_form"),
  unit: text("unit"),
  usageNotes: text("usage_notes"),
  isActive: boolean("is_active").notNull().default(true),
  searchText: text("search_text").notNull().default(""),
  ...timestamps,
});

export const patientMedications = pgTable(
  "patient_medications",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    medicineId: integer("medicine_id")
      .notNull()
      .references(() => medicines.id, { onDelete: "restrict" }),
    dosage: text("dosage").notNull(),
    frequency: text("frequency").notNull(),
    instructions: text("instructions"),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    status: medicationStatusEnum("status").notNull().default("dang_dung"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [
    index("patient_medications_patient_idx").on(t.patientId),
    index("patient_medications_medicine_idx").on(t.medicineId),
  ],
);

export const followUps = pgTable(
  "follow_ups",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    scheduledDate: date("scheduled_date", { mode: "string" }).notNull(),
    scheduledTime: text("scheduled_time"),
    reason: text("reason"),
    status: followUpStatusEnum("status").notNull().default("cho_kham"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [
    index("follow_ups_date_idx").on(t.scheduledDate),
    index("follow_ups_patient_idx").on(t.patientId),
  ],
);

/** One line of a prescription, frozen at the time of the visit. */
export type PrescriptionItem = {
  patientMedicationId: number;
  name: string;
  strength: string | null;
  activeIngredient: string | null;
  dosageForm: string | null;
  unit: string | null;
  dosage: string;
  frequency: string;
  instructions: string | null;
  quantity: string | null;
  notes: string | null;
};

export const visits = pgTable(
  "visits",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    visitDate: date("visit_date", { mode: "string" }).notNull(),
    /** Lý do khám / triệu chứng cơ năng */
    reason: text("reason"),
    /** Khám lâm sàng */
    examination: text("examination"),
    icdCode: text("icd_code"),
    diagnosis: text("diagnosis"),
    /** Chỉ định cận lâm sàng / hướng điều trị */
    treatment: text("treatment"),
    /** Lời dặn — in trên đơn thuốc */
    advice: text("advice"),
    notes: text("notes"),
    prescription: jsonb("prescription").$type<PrescriptionItem[]>().notNull().default([]),
    /** Appointment this visit fulfilled (marked done on save). */
    sourceFollowUpId: integer("source_follow_up_id").references(() => followUps.id, { onDelete: "set null" }),
    /** Appointment booked from this visit. */
    nextFollowUpId: integer("next_follow_up_id").references(() => followUps.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [index("visits_patient_idx").on(t.patientId), index("visits_date_idx").on(t.visitDate)],
);

export const vitalSigns = pgTable(
  "vital_signs",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    visitId: integer("visit_id").references(() => visits.id, { onDelete: "cascade" }).unique(),
    measuredOn: date("measured_on", { mode: "string" }).notNull(),
    systolic: integer("systolic"),
    diastolic: integer("diastolic"),
    pulse: integer("pulse"),
    temperature: real("temperature"),
    weight: real("weight"),
    height: real("height"),
    spo2: integer("spo2"),
    /** Đường huyết, mmol/L */
    glucose: real("glucose"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("vital_signs_patient_idx").on(t.patientId, t.measuredOn)],
);

export type Patient = typeof patients.$inferSelect;
export type Medicine = typeof medicines.$inferSelect;
export type PatientMedication = typeof patientMedications.$inferSelect;
export type FollowUp = typeof followUps.$inferSelect;
export type Visit = typeof visits.$inferSelect;
export type VitalSigns = typeof vitalSigns.$inferSelect;
export type Gender = (typeof genderEnum.enumValues)[number];
export type FollowUpStatus = (typeof followUpStatusEnum.enumValues)[number];
export type MedicationStatus = (typeof medicationStatusEnum.enumValues)[number];
