"use client";

import { Loader2, Printer } from "lucide-react";
import Link from "next/link";
import { useActionState, useRef, type ReactNode } from "react";
import type { MedicineOption } from "@/components/medication-form";
import { MedicationModalButton } from "@/components/modal-buttons";
import { Button, buttonClass, Card, cn, errorProps, Field, Input, Textarea } from "@/components/ui";
import { FormMessage } from "@/components/ui/client";
import { VitalsFields } from "@/components/vitals-fields";
import { saveVisit } from "@/lib/actions";
import { addDaysISO, addMonthsISO } from "@/lib/format";
import { COMMON_ICD10 } from "@/lib/icd10";
import type { FormState } from "@/lib/validation";
import type { VitalsLike } from "@/lib/vitals";

export type RxOption = {
  id: number;
  name: string;
  strength: string | null;
  dosage: string;
  frequency: string;
  instructions: string | null;
  unit: string | null;
  checked: boolean;
  quantity: string | null;
  stopped: boolean;
};

export type VisitInitial = {
  visitDate: string;
  reason: string | null;
  examination: string | null;
  icdCode: string | null;
  diagnosis: string | null;
  treatment: string | null;
  advice: string | null;
  notes: string | null;
  nextFollowUpDate: string | null;
  nextFollowUpTime: string | null;
  nextFollowUpReason: string | null;
  vitals: VitalsLike | null;
};

const QUICK_DAYS: Array<{ label: string; add: (iso: string) => string }> = [
  { label: "1 tuần", add: (d) => addDaysISO(d, 7) },
  { label: "2 tuần", add: (d) => addDaysISO(d, 14) },
  { label: "1 tháng", add: (d) => addMonthsISO(d, 1) },
  { label: "3 tháng", add: (d) => addMonthsISO(d, 3) },
];

const ADVICE_SNIPPETS = [
  "Uống thuốc đúng giờ, không tự ý ngưng thuốc.",
  "Ăn nhạt, hạn chế muối, đường, dầu mỡ.",
  "Tập thể dục nhẹ 30 phút mỗi ngày.",
  "Tái khám ngay khi có dấu hiệu bất thường.",
];

