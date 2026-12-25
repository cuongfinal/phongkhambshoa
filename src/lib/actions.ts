"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  followUps,
  medicines,
  patientMedications,
  patients,
  visits,
  vitalSigns,
  type FollowUpStatus,
  type PrescriptionItem,
} from "@/db/schema";
import { checkCredentials, createSession, destroySession, requireSession } from "./auth";
import { medicineDisplayName, normalizeSearch, todayISO } from "./format";
import {
  fieldErrors,
  followUpSchema,
  formValues,
  invalid,
  medicineSchema,
  NEW_MED_PREFIX,
  newMedicineInput,
  patientMedicationSchema,
  patientSchema,
  hasAnyVital,
  visitSchema,
  VITAL_KEYS,
  vitalsSchema,
  type FormState,
} from "./validation";

/* ---------------------------------- Auth ---------------------------------- */

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!checkCredentials(username, password)) {
    return { ok: false, message: "Tên đăng nhập hoặc mật khẩu không đúng.", values: { username } };
  }
  await createSession(username);
  const next = String(formData.get("next") ?? "");
  // Only allow same-site relative paths to avoid open redirects.
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

/* -------------------------------- Patients -------------------------------- */

function patientSearchText(p: { fullName: string; phone: string | null; idNumber: string | null }) {
  return normalizeSearch([p.fullName, p.phone, p.idNumber].filter(Boolean).join(" "));
}

export async function createPatient(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const parsed = patientSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const [row] = await db
    .insert(patients)
    .values({ ...parsed.data, searchText: patientSearchText(parsed.data) })
    .returning({ id: patients.id });

  revalidatePath("/", "layout");
  redirect(`/patients/${row.id}?created=1`);
}

export async function updatePatient(
  id: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const parsed = patientSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  await db
    .update(patients)
    .set({ ...parsed.data, searchText: patientSearchText(parsed.data) })
    .where(eq(patients.id, id));

  revalidatePath("/", "layout");
  redirect(`/patients/${id}`);
}

export async function deletePatient(id: number) {
  await requireSession();
  await db.delete(patients).where(eq(patients.id, id));
  revalidatePath("/", "layout");
  redirect("/patients");
}

/* -------------------------------- Medicines ------------------------------- */

function medicineSearchText(m: { name: string; activeIngredient: string | null; strength: string | null }) {
  return normalizeSearch([m.name, m.activeIngredient, m.strength].filter(Boolean).join(" "));
}

export async function saveMedicine(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const parsed = medicineSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const id = Number(formData.get("id") || 0);
  const values = { ...parsed.data, searchText: medicineSearchText(parsed.data) };
  if (id) {
    await db.update(medicines).set(values).where(eq(medicines.id, id));
  } else {
    await db.insert(medicines).values(values);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Đã cập nhật thuốc." : "Đã thêm thuốc vào danh mục." };
}

export async function setMedicineActive(id: number, isActive: boolean) {
  await requireSession();
  await db.update(medicines).set({ isActive }).where(eq(medicines.id, id));
  revalidatePath("/", "layout");
}

export async function deleteMedicine(id: number): Promise<FormState> {
  await requireSession();
  const used = await db
    .select({ id: patientMedications.id })
    .from(patientMedications)
    .where(eq(patientMedications.medicineId, id))
    .limit(1);
  if (used.length) {
    return {
      ok: false,
      message: "Thuốc đã từng được kê cho bệnh nhân nên không thể xóa. Hãy chuyển sang “Ngưng sử dụng”.",
    };
  }
  await db.delete(medicines).where(eq(medicines.id, id));
  revalidatePath("/", "layout");
  return { ok: true, message: "Đã xóa thuốc." };
}

/* --------------------------- Patient medications -------------------------- */

export async function assignMedication(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const creating = formData.get("newMedicine") === "1";
  const raw = Object.fromEntries(formData);
  // When the medicine is created inline there is no id yet: validate the rest with a placeholder.
  const parsed = patientMedicationSchema.safeParse(creating ? { ...raw, medicineId: "1" } : raw);
  const newMed = creating ? medicineSchema.safeParse(newMedicineInput(formData)) : null;

  if (!parsed.success || (newMed && !newMed.success)) {
    const errors = parsed.success ? {} : fieldErrors(parsed.error);
    if (newMed && !newMed.success) {
      for (const [k, msg] of Object.entries(fieldErrors(newMed.error))) errors[NEW_MED_PREFIX + k] = msg;
    }
    return {
      ok: false,
      message: "Vui lòng kiểm tra lại các trường được đánh dấu.",
      errors,
      values: formValues(formData),
    };
  }

  const data = parsed.data;
  const status = data.endDate && data.endDate < todayISO() ? "da_ngung" : "dang_dung";
  let createdName: string | null = null;

  await db.transaction(async (tx) => {
    let medicineId = data.medicineId;
    if (newMed?.success) {
      const m = newMed.data;
      // Reuse a catalog entry with the same name + strength instead of creating a duplicate.
      const [existing] = await tx
        .select({ id: medicines.id })
        .from(medicines)
        .where(
          and(
            sql`lower(${medicines.name}) = lower(${m.name})`,
            m.strength
              ? sql`lower(coalesce(${medicines.strength}, '')) = lower(${m.strength})`
              : sql`coalesce(${medicines.strength}, '') = ''`,
          ),
        )
        .limit(1);
      if (existing) {
        medicineId = existing.id;
        await tx.update(medicines).set({ isActive: true }).where(eq(medicines.id, existing.id));
      } else {
        const [row] = await tx
          .insert(medicines)
          .values({ ...m, searchText: medicineSearchText(m) })
          .returning({ id: medicines.id });
        medicineId = row.id;
        createdName = medicineDisplayName(m);
      }
    }
    await tx.insert(patientMedications).values({ ...data, medicineId, status });
  });

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: createdName
      ? `Đã thêm “${createdName}” vào danh mục và kê cho bệnh nhân.`
      : "Đã thêm thuốc cho bệnh nhân.",
  };
}

