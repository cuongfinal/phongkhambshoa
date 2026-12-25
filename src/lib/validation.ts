import { z } from "zod";

/** Optional free-text field: blank → null. */
const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .transform((v) => v ?? null);

const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Ngày không hợp lệ")
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .transform((v) => v ?? null);

const requiredDate = z
  .string({ error: "Vui lòng chọn ngày" })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Vui lòng chọn ngày");

const id = z.coerce.number({ error: "Không hợp lệ" }).int().positive("Vui lòng chọn");

export const patientSchema = z.object({
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên"),
  gender: z.enum(["nam", "nu", "khac"]).default("khac"),
  dateOfBirth: optionalDate,
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[0-9 +().-]{8,15}$/.test(v), "Số điện thoại không hợp lệ")
    .transform((v) => (v === "" ? null : v.replace(/\s+/g, "")))
    .optional()
    .transform((v) => v ?? null),
  address: optionalText,
  idNumber: optionalText,
  insuranceNumber: optionalText,
  allergies: optionalText,
  medicalHistory: optionalText,
  notes: optionalText,
});

export const medicineSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên thuốc"),
  activeIngredient: optionalText,
  strength: optionalText,
  dosageForm: optionalText,
  unit: optionalText,
  usageNotes: optionalText,
});

/** Fields of a medicine created inline from the prescribe form (prefixed `newMed_`). */
export const NEW_MED_PREFIX = "newMed_";
export function newMedicineInput(formData: FormData) {
  const pick = (k: string) => String(formData.get(NEW_MED_PREFIX + k) ?? "");
  return {
    name: pick("name"),
    activeIngredient: pick("activeIngredient"),
    strength: pick("strength"),
    dosageForm: pick("dosageForm"),
    unit: pick("unit"),
    usageNotes: "",
  };
}

export const patientMedicationSchema = z
  .object({
    patientId: id,
    medicineId: id,
    dosage: z.string().trim().min(1, "Vui lòng nhập liều dùng"),
    frequency: z.string().trim().min(1, "Vui lòng nhập số lần dùng"),
    instructions: optionalText,
    startDate: requiredDate,
    endDate: optionalDate,
    notes: optionalText,
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "Ngày kết thúc phải sau ngày bắt đầu",
  });

export const followUpSchema = z.object({
  patientId: id,
  scheduledDate: requiredDate,
  scheduledTime: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{2}:\d{2}$/.test(v), "Giờ không hợp lệ")
    .transform((v) => (v === "" ? null : v))
    .optional()
    .transform((v) => v ?? null),
  reason: optionalText,
  notes: optionalText,
});

/** Optional number with range check; accepts "36,5" as well as "36.5". */
function optionalNumber(label: string, min: number, max: number, integer = false) {
  return z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
        ctx.addIssue({ code: "custom", message: `${label} phải trong khoảng ${min}–${max}` });
        return z.NEVER;
      }
      return n;
    });
}

export const vitalFields = {
  systolic: optionalNumber("Huyết áp tâm thu", 50, 300, true),
  diastolic: optionalNumber("Huyết áp tâm trương", 30, 200, true),
  pulse: optionalNumber("Mạch", 20, 250, true),
  temperature: optionalNumber("Nhiệt độ", 30, 45),
  weight: optionalNumber("Cân nặng", 0.5, 400),
  height: optionalNumber("Chiều cao", 30, 250),
  spo2: optionalNumber("SpO2", 50, 100, true),
  glucose: optionalNumber("Đường huyết", 1, 40),
};

export const VITAL_KEYS = Object.keys(vitalFields) as Array<keyof typeof vitalFields>;

type VitalValues = { [K in keyof typeof vitalFields]: number | null };

export function hasAnyVital(v: VitalValues) {
  return VITAL_KEYS.some((k) => v[k] != null);
}

/** Both blood-pressure numbers or neither. */
function bpPair(v: VitalValues, ctx: z.RefinementCtx) {
  if ((v.systolic == null) !== (v.diastolic == null)) {
    ctx.addIssue({ code: "custom", path: [v.systolic == null ? "systolic" : "diastolic"], message: "Nhập đủ cả tâm thu và tâm trương" });
  } else if (v.systolic != null && v.diastolic != null && v.diastolic >= v.systolic) {
    ctx.addIssue({ code: "custom", path: ["diastolic"], message: "Tâm trương phải nhỏ hơn tâm thu" });
  }
}

export const vitalsSchema = z
  .object({
    patientId: id,
    measuredOn: requiredDate,
    notes: optionalText,
    ...vitalFields,
  })
  .superRefine((v, ctx) => {
    bpPair(v, ctx);
    if (!hasAnyVital(v)) ctx.addIssue({ code: "custom", path: ["form"], message: "Nhập ít nhất một chỉ số" });
  });

export const visitSchema = z
  .object({
    patientId: id,
    visitDate: requiredDate,
    reason: optionalText,
    examination: optionalText,
    icdCode: optionalText,
    diagnosis: optionalText,
    treatment: optionalText,
    advice: optionalText,
    notes: optionalText,
    sourceFollowUpId: z.coerce.number().int().positive().optional().catch(undefined),
    nextFollowUpDate: optionalDate,
    nextFollowUpTime: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{2}:\d{2}$/.test(v), "Giờ không hợp lệ")
      .transform((v) => (v === "" ? null : v))
      .optional()
      .transform((v) => v ?? null),
    nextFollowUpReason: optionalText,
    ...vitalFields,
  })
  .superRefine((v, ctx) => {
    bpPair(v, ctx);
    if (v.nextFollowUpDate && v.nextFollowUpDate <= v.visitDate) {
      ctx.addIssue({ code: "custom", path: ["nextFollowUpDate"], message: "Ngày tái khám phải sau ngày khám" });
    }
  });

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  /** Echo of submitted values so fields keep their input after a failed submit. */
  values?: Record<string, string>;
};

export function formValues(formData: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value;
  }
  return values;
}

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

export function invalid(error: z.ZodError, formData: FormData): FormState {
  return {
    ok: false,
    message: "Vui lòng kiểm tra lại các trường được đánh dấu.",
    errors: fieldErrors(error),
    values: formValues(formData),
  };
}
