"use client";

import { useActionState, useEffect } from "react";
import { createFollowUp, updateFollowUp } from "@/lib/actions";
import { addDaysISO, addMonthsISO } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import { Combobox } from "./combobox";
import { Button, errorProps, Field, Input, Textarea } from "./ui";
import { FormMessage, SubmitButton } from "./ui/client";

export type PatientOption = { id: number; code: string; fullName: string; phone: string | null };

export type FollowUpValues = {
  id: number;
  patientId: number;
  scheduledDate: string;
  scheduledTime: string | null;
  reason: string | null;
  notes: string | null;
};

const QUICK_DAYS: Array<{ label: string; add: (iso: string) => string }> = [
  { label: "1 tuần", add: (d) => addDaysISO(d, 7) },
  { label: "2 tuần", add: (d) => addDaysISO(d, 14) },
  { label: "1 tháng", add: (d) => addMonthsISO(d, 1) },
  { label: "3 tháng", add: (d) => addMonthsISO(d, 3) },
];

/**
 * Create / edit a follow-up appointment. Pass `patientId` to lock the patient
 * (patient detail page) or `patients` to show a picker (follow-ups page).
 */
export function FollowUpForm({
  patientId,
  patients,
  initial,
  today,
  onDone,
}: {
  patientId?: number;
  patients?: PatientOption[];
  initial?: FollowUpValues;
  today: string;
  onDone: () => void;
}) {
  const action = initial ? updateFollowUp.bind(null, initial.id) : createFollowUp;
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const e = state.errors;
  const v = (name: keyof FollowUpValues, fallback = "") =>
    state.values?.[name] ?? (initial?.[name] != null ? String(initial[name]) : fallback);

  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  const lockedPatient = initial?.patientId ?? patientId;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {!state.ok && <FormMessage state={state} />}

      {lockedPatient ? (
        <input type="hidden" name="patientId" value={lockedPatient} />
      ) : (
        <Field label="Bệnh nhân" htmlFor="patientId" error={e?.patientId} required>
          <Combobox
            id="patientId"
            name="patientId"
            defaultValue={Number(v("patientId")) || null}
            placeholder="Gõ tên, SĐT hoặc mã BN…"
            invalid={!!e?.patientId}
            describedBy={e?.patientId ? "patientId-error" : undefined}
            options={(patients ?? []).map((p) => ({
              id: p.id,
              label: p.fullName,
              sub: [p.code, p.phone].filter(Boolean).join(" · "),
              keywords: `${p.code} ${p.phone ?? ""}`,
            }))}
          />
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
        <Field label="Ngày tái khám" htmlFor="scheduledDate" error={e?.scheduledDate} required>
          <Input
            id="scheduledDate"
            name="scheduledDate"
            type="date"
            defaultValue={v("scheduledDate", addDaysISO(today, 7))}
            {...errorProps("scheduledDate", e)}
          />
        </Field>
        <Field label="Giờ hẹn" htmlFor="scheduledTime" error={e?.scheduledTime}>
          <Input id="scheduledTime" name="scheduledTime" type="time" step={900} defaultValue={v("scheduledTime")} />
        </Field>
      </div>
      <div className="-mt-2 flex flex-wrap gap-1.5" aria-label="Chọn nhanh">
        {QUICK_DAYS.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => {
              const input = document.getElementById("scheduledDate") as HTMLInputElement | null;
              if (input) input.value = q.add(today);
            }}
            className="h-8 cursor-pointer rounded-full border border-border-strong px-3 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            +{q.label}
          </button>
        ))}
      </div>

      <Field label="Lý do / nội dung tái khám" htmlFor="reason">
        <Input id="reason" name="reason" placeholder="VD: Kiểm tra huyết áp, xét nghiệm lại đường huyết" defaultValue={v("reason")} />
      </Field>
      <Field label="Ghi chú" htmlFor="fuNotes">
        <Textarea id="fuNotes" name="notes" rows={2} defaultValue={v("notes")} />
      </Field>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="secondary" onClick={onDone}>
          Hủy
        </Button>
        <SubmitButton>{initial ? "Lưu thay đổi" : "Đặt lịch"}</SubmitButton>
      </div>
    </form>
  );
}
