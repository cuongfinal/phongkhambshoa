"use client";

import { useActionState, useEffect, useState } from "react";
import { assignMedication, updateMedication } from "@/lib/actions";
import { medicineDisplayName } from "@/lib/format";
import type { FormState } from "@/lib/validation";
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

      <Field label="Thuốc" htmlFor="medicineId" error={e?.medicineId} required>
        <Combobox
          id="medicineId"
          name="medicineId"
          defaultValue={Number(v("medicineId")) || null}
          placeholder="Gõ tên thuốc hoặc hoạt chất…"
          emptyText="Không có thuốc phù hợp — thêm ở Danh mục thuốc"
          invalid={!!e?.medicineId}
          describedBy={e?.medicineId ? "medicineId-error" : undefined}
          options={medicines.map((m) => ({
            id: m.id,
            label: medicineDisplayName(m),
            sub: [m.activeIngredient, m.dosageForm].filter(Boolean).join(" · ") || null,
            keywords: m.activeIngredient ?? "",
          }))}
          onChange={(o) => setHint(medicines.find((m) => m.id === o?.id)?.usageNotes ?? null)}
        />
        {hint && <p className="text-sm text-muted-foreground">Gợi ý: {hint}</p>}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Liều mỗi lần" htmlFor="dosage" error={e?.dosage} required>
          <Input id="dosage" name="dosage" placeholder="VD: 1 viên" defaultValue={v("dosage")} {...errorProps("dosage", e)} />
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
            {FREQUENCIES.map((f) => <option key={f} value={f} />)}
          </datalist>
        </Field>
      </div>

      <Field label="Cách dùng" htmlFor="instructions">
        <Input id="instructions" name="instructions" list="instruction-options" placeholder="VD: Sau ăn sáng và tối" defaultValue={v("instructions")} />
        <datalist id="instruction-options">
          {INSTRUCTIONS.map((f) => <option key={f} value={f} />)}
        </datalist>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bắt đầu" htmlFor="startDate" error={e?.startDate} required>
          <Input id="startDate" name="startDate" type="date" defaultValue={v("startDate", today)} {...errorProps("startDate", e)} />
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