export async function updateMedication(
  id: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const parsed = patientMedicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { patientId, ...rest } = parsed.data;
  await db
    .update(patientMedications)
    .set(rest)
    .where(and(eq(patientMedications.id, id), eq(patientMedications.patientId, patientId)));

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã cập nhật đơn thuốc." };
}

export async function stopMedication(id: number) {
  await requireSession();
  await db
    .update(patientMedications)
    .set({ status: "da_ngung", endDate: todayISO() })
    .where(eq(patientMedications.id, id));
  revalidatePath("/", "layout");
}

export async function resumeMedication(id: number) {
  await requireSession();
  await db
    .update(patientMedications)
    .set({ status: "dang_dung", endDate: null })
    .where(eq(patientMedications.id, id));
  revalidatePath("/", "layout");
}

export async function deleteMedication(id: number) {
  await requireSession();
  await db.delete(patientMedications).where(eq(patientMedications.id, id));
  revalidatePath("/", "layout");
}

/* -------------------------------- Follow-ups ------------------------------ */

export async function createFollowUp(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const parsed = followUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  await db.insert(followUps).values(parsed.data);
  revalidatePath("/", "layout");
  return { ok: true, message: "Đã đặt lịch tái khám." };
}

export async function updateFollowUp(
  id: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const parsed = followUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { patientId, ...rest } = parsed.data;
  await db
    .update(followUps)
    .set(rest)
    .where(and(eq(followUps.id, id), eq(followUps.patientId, patientId)));
  revalidatePath("/", "layout");
  return { ok: true, message: "Đã cập nhật lịch tái khám." };
}

const FOLLOW_UP_STATUSES: FollowUpStatus[] = ["cho_kham", "da_kham", "vang", "huy"];

export async function setFollowUpStatus(id: number, status: FollowUpStatus) {
  await requireSession();
  if (!FOLLOW_UP_STATUSES.includes(status)) return;
  await db.update(followUps).set({ status }).where(eq(followUps.id, id));
  revalidatePath("/", "layout");
}

export async function deleteFollowUp(id: number) {
  await requireSession();
  await db.delete(followUps).where(eq(followUps.id, id));
  revalidatePath("/", "layout");
}

/* --------------------------------- Visits --------------------------------- */

function pickVitals<T extends Record<(typeof VITAL_KEYS)[number], number | null>>(v: T) {
  return Object.fromEntries(VITAL_KEYS.map((k) => [k, v[k]])) as Pick<T, (typeof VITAL_KEYS)[number]>;
}

/**
 * Builds the prescription snapshot from the visit form's checklist
 * (`rx_include_<patientMedicationId>` + `rx_qty_<id>`). Lines already on the
 * visit keep their frozen text; new lines are copied from the current medication.
 */
