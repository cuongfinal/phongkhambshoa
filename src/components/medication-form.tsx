"use client";

import { PackagePlus, X } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { assignMedication, updateMedication } from "@/lib/actions";
import { medicineDisplayName } from "@/lib/format";
import { NEW_MED_PREFIX, type FormState } from "@/lib/validation";
import { Combobox } from "./combobox";
import { Button, errorProps, Field, Input, Textarea } from "./ui";
import { FormMessage, SubmitButton } from "./ui/client";

export type MedicineOption = {
  id: number;
  name: string;
  strength: string | null;
  dosageForm: string | null;
  activeIngredient: string | null;
  usageNotes: string | null;
};

export type MedicationValues = {
  id: number;
  medicineId: number;
  dosage: string;
  frequency: string;
  instructions: string | null;
  startDate: string;
  endDate: string | null;
  notes: string | null;
};

const FREQUENCIES = ["1 lần/ngày", "2 lần/ngày", "3 lần/ngày", "Mỗi tối", "Khi cần"];
const INSTRUCTIONS = ["Sau ăn", "Trước ăn 30 phút", "Trong bữa ăn", "Trước khi ngủ", "Uống nhiều nước"];
const DOSAGE_FORMS = ["Viên nén", "Viên nang", "Viên sủi", "Siro", "Gói bột", "Thuốc nhỏ", "Thuốc mỡ", "Ống tiêm"];
const UNITS = ["viên", "gói", "chai", "lọ", "ống", "tuýp", "ml"];

