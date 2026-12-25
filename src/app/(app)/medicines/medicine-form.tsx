"use client";

import { Pencil, Plus } from "lucide-react";
import { useActionState, useEffect } from "react";
import { Button, buttonClass, errorProps, Field, Input, Textarea } from "@/components/ui";
import { FormMessage, Modal, SubmitButton } from "@/components/ui/client";
import { saveMedicine } from "@/lib/actions";
import type { FormState } from "@/lib/validation";

export type MedicineValues = {
  id: number;
  name: string;
  activeIngredient: string | null;
  strength: string | null;
  dosageForm: string | null;
  unit: string | null;
  usageNotes: string | null;
};

const FORMS = ["Viên nén", "Viên nang", "Viên sủi", "Siro", "Gói bột", "Thuốc nhỏ", "Thuốc mỡ", "Ống tiêm"];
const UNITS = ["viên", "gói", "chai", "lọ", "ống", "tuýp", "ml"];

function MedicineForm({ initial, onDone }: { initial?: MedicineValues; onDone: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(saveMedicine, {});
  const e = state.errors;
  const v = (name: keyof MedicineValues) =>
    state.values?.[name] ?? (initial?.[name] != null ? String(initial[name]) : "");

  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4" noValidate>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      {!state.ok && <FormMessage state={state} />}
      <Field label="Tên thuốc" htmlFor="name" error={e?.name} required>
        <Input id="name" name="name" placeholder="VD: Amlodipin" defaultValue={v("name")} {...errorProps("name", e)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Hoạt chất" htmlFor="activeIngredient">
          <Input id="activeIngredient" name="activeIngredient" placeholder="VD: Amlodipine besylate" defaultValue={v("activeIngredient")} />
        </Field>
        <Field label="Hàm lượng" htmlFor="strength">
          <Input id="strength" name="strength" placeholder="VD: 5mg" defaultValue={v("strength")} />
        </Field>
        <Field label="Dạng bào chế" htmlFor="dosageForm">
          <Input id="dosageForm" name="dosageForm" list="dosage-forms" defaultValue={v("dosageForm")} />
          <datalist id="dosage-forms">
            {FORMS.map((f) => <option key={f} value={f} />)}
          </datalist>
        </Field>
        <Field label="Đơn vị" htmlFor="unit">
          <Input id="unit" name="unit" list="units" defaultValue={v("unit")} />
          <datalist id="units">
            {UNITS.map((f) => <option key={f} value={f} />)}
          </datalist>
        </Field>
      </div>
      <Field label="Cách dùng thường gặp" htmlFor="usageNotes" hint="Hiển thị làm gợi ý khi kê thuốc cho bệnh nhân">
        <Textarea id="usageNotes" name="usageNotes" rows={2} placeholder="VD: 1 viên/ngày, uống buổi sáng" defaultValue={v("usageNotes")} />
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

export function MedicineModalButton({ initial }: { initial?: MedicineValues }) {
  return (
    <Modal
      title={initial ? "Sửa thông tin thuốc" : "Thêm thuốc vào danh mục"}
      trigger={(open) =>
        initial ? (
          <button type="button" onClick={open} className={buttonClass("ghost", "sm", "w-9 px-0")} aria-label={`Sửa ${initial.name}`}>
            <Pencil className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <button type="button" onClick={open} className={buttonClass("primary")}>
            <Plus className="h-4 w-4" aria-hidden />
            Thêm thuốc
          </button>
        )
      }
    >
      {(close) => <MedicineForm initial={initial} onDone={close} />}
    </Modal>
  );
}