async function buildPrescription(
  patientId: number,
  formData: FormData,
  existing: PrescriptionItem[],
): Promise<PrescriptionItem[]> {
  const ids = [...formData.keys()]
    .filter((k) => k.startsWith("rx_include_"))
    .map((k) => Number(k.slice("rx_include_".length)))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (ids.length === 0) return [];

  const rows = await db
    .select({
      id: patientMedications.id,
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
    .where(and(eq(patientMedications.patientId, patientId), inArray(patientMedications.id, ids)));
  const current = new Map(rows.map((r) => [r.id, r]));
  const frozen = new Map(existing.map((i) => [i.patientMedicationId, i]));

  const items: PrescriptionItem[] = [];
  for (const id of ids) {
    const qty = String(formData.get(`rx_qty_${id}`) ?? "").trim() || null;
    const old = frozen.get(id);
    if (old) {
      items.push({ ...old, quantity: qty });
      continue;
    }
    const m = current.get(id);
    if (!m) continue; // not this patient's medication
    items.push({
      patientMedicationId: m.id,
      name: m.name,
      strength: m.strength,
      activeIngredient: m.activeIngredient,
      dosageForm: m.dosageForm,
      unit: m.unit,
      dosage: m.dosage,
      frequency: m.frequency,
      instructions: m.instructions,
      quantity: qty,
      notes: m.notes,
    });
  }
  return items;
}

export async function saveVisit(
  visitId: number | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const parsed = visitSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const d = parsed.data;

  let existing: typeof visits.$inferSelect | undefined;
  if (visitId) {
    [existing] = await db
      .select()
      .from(visits)
      .where(and(eq(visits.id, visitId), eq(visits.patientId, d.patientId)))
      .limit(1);
    if (!existing) return { ok: false, message: "Không tìm thấy phiếu khám." };
  }

  const prescription = await buildPrescription(d.patientId, formData, existing?.prescription ?? []);
  const vitals = pickVitals(d);

  const id = await db.transaction(async (tx) => {
    const fields = {
      visitDate: d.visitDate,
      reason: d.reason,
      examination: d.examination,
      icdCode: d.icdCode,
      diagnosis: d.diagnosis,
      treatment: d.treatment,
      advice: d.advice,
      notes: d.notes,
      prescription,
    };

    let id: number;
    let nextFollowUpId = existing?.nextFollowUpId ?? null;
    if (existing) {
      id = existing.id;
      await tx.update(visits).set(fields).where(eq(visits.id, id));
    } else {
      const [row] = await tx
        .insert(visits)
        .values({ ...fields, patientId: d.patientId, sourceFollowUpId: d.sourceFollowUpId ?? null })
        .returning({ id: visits.id });
      id = row.id;
      // Visiting for a booked appointment closes that appointment.
      if (d.sourceFollowUpId) {
        await tx
          .update(followUps)
          .set({ status: "da_kham" })
          .where(and(eq(followUps.id, d.sourceFollowUpId), eq(followUps.patientId, d.patientId)));
      }
    }

    // Vital signs measured during the visit (one row per visit).
    if (hasAnyVital(vitals)) {
      await tx
        .insert(vitalSigns)
        .values({ ...vitals, patientId: d.patientId, visitId: id, measuredOn: d.visitDate })
        .onConflictDoUpdate({ target: vitalSigns.visitId, set: { ...vitals, measuredOn: d.visitDate } });
    } else {
      await tx.delete(vitalSigns).where(eq(vitalSigns.visitId, id));
    }

    // Next appointment booked from this visit.
    const fu = { scheduledDate: d.nextFollowUpDate, scheduledTime: d.nextFollowUpTime, reason: d.nextFollowUpReason };
    if (fu.scheduledDate) {
      const values = { ...fu, scheduledDate: fu.scheduledDate };
      if (nextFollowUpId) {
        await tx.update(followUps).set(values).where(eq(followUps.id, nextFollowUpId));
      } else {
        const [row] = await tx
          .insert(followUps)
          .values({ ...values, patientId: d.patientId })
          .returning({ id: followUps.id });
        nextFollowUpId = row.id;
      }
    } else if (nextFollowUpId) {
      // Cleared on the form: drop the appointment only if it has not happened yet.
      await tx
        .delete(followUps)
        .where(and(eq(followUps.id, nextFollowUpId), eq(followUps.status, "cho_kham")));
      nextFollowUpId = null;
    }
    await tx.update(visits).set({ nextFollowUpId }).where(eq(visits.id, id));
    return id;
  });

  revalidatePath("/", "layout");
  if (formData.get("intent") === "print") redirect(`/print/visits/${id}`);
  redirect(`/patients/${d.patientId}?tab=visits&visit=${id}&saved=1`);
}

export async function deleteVisit(id: number) {
  await requireSession();
  const [row] = await db.delete(visits).where(eq(visits.id, id)).returning({ patientId: visits.patientId });
  revalidatePath("/", "layout");
  if (row) redirect(`/patients/${row.patientId}?tab=visits`);
}

/* ------------------------------- Vital signs ------------------------------ */

export async function saveVitals(
  vitalsId: number | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  const parsed = vitalsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const { patientId, measuredOn, notes } = parsed.data;
  const values = { ...pickVitals(parsed.data), measuredOn, notes };

  if (vitalsId) {
    await db
      .update(vitalSigns)
      .set(values)
      .where(and(eq(vitalSigns.id, vitalsId), eq(vitalSigns.patientId, patientId)));
  } else {
    await db.insert(vitalSigns).values({ ...values, patientId });
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Đã lưu chỉ số." };
}

export async function deleteVitals(id: number) {
  await requireSession();
  await db.delete(vitalSigns).where(eq(vitalSigns.id, id));
  revalidatePath("/", "layout");
}
