import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, lt, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { alias } from "drizzle-orm/pg-core";
import { followUps, medicines, patientMedications, patients, visits, vitalSigns } from "@/db/schema";
import { addDaysISO, normalizeSearch } from "./format";

export const PAGE_SIZE = 20;

// Note: correlated subqueries below use raw, table-qualified SQL on purpose —
// Drizzle renders columns unqualified in single-table selects, so `${medicines.id}`
// inside a subquery would bind to the subquery's own "id" column.

function patientSearchFilter(q: string) {
  const term = normalizeSearch(q);
  if (!term) return undefined;
  return or(ilike(patients.searchText, `%${term}%`), ilike(patients.code, `%${q.trim()}%`));
}

export async function listPatients({ q = "", page = 1 }: { q?: string; page?: number }) {
  const where = patientSearchFilter(q);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: patients.id,
        code: patients.code,
        fullName: patients.fullName,
        gender: patients.gender,
        dateOfBirth: patients.dateOfBirth,
        phone: patients.phone,
        allergies: patients.allergies,
        activeMeds: sql<number>`(
          select count(*)::int from patient_medications pm
          where pm.patient_id = "patients"."id" and pm.status = 'dang_dung'
        )`,
        nextFollowUp: sql<string | null>`(
          select min(fu.scheduled_date)::text from follow_ups fu
          where fu.patient_id = "patients"."id" and fu.status = 'cho_kham'
        )`,
      })
      .from(patients)
      .where(where)
      .orderBy(desc(patients.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(patients).where(where),
  ]);
  return { rows, total, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getPatient(id: number) {
  const [row] = await db.select().from(patients).where(eq(patients.id, id)).limit(1);
  return row ?? null;
}

export async function listPatientOptions() {
  return db
    .select({ id: patients.id, code: patients.code, fullName: patients.fullName, phone: patients.phone })
    .from(patients)
    .orderBy(asc(patients.fullName));
}

export async function getPatientMedications(patientId: number) {
  return db
    .select({
      id: patientMedications.id,
      dosage: patientMedications.dosage,
      frequency: patientMedications.frequency,
      instructions: patientMedications.instructions,
      startDate: patientMedications.startDate,
      endDate: patientMedications.endDate,
      status: patientMedications.status,
      notes: patientMedications.notes,
      medicineId: medicines.id,
      medicineName: medicines.name,
      strength: medicines.strength,
      dosageForm: medicines.dosageForm,
      activeIngredient: medicines.activeIngredient,
    })
    .from(patientMedications)
    .innerJoin(medicines, eq(patientMedications.medicineId, medicines.id))
    .where(eq(patientMedications.patientId, patientId))
    .orderBy(asc(patientMedications.status), desc(patientMedications.startDate));
}

export async function getPatientFollowUps(patientId: number) {
  return db
    .select()
    .from(followUps)
    .where(eq(followUps.patientId, patientId))
    .orderBy(desc(followUps.scheduledDate));
}

export type FollowUpFilter = "today" | "upcoming" | "overdue" | "done" | "all";

export async function listFollowUps(filter: FollowUpFilter, today: string, q = "") {
  const conditions = [];
  switch (filter) {
    case "today":
      conditions.push(eq(followUps.scheduledDate, today));
      break;
    case "upcoming":
      conditions.push(eq(followUps.status, "cho_kham"), gte(followUps.scheduledDate, today));
      break;
    case "overdue":
      conditions.push(eq(followUps.status, "cho_kham"), lt(followUps.scheduledDate, today));
      break;
    case "done":
      conditions.push(inArray(followUps.status, ["da_kham", "vang", "huy"]));
      break;
  }
  const search = patientSearchFilter(q);
  if (search) conditions.push(search);

  const ascending = filter === "today" || filter === "upcoming";
  return db
    .select({
      id: followUps.id,
      scheduledDate: followUps.scheduledDate,
      scheduledTime: followUps.scheduledTime,
      reason: followUps.reason,
      status: followUps.status,
      notes: followUps.notes,
      patientId: patients.id,
      patientCode: patients.code,
      patientName: patients.fullName,
      patientPhone: patients.phone,
    })
    .from(followUps)
    .innerJoin(patients, eq(followUps.patientId, patients.id))
    .where(and(...conditions))
    .orderBy(
      ascending ? asc(followUps.scheduledDate) : desc(followUps.scheduledDate),
      sql`${followUps.scheduledTime} asc nulls last`,
    )
    .limit(200);
}

export async function followUpCounts(today: string) {
  const [row] = await db
    .select({
      today: sql<number>`count(*) filter (where ${followUps.scheduledDate} = ${today})::int`,
      todayPending: sql<number>`count(*) filter (where ${followUps.scheduledDate} = ${today} and ${followUps.status} = 'cho_kham')::int`,
      upcoming: sql<number>`count(*) filter (where ${followUps.scheduledDate} >= ${today} and ${followUps.status} = 'cho_kham')::int`,
      overdue: sql<number>`count(*) filter (where ${followUps.scheduledDate} < ${today} and ${followUps.status} = 'cho_kham')::int`,
      next7: sql<number>`count(*) filter (where ${followUps.scheduledDate} > ${today} and ${followUps.scheduledDate} <= ${addDaysISO(today, 7)} and ${followUps.status} = 'cho_kham')::int`,
    })
    .from(followUps);
  return row;
}

export async function dashboardData(today: string) {
  const [counts, [{ totalPatients }], [{ activeMedPatients }], upcomingWeek, recentPatients, [{ visitsToday }]] =
    await Promise.all([
      followUpCounts(today),
      db.select({ totalPatients: count() }).from(patients),
      db
        .select({ activeMedPatients: sql<number>`count(distinct ${patientMedications.patientId})::int` })
        .from(patientMedications)
        .where(eq(patientMedications.status, "dang_dung")),
      db
        .select({
          id: followUps.id,
          scheduledDate: followUps.scheduledDate,
          scheduledTime: followUps.scheduledTime,
          reason: followUps.reason,
          status: followUps.status,
          patientId: patients.id,
          patientName: patients.fullName,
          patientCode: patients.code,
          patientPhone: patients.phone,
        })
        .from(followUps)
        .innerJoin(patients, eq(followUps.patientId, patients.id))
        .where(
          and(
            eq(followUps.status, "cho_kham"),
            gte(followUps.scheduledDate, today),
            lte(followUps.scheduledDate, addDaysISO(today, 7)),
          ),
        )
        .orderBy(asc(followUps.scheduledDate), sql`${followUps.scheduledTime} asc nulls last`)
        .limit(12),
      db
        .select({
          id: patients.id,
          code: patients.code,
          fullName: patients.fullName,
          phone: patients.phone,
          createdAt: patients.createdAt,
        })
        .from(patients)
        .orderBy(desc(patients.createdAt))
        .limit(6),
      db.select({ visitsToday: count() }).from(visits).where(eq(visits.visitDate, today)),
    ]);
  return { counts, totalPatients, activeMedPatients, upcomingWeek, recentPatients, visitsToday };
}

export async function listMedicines({ q = "", showInactive = false }: { q?: string; showInactive?: boolean }) {
  const term = normalizeSearch(q);
  const conditions = [];
  if (term) conditions.push(ilike(medicines.searchText, `%${term}%`));
  if (!showInactive) conditions.push(eq(medicines.isActive, true));
  return db
    .select({
      id: medicines.id,
      name: medicines.name,
      activeIngredient: medicines.activeIngredient,
      strength: medicines.strength,
      dosageForm: medicines.dosageForm,
      unit: medicines.unit,
      usageNotes: medicines.usageNotes,
      isActive: medicines.isActive,
      activeUsers: sql<number>`(
        select count(*)::int from patient_medications pm
        where pm.medicine_id = "medicines"."id" and pm.status = 'dang_dung'
      )`,
      totalUses: sql<number>`(
        select count(*)::int from patient_medications pm
        where pm.medicine_id = "medicines"."id"
      )`,
    })
    .from(medicines)
    .where(and(...conditions))
    .orderBy(desc(medicines.isActive), asc(medicines.name));
}

export async function listMedicineOptions() {
  return db
    .select({
      id: medicines.id,
      name: medicines.name,
      strength: medicines.strength,
      dosageForm: medicines.dosageForm,
      activeIngredient: medicines.activeIngredient,
      usageNotes: medicines.usageNotes,
    })
    .from(medicines)
    .where(eq(medicines.isActive, true))
    .orderBy(asc(medicines.name));
}

/* --------------------------------- Visits --------------------------------- */

const nextFu = alias(followUps, "next_fu");

const visitColumns = {
  visit: visits,
  vitals: vitalSigns,
  nextFollowUpDate: nextFu.scheduledDate,
  nextFollowUpTime: nextFu.scheduledTime,
  nextFollowUpReason: nextFu.reason,
};

export async function getPatientVisits(patientId: number) {
  return db
    .select(visitColumns)
    .from(visits)
    .leftJoin(vitalSigns, eq(vitalSigns.visitId, visits.id))
    .leftJoin(nextFu, eq(nextFu.id, visits.nextFollowUpId))
    .where(eq(visits.patientId, patientId))
    .orderBy(desc(visits.visitDate), desc(visits.id));
}

export type PatientVisit = Awaited<ReturnType<typeof getPatientVisits>>[number];

export async function getVisit(id: number) {
  const [row] = await db
    .select({ ...visitColumns, patient: patients })
    .from(visits)
    .innerJoin(patients, eq(patients.id, visits.patientId))
    .leftJoin(vitalSigns, eq(vitalSigns.visitId, visits.id))
    .leftJoin(nextFu, eq(nextFu.id, visits.nextFollowUpId))
    .where(eq(visits.id, id))
    .limit(1);
  return row ?? null;
}

export async function listVisitsByDate(date: string, q = "") {
  const search = patientSearchFilter(q);
  return db
    .select({
      id: visits.id,
      visitDate: visits.visitDate,
      reason: visits.reason,
      icdCode: visits.icdCode,
      diagnosis: visits.diagnosis,
      prescriptionCount: sql<number>`jsonb_array_length(${visits.prescription})::int`,
      createdAt: visits.createdAt,
      patientId: patients.id,
      patientCode: patients.code,
      patientName: patients.fullName,
      patientPhone: patients.phone,
      nextFollowUpDate: nextFu.scheduledDate,
    })
    .from(visits)
    .innerJoin(patients, eq(patients.id, visits.patientId))
    .leftJoin(nextFu, eq(nextFu.id, visits.nextFollowUpId))
    .where(and(eq(visits.visitDate, date), search))
    .orderBy(desc(visits.createdAt));
}

/** Medications the visit form can put on the prescription. */
export async function getPrescribableMedications(patientId: number) {
  return db
    .select({
      id: patientMedications.id,
      status: patientMedications.status,
      dosage: patientMedications.dosage,
      frequency: patientMedications.frequency,
      instructions: patientMedications.instructions,
      notes: patientMedications.notes,
      name: medicines.name,
      strength: medicines.strength,
      activeIngredient: medicines.activeIngredient,
      dosageForm: medicines.dosageForm,
      unit: medicines.unit,
    })
    .from(patientMedications)
    .innerJoin(medicines, eq(patientMedications.medicineId, medicines.id))
    .where(eq(patientMedications.patientId, patientId))
    .orderBy(asc(patientMedications.status), asc(medicines.name));
}

export type PrescribableMedication = Awaited<ReturnType<typeof getPrescribableMedications>>[number];

export async function getFollowUp(id: number) {
  const [row] = await db
    .select({ followUp: followUps, patient: patients })
    .from(followUps)
    .innerJoin(patients, eq(patients.id, followUps.patientId))
    .where(eq(followUps.id, id))
    .limit(1);
  return row ?? null;
}

/* ------------------------------- Vital signs ------------------------------ */

export async function getPatientVitals(patientId: number) {
  return db
    .select()
    .from(vitalSigns)
    .where(eq(vitalSigns.patientId, patientId))
    .orderBy(asc(vitalSigns.measuredOn), asc(vitalSigns.id));
}