/** Inline fields for a medicine that is not in the catalog yet; saved together with the assignment. */
function NewMedicineFields({
  initialName,
  values,
  errors,
  onCancel,
}: {
  initialName: string;
  values?: Record<string, string>;
  errors?: Record<string, string>;
  onCancel: () => void;
}) {
  const f = (k: string) => NEW_MED_PREFIX + k;
  const val = (k: string, fallback = "") => values?.[f(k)] ?? fallback;
  return (
    <div className="space-y-3 rounded-lg border border-primary/30 bg-primary-soft/40 p-3 sm:p-4">
      <input type="hidden" name="newMedicine" value="1" />
      <div className="flex items-start gap-2">
        <PackagePlus className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <p className="min-w-0 flex-1 text-sm text-foreground">
          <span className="font-medium">Thuốc mới</span>
          <span className="text-muted-foreground"> — sẽ được thêm vào danh mục thuốc khi lưu.</span>
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="-mt-1 -mr-1 inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground hover:bg-surface hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden />
          Chọn thuốc có sẵn
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tên thuốc" htmlFor={f("name")} error={errors?.[f("name")]} required>
          <Input
            id={f("name")}
            name={f("name")}
            defaultValue={val("name", initialName)}
            autoFocus
            {...errorProps(f("name"), errors)}
          />
        </Field>
        <Field label="Hàm lượng" htmlFor={f("strength")}>
          <Input id={f("strength")} name={f("strength")} placeholder="VD: 500mg" defaultValue={val("strength")} />
        </Field>
        <Field label="Dạng bào chế" htmlFor={f("dosageForm")}>
          <Input id={f("dosageForm")} name={f("dosageForm")} list="newmed-forms" defaultValue={val("dosageForm")} />
          <datalist id="newmed-forms">
            {DOSAGE_FORMS.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </Field>
        <Field label="Đơn vị cấp" htmlFor={f("unit")}>
          <Input
            id={f("unit")}
            name={f("unit")}
            list="newmed-units"
            placeholder="VD: viên"
            defaultValue={val("unit")}
          />
          <datalist id="newmed-units">
            {UNITS.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </Field>
      </div>
      <Field label="Hoạt chất" htmlFor={f("activeIngredient")}>
        <Input
          id={f("activeIngredient")}
          name={f("activeIngredient")}
          placeholder="Không bắt buộc"
          defaultValue={val("activeIngredient")}
        />
      </Field>
    </div>
  );
}

/** Assign a medicine to a patient (or edit an existing assignment). */
export function MedicationForm({
  patientId,
  medicines,
  initial,
  today,
  onDone,
}: {
  patientId: number;
  medicines: MedicineOption[];
  initial?: MedicationValues;
  today: string;
  onDone: () => void;
}) {
  const action = initial ? updateMedication.bind(null, initial.id) : assignMedication;
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const [hint, setHint] = useState<string | null>(
    () => medicines.find((m) => m.id === initial?.medicineId)?.usageNotes ?? null,
  );
  // Name typed in the picker when the medicine is not in the catalog (null = picking from catalog).
  const [newName, setNewName] = useState<string | null>(null);
  const e = state.errors;
  const v = (name: keyof MedicationValues, fallback = "") =>
    state.values?.[name] ?? (initial?.[name] != null ? String(initial[name]) : fallback);

  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="patientId" value={patientId} />
      {!state.ok && <FormMessage state={state} />}

      {newName !== null ? (
        <NewMedicineFields
          initialName={newName}
          values={state.values?.newMedicine === "1" ? state.values : undefined}
          errors={e}
          onCancel={() => setNewName(null)}
        />
      ) : (
        <Field label="Thuốc" htmlFor="medicineId" error={e?.medicineId} required>
          <Combobox
            id="medicineId"
            name="medicineId"
            defaultValue={Number(v("medicineId")) || null}
            placeholder="Gõ tên thuốc hoặc hoạt chất…"
            emptyText={initial ? "Không có thuốc phù hợp" : "Gõ tên thuốc để tìm hoặc thêm mới"}
            invalid={!!e?.medicineId}
            describedBy={e?.medicineId ? "medicineId-error" : undefined}
            options={medicines.map((m) => ({
              id: m.id,
              label: medicineDisplayName(m),
              sub: [m.activeIngredient, m.dosageForm].filter(Boolean).join(" · ") || null,
              keywords: m.activeIngredient ?? "",
            }))}
            onChange={(o) => setHint(medicines.find((m) => m.id === o?.id)?.usageNotes ?? null)}
            // Only when assigning: an existing assignment keeps its catalog medicine.
            onCreate={initial ? undefined : (q) => setNewName(q)}
            createLabel={(q) => `Thêm “${q}” vào danh mục thuốc`}
          />
          {hint && <p className="text-sm text-muted-foreground">Gợi ý: {hint}</p>}
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Liều mỗi lần" htmlFor="dosage" error={e?.dosage} required>
          <Input
            id="dosage"
            name="dosage"
            placeholder="VD: 1 viên"
            defaultValue={v("dosage")}
            {...errorProps("dosage", e)}
          />
        </Field>
        <Field label="Số lần dùng" htmlFor="frequency" error={e?.frequency} required>
          <Input
            id="frequency"
            name="frequency"
            list="frequency-options"
            placeholder="VD: 2 lần/ngày"
            defaultValue={v("frequency")}
            {...errorProps("frequency", e)}
          />
          <datalist id="frequency-options">
            {FREQUENCIES.map((f) => (
              <option key={f} value={f} />
            ))}
          </datalist>
        </Field>
      </div>

      <Field label="Cách dùng" htmlFor="instructions">
        <Input
          id="instructions"
          name="instructions"
          list="instruction-options"
          placeholder="VD: Sau ăn sáng và tối"
          defaultValue={v("instructions")}
        />
        <datalist id="instruction-options">
          {INSTRUCTIONS.map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bắt đầu" htmlFor="startDate" error={e?.startDate} required>
          <Input
            id="startDate"
            name="startDate"
            type="date"
            defaultValue={v("startDate", today)}
            {...errorProps("startDate", e)}
          />
        </Field>
        <Field label="Kết thúc" htmlFor="endDate" error={e?.endDate} hint="Để trống nếu dùng lâu dài">
          <Input id="endDate" name="endDate" type="date" defaultValue={v("endDate")} {...errorProps("endDate", e)} />
        </Field>
      </div>

      <Field label="Ghi chú" htmlFor="medNotes">
        <Textarea id="medNotes" name="notes" rows={2} defaultValue={v("notes")} />
      </Field>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="secondary" onClick={onDone}>
          Hủy
        </Button>
        <SubmitButton>{initial ? "Lưu thay đổi" : "Thêm thuốc"}</SubmitButton>
      </div>
    </form>
  );
}