function Section({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function VisitForm({
  patientId,
  visitId,
  sourceFollowUpId,
  initial,
  rxOptions,
  medicines,
  today,
  cancelHref,
}: {
  patientId: number;
  visitId: number | null;
  sourceFollowUpId?: number;
  initial: VisitInitial;
  rxOptions: RxOption[];
  medicines: MedicineOption[];
  today: string;
  cancelHref: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveVisit.bind(null, visitId), {});
  const e = state.errors;
  const echo = state.values;
  const v = (name: keyof VisitInitial, fallback = "") =>
    echo?.[name] ?? (initial[name] != null ? String(initial[name]) : fallback);

  const diagnosisRef = useRef<HTMLInputElement>(null);
  const adviceRef = useRef<HTMLTextAreaElement>(null);
  const followUpRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <form id="visit-form" action={action} className="space-y-6" noValidate>
        <input type="hidden" name="patientId" value={patientId} />
        {sourceFollowUpId && <input type="hidden" name="sourceFollowUpId" value={sourceFollowUpId} />}
        <FormMessage state={state} />

        <Section title="Lượt khám">
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
            <Field label="Ngày khám" htmlFor="visitDate" error={e?.visitDate} required>
              <Input id="visitDate" name="visitDate" type="date" max={today} defaultValue={v("visitDate", today)} {...errorProps("visitDate", e)} />
            </Field>
            <Field label="Lý do khám / triệu chứng" htmlFor="reason">
              <Input id="reason" name="reason" placeholder="VD: Đau đầu, chóng mặt 3 ngày" defaultValue={v("reason")} />
            </Field>
          </div>
        </Section>

        <Section title="Chỉ số sinh tồn" description="Bỏ trống các chỉ số không đo">
          <VitalsFields values={initial.vitals} echo={echo} errors={e} />
        </Section>

        <Section title="Khám & chẩn đoán">
          <div className="grid gap-4">
            <Field label="Khám lâm sàng" htmlFor="examination">
              <Textarea id="examination" name="examination" rows={3} placeholder="Tim đều, phổi trong, bụng mềm…" defaultValue={v("examination")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
              <Field label="Mã ICD-10" htmlFor="icdCode" hint="Gõ mã hoặc chọn từ gợi ý">
                <Input
                  id="icdCode"
                  name="icdCode"
                  list="icd-options"
                  autoComplete="off"
                  placeholder="I10"
                  defaultValue={v("icdCode")}
                  onChange={(ev) => {
                    const code = ev.target.value.trim().toUpperCase();
                    const match = COMMON_ICD10.find((i) => i.code === code);
                    if (match && diagnosisRef.current && !diagnosisRef.current.value.trim()) {
                      diagnosisRef.current.value = match.name;
                    }
                  }}
                />
                <datalist id="icd-options">
                  {COMMON_ICD10.map((i) => (
                    <option key={i.code} value={i.code} label={i.name} />
                  ))}
                </datalist>
              </Field>
              <Field label="Chẩn đoán" htmlFor="diagnosis">
                <Input ref={diagnosisRef} id="diagnosis" name="diagnosis" defaultValue={v("diagnosis")} />
              </Field>
            </div>
            <Field label="Chỉ định / hướng điều trị" htmlFor="treatment">
              <Textarea id="treatment" name="treatment" rows={2} placeholder="VD: Xét nghiệm công thức máu, chỉnh liều Amlodipin" defaultValue={v("treatment")} />
            </Field>
          </div>
        </Section>

        <Section
          title="Đơn thuốc"
          description="Chọn thuốc in trên đơn và ghi số lượng cấp. Đơn được lưu lại theo lượt khám."
          // The modal portals to <body>, so its form is not nested in this one.
          action={<MedicationModalButton patientId={patientId} medicines={medicines} today={today} className={buttonClass("secondary", "sm")} />}
        >
          {rxOptions.length === 0 ? (
            <p className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
              Bệnh nhân chưa có thuốc đang dùng. Bấm “Thêm thuốc” để kê, thuốc sẽ hiện ở đây.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {rxOptions.map((m) => (
                <li key={m.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", m.stopped && "bg-muted/50")}>
                  <input
                    id={`rx_include_${m.id}`}
                    name={`rx_include_${m.id}`}
                    type="checkbox"
                    defaultChecked={echo ? echo[`rx_include_${m.id}`] === "on" : m.checked}
                    className="h-5 w-5 cursor-pointer accent-[var(--color-primary)]"
                  />
                  <label htmlFor={`rx_include_${m.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <span className="font-medium text-foreground">
                      {m.name}
                      {m.strength && <span className="font-normal text-muted-foreground"> {m.strength}</span>}
                    </span>
                    {m.stopped && <span className="ml-2 text-xs text-muted-foreground">(đã ngưng)</span>}
                    <span className="block text-sm text-muted-foreground">
                      {m.dosage} × {m.frequency}
                      {m.instructions && ` · ${m.instructions}`}
                    </span>
                  </label>
                  <div className="w-36">
                    <label htmlFor={`rx_qty_${m.id}`} className="sr-only">
                      Số lượng {m.name}
                    </label>
                    <Input
                      id={`rx_qty_${m.id}`}
                      name={`rx_qty_${m.id}`}
                      placeholder={`SL${m.unit ? ` (${m.unit})` : ""}`}
                      defaultValue={echo?.[`rx_qty_${m.id}`] ?? m.quantity ?? ""}
                      className="h-10"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Lời dặn" description="In trên đơn thuốc">
          <Textarea ref={adviceRef} id="advice" name="advice" rows={3} defaultValue={v("advice")} aria-label="Lời dặn" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ADVICE_SNIPPETS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => {
                  const el = adviceRef.current;
                  if (!el || el.value.includes(a)) return;
                  el.value = el.value.trim() ? `${el.value.trim()}\n${a}` : a;
                }}
                className="cursor-pointer rounded-full border border-border-strong px-3 py-1 text-left text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                + {a}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Hẹn tái khám" description="Để trống nếu không hẹn. Lịch hẹn sẽ hiện ở mục Lịch tái khám.">
          <div className="grid gap-4 sm:grid-cols-[12rem_9rem_1fr]">
            <Field label="Ngày tái khám" htmlFor="nextFollowUpDate" error={e?.nextFollowUpDate}>
              <Input ref={followUpRef} id="nextFollowUpDate" name="nextFollowUpDate" type="date" defaultValue={v("nextFollowUpDate")} {...errorProps("nextFollowUpDate", e)} />
            </Field>
            <Field label="Giờ hẹn" htmlFor="nextFollowUpTime">
              <Input id="nextFollowUpTime" name="nextFollowUpTime" type="time" step={900} defaultValue={v("nextFollowUpTime")} />
            </Field>
            <Field label="Nội dung tái khám" htmlFor="nextFollowUpReason">
              <Input id="nextFollowUpReason" name="nextFollowUpReason" placeholder="VD: Đo lại huyết áp" defaultValue={v("nextFollowUpReason")} />
            </Field>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_DAYS.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  const base = (document.getElementById("visitDate") as HTMLInputElement | null)?.value || today;
                  if (followUpRef.current) followUpRef.current.value = q.add(base);
                }}
                className="h-8 cursor-pointer rounded-full border border-border-strong px-3 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                +{q.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                if (followUpRef.current) followUpRef.current.value = "";
              }}
              className="h-8 cursor-pointer rounded-full px-3 text-sm text-muted-foreground hover:text-foreground"
            >
              Không hẹn
            </button>
          </div>
        </Section>

        <Section title="Ghi chú nội bộ" description="Không in ra đơn">
          <Textarea id="visitNotes" name="notes" rows={2} defaultValue={v("notes")} aria-label="Ghi chú nội bộ" />
        </Section>
      </form>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-col-reverse gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:flex-row sm:justify-end sm:px-6 lg:-mx-8 lg:px-8">
        <Link href={cancelHref} className={buttonClass("secondary")}>
          Hủy
        </Link>
        <Button type="submit" form="visit-form" name="intent" value="print" variant="secondary" disabled={pending}>
          <Printer className="h-4 w-4" aria-hidden />
          Lưu & in đơn
        </Button>
        <Button type="submit" form="visit-form" disabled={pending} aria-busy={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {pending ? "Đang lưu…" : "Lưu phiếu khám"}
        </Button>
      </div>
    </>
  );
}
