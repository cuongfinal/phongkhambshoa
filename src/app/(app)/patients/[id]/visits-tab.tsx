import { ChevronDown, Pencil, Printer, Stethoscope, Trash2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, buttonClass, Card, cn, EmptyState, LinkButton } from "@/components/ui";
import { ConfirmAction } from "@/components/ui/client";
import { deleteVisit } from "@/lib/actions";
import { formatDate, weekdayOf } from "@/lib/format";
import type { PatientVisit } from "@/lib/queries";
import { formatVitalsInline } from "@/lib/vitals";

export function VisitsTab({
  patientId,
  visits,
  highlight,
}: {
  patientId: number;
  visits: PatientVisit[];
  highlight: number | null;
}) {
  if (visits.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Stethoscope className="h-6 w-6" aria-hidden />}
          title="Chưa có phiếu khám nào"
          description="Mỗi lần khám ghi lại triệu chứng, chẩn đoán, chỉ số và đơn thuốc."
          action={
            <LinkButton href={`/patients/${patientId}/visits/new`} size="sm">
              <Stethoscope className="h-4 w-4" aria-hidden />
              Ghi phiếu khám
            </LinkButton>
          }
        />
      </Card>
    );
  }

  const openId = highlight ?? visits[0].visit.id;

  return (
    <ol className="space-y-3">
      {visits.map(({ visit, vitals, nextFollowUpDate, nextFollowUpTime }) => {
        const vitalsText = vitals ? formatVitalsInline(vitals) : "";
        return (
          <li key={visit.id} id={`visit-${visit.id}`} className="scroll-mt-6">
            <Card className={cn(visit.id === highlight && "ring-2 ring-primary-border")}>
              <details open={visit.id === openId} className="group">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-muted/50">
                  <div className="w-32 shrink-0">
                    <p className="font-semibold text-foreground">{formatDate(visit.visitDate)}</p>
                    <p className="text-sm text-muted-foreground">{weekdayOf(visit.visitDate)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">
                      {visit.icdCode && <span className="text-primary">{visit.icdCode} · </span>}
                      {visit.diagnosis || <span className="font-normal text-muted-foreground">Chưa ghi chẩn đoán</span>}
                    </p>
                    {visit.reason && <p className="truncate text-sm text-muted-foreground">{visit.reason}</p>}
                  </div>
                  {visit.prescription.length > 0 && <Badge tone="primary">{visit.prescription.length} thuốc</Badge>}
                  <ChevronDown className="h-5 w-5 text-subtle-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>

                <div className="space-y-4 border-t border-border px-5 py-4 text-[15px]">
                  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    <Item label="Lý do khám">{visit.reason}</Item>
                    <Item label="Chỉ số">{vitalsText}</Item>
                    <Item label="Khám lâm sàng" wide>
                      {visit.examination}
                    </Item>
                    <Item label="Chỉ định / điều trị" wide>
                      {visit.treatment}
                    </Item>
                  </dl>

                  {visit.prescription.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-sm font-medium text-muted-foreground">Đơn thuốc</p>
                      <ol className="divide-y divide-border rounded-lg border border-border">
                        {visit.prescription.map((rx, i) => (
                          <li key={rx.patientMedicationId} className="flex flex-wrap items-baseline gap-x-3 px-4 py-2.5">
                            <span className="w-5 text-sm text-subtle-foreground tabular-nums">{i + 1}.</span>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium">
                                {rx.name} {rx.strength && <span className="font-normal text-muted-foreground">{rx.strength}</span>}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {rx.dosage} × {rx.frequency}
                                {rx.instructions && ` · ${rx.instructions}`}
                              </p>
                            </div>
                            {rx.quantity && <span className="text-sm font-medium tabular-nums">SL: {rx.quantity}</span>}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    <Item label="Lời dặn" wide>
                      {visit.advice}
                    </Item>
                    <Item label="Hẹn tái khám">
                      {nextFollowUpDate && `${formatDate(nextFollowUpDate)}${nextFollowUpTime ? ` lúc ${nextFollowUpTime}` : ""}`}
                    </Item>
                    <Item label="Ghi chú nội bộ">{visit.notes}</Item>
                  </dl>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <Link href={`/print/visits/${visit.id}`} className={buttonClass("primary", "sm")}>
                      <Printer className="h-4 w-4" aria-hidden />
                      In đơn thuốc
                    </Link>
                    <Link href={`/patients/${patientId}/visits/${visit.id}/edit`} className={buttonClass("secondary", "sm")}>
                      <Pencil className="h-4 w-4" aria-hidden />
                      Sửa
                    </Link>
                    <ConfirmAction
                      action={deleteVisit.bind(null, visit.id)}
                      title="Xóa phiếu khám?"
                      description="Phiếu khám và chỉ số đo trong lần khám này sẽ bị xóa. Lịch tái khám đã đặt vẫn được giữ."
                      confirmLabel="Xóa phiếu"
                      triggerClassName={buttonClass("ghost", "sm", "hover:text-danger")}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Xóa
                    </ConfirmAction>
                  </div>
                </div>
              </details>
            </Card>
          </li>
        );
      })}
    </ol>
  );
}

function Item({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn(wide && "sm:col-span-2")}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-line text-foreground">{children || <span className="text-subtle-foreground">—</span>}</dd>
    </div>
  );
}
