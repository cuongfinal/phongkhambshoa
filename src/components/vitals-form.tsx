"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect } from "react";
import type { VitalSigns } from "@/db/schema";
import { deleteVitals, saveVitals } from "@/lib/actions";
import type { FormState } from "@/lib/validation";
import { Button, buttonClass, errorProps, Field, Input } from "./ui";
import { ConfirmAction, FormMessage, Modal, SubmitButton } from "./ui/client";
import { VitalsFields } from "./vitals-fields";

function VitalsForm({
  patientId,
  initial,
  today,
  onDone,
}: {
  patientId: number;
  initial?: VitalSigns;
  today: string;
  onDone: () => void;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveVitals.bind(null, initial?.id ?? null), {});
  const e = state.errors;

  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="patientId" value={patientId} />
      {!state.ok && (
        <FormMessage state={{ ok: false, message: e?.form ?? state.message }} />
      )}
      <Field label="Ngày đo" htmlFor="measuredOn" error={e?.measuredOn} required className="sm:max-w-48">
        <Input
          id="measuredOn"
          name="measuredOn"
          type="date"
          max={today}
          defaultValue={state.values?.measuredOn ?? initial?.measuredOn ?? today}
          {...errorProps("measuredOn", e)}
        />
      </Field>
      <VitalsFields values={initial} echo={state.values} errors={e} />
      <Field label="Ghi chú" htmlFor="vitalNotes">
        <Input id="vitalNotes" name="notes" placeholder="VD: đo sau khi nghỉ 5 phút, đường huyết lúc đói" defaultValue={state.values?.notes ?? initial?.notes ?? ""} />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="secondary" onClick={onDone}>
          Hủy
        </Button>
        <SubmitButton>Lưu chỉ số</SubmitButton>
      </div>
    </form>
  );
}

export function VitalsModalButton({
  patientId,
  initial,
  today,
}: {
  patientId: number;
  initial?: VitalSigns;
  today: string;
}) {
  return (
    <Modal
      title={initial ? "Sửa chỉ số" : "Ghi chỉ số sinh tồn"}
      size="lg"
      trigger={(open) =>
        initial ? (
          <button type="button" onClick={open} className={buttonClass("ghost", "sm", "w-9 px-0")} aria-label="Sửa chỉ số">
            <Pencil className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <button type="button" onClick={open} className={buttonClass("primary", "sm")}>
            <Plus className="h-4 w-4" aria-hidden />
            Ghi chỉ số
          </button>
        )
      }
    >
      {(close) => <VitalsForm patientId={patientId} initial={initial} today={today} onDone={close} />}
    </Modal>
  );
}

export function DeleteVitalsButton({ id }: { id: number }) {
  return (
    <ConfirmAction
      action={() => deleteVitals(id)}
      title="Xóa lần đo này?"
      confirmLabel="Xóa"
      triggerClassName={buttonClass("ghost", "sm", "w-9 px-0 hover:text-danger")}
      triggerLabel="Xóa lần đo"
    >
      <Trash2 className="h-4 w-4" aria-hidden />
    </ConfirmAction>
  );
}
