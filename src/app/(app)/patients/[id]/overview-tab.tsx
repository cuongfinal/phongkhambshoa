import { Activity, CalendarClock, ClipboardList, FileText, Pencil, Pill, Stethoscope } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { FollowUpActions } from "@/components/follow-up-actions";
import { FollowUpStatusBadge, RelativeDay } from "@/components/follow-up-bits";
import { FollowUpModalButton, MedicationModalButton, MedicationRowActions } from "@/components/modal-buttons";
import { Badge, buttonClass, Card, CardHeader, EmptyState, LinkButton } from "@/components/ui";
import type { FollowUp, Patient, VitalSigns } from "@/db/schema";
import { formatDate } from "@/lib/format";
import type { getPatientMedications, listMedicineOptions, PatientVisit } from "@/lib/queries";
import { vitalItems } from "@/lib/vitals";

export function OverviewTab({
  patient,
  medications,
  followUps,
  medicineOptions,
  latestVisit,
  latestVitals,
  today,
}: {
  patient: Patient;
  medications: Awaited<ReturnType<typeof getPatientMedications>>;
  followUps: FollowUp[];
  medicineOptions: Awaited<ReturnType<typeof listMedicineOptions>>;
  latestVisit: PatientVisit | null;
  latestVitals: VitalSigns | null;
  today: string;
}) {
  const id = patient.id;
  const activeMeds = medications.filter((m) => m.status === "dang_dung");
  const pastMeds = medications.filter((m) => m.status === "da_ngung");
  const pending = followUps
    .filter((f) => f.status === "cho_kham")
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  const history = followUps.filter((f) => f.status !== "cho_kham");
  const nextVisit = pending[0];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {/* Current medications */}
        <Card>
          <CardHeader
            title="Thuốc đang dùng"
            description={activeMeds.length ? `${activeMeds.length} thuốc` : undefined}
            icon={<Pill className="h-5 w-5" aria-hidden />}
            action={<MedicationModalButton patientId={id} medicines={medicineOptions} today={today} />}
          />
          {activeMeds.length === 0 ? (
            <EmptyState
              title="Bệnh nhân chưa có thuốc đang dùng"
              description={medicineOptions.length === 0 ? "Danh mục thuốc đang trống — hãy thêm thuốc ở mục Danh mục thuốc trước." : undefined}
              action={
                medicineOptions.length === 0 && (
                  <LinkButton href="/medicines" size="sm" variant="secondary">
                    Mở danh mục thuốc
                  </LinkButton>
                )
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {activeMeds.map((m) => (
                <li key={m.id} className="flex items-start gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">
                      {m.medicineName}
                      {m.strength && <span className="font-normal text-muted-foreground"> {m.strength}</span>}
                    </p>
                    <p className="text-[15px] text-foreground/90">
                      {m.dosage} × {m.frequency}
                      {m.instructions && <span className="text-muted-foreground"> · {m.instructions}</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-subtle-foreground">
                      Từ {formatDate(m.startDate)}
                      {m.endDate ? ` đến ${formatDate(m.endDate)}` : " · dùng lâu dài"}
                      {m.endDate && m.endDate < today && (
                        <Badge tone="warning" className="ml-2">
                          Đã quá ngày kết thúc
                        </Badge>
                      )}
                    </p>
                    {m.notes && <p className="mt-1 text-sm text-muted-foreground">{m.notes}</p>}
                  </div>
                  <MedicationRowActions patientId={id} medicines={medicineOptions} medication={m} active today={today} />
                </li>
              ))}
            </ul>
          )}
          {pastMeds.length > 0 && (
            <details className="group border-t border-border">
              <summary className="flex h-11 cursor-pointer list-none items-center px-5 text-sm font-medium text-muted-foreground hover:text-foreground">
                Lịch sử thuốc đã ngưng ({pastMeds.length})
              </summary>
              <ul className="divide-y divide-border border-t border-border bg-muted/40">
                {pastMeds.map((m) => (
                  <li key={m.id} className="flex items-start gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1 text-muted-foreground">
                      <p className="font-medium">
                        {m.medicineName} {m.strength}
                      </p>
                      <p className="text-sm">
                        {m.dosage} × {m.frequency} · {formatDate(m.startDate)} → {formatDate(m.endDate)}
                      </p>
                    </div>
                    <MedicationRowActions patientId={id} medicines={medicineOptions} medication={m} active={false} today={today} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>

        {/* Follow-ups */}
        <Card>
          <CardHeader
            title="Lịch tái khám"
            description={nextVisit ? `Lần tới: ${formatDate(nextVisit.scheduledDate)}` : "Chưa có lịch hẹn"}
            icon={<CalendarClock className="h-5 w-5" aria-hidden />}
            action={<FollowUpModalButton patientId={id} today={today} />}
          />
          {followUps.length === 0 ? (
            <EmptyState title="Chưa có lịch tái khám" />
          ) : (
            <ul className="divide-y divide-border">
              {[...pending, ...history].map((f) => (
                <li key={f.id} className="flex items-start gap-3 px-4 py-3.5 sm:items-center sm:gap-4 sm:px-5">
                  <div className="w-28 shrink-0 sm:w-32">
                    <p className="font-medium text-foreground">{formatDate(f.scheduledDate)}</p>
                    <p className="text-sm">
                      {f.scheduledTime && <span className="text-muted-foreground">{f.scheduledTime} · </span>}
                      <RelativeDay date={f.scheduledDate} today={today} status={f.status} />
                    </p>
                  </div>
                  <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <FollowUpStatusBadge status={f.status} date={f.scheduledDate} today={today} />
                      {(f.reason || f.notes) && (
                        <p className="mt-1 text-sm break-words text-muted-foreground">
                          {f.reason}
                          {f.reason && f.notes && " — "}
                          {f.notes}
                        </p>
                      )}
                    </div>
                    <FollowUpActions
                      id={f.id}
                      status={f.status}
                      patientId={id}
                      className="mt-2 sm:mt-0 sm:shrink-0"
                      leading={
                        <FollowUpModalButton initial={f} today={today} className={buttonClass("ghost", "sm", "w-9 px-0")} label="Sửa lịch">
                          <Pencil className="h-4 w-4" aria-hidden />
                        </FollowUpModalButton>
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader
            title="Chỉ số gần nhất"
            description={latestVitals ? `Đo ngày ${formatDate(latestVitals.measuredOn)}` : undefined}
            icon={<Activity className="h-5 w-5" aria-hidden />}
            action={
              <Link href={`/patients/${id}?tab=vitals`} scroll={false} className="text-sm font-medium text-primary hover:underline">
                Biểu đồ
              </Link>
            }
          />
          {latestVitals && vitalItems(latestVitals).length > 0 ? (
            <dl className="grid grid-cols-2">
              {vitalItems(latestVitals).map((i) => (
                <div key={i.key} className="border-b border-border px-4 py-3 odd:border-r">
                  <dt className="text-xs text-muted-foreground">{i.label}</dt>
                  <dd className="text-lg font-semibold text-foreground tabular-nums">
                    {i.value} <span className="text-xs font-normal text-muted-foreground">{i.unit}</span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="px-5 py-4 text-sm text-subtle-foreground">Chưa ghi nhận chỉ số.</p>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Lần khám gần nhất"
            icon={<Stethoscope className="h-5 w-5" aria-hidden />}
            action={
              latestVisit && (
                <Link href={`/patients/${id}?tab=visits&visit=${latestVisit.visit.id}`} scroll={false} className="text-sm font-medium text-primary hover:underline">
                  Chi tiết
                </Link>
              )
            }
          />
          {latestVisit ? (
            <div className="space-y-1 px-5 py-4 text-[15px]">
              <p className="font-medium text-foreground">{formatDate(latestVisit.visit.visitDate)}</p>
              {latestVisit.visit.diagnosis && (
                <p>
                  {latestVisit.visit.icdCode && <span className="font-medium text-primary">{latestVisit.visit.icdCode} · </span>}
                  {latestVisit.visit.diagnosis}
                </p>
              )}
              {latestVisit.visit.reason && <p className="text-sm text-muted-foreground">Lý do: {latestVisit.visit.reason}</p>}
              <Link href={`/print/visits/${latestVisit.visit.id}`} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                <FileText className="h-4 w-4" aria-hidden />
                In đơn thuốc
              </Link>
            </div>
          ) : (
            <div className="px-5 py-4">
              <p className="mb-3 text-sm text-subtle-foreground">Chưa có phiếu khám.</p>
              <LinkButton href={`/patients/${id}/visits/new`} size="sm">
                <Stethoscope className="h-4 w-4" aria-hidden />
                Khám bệnh
              </LinkButton>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Thông tin cá nhân" icon={<ClipboardList className="h-5 w-5" aria-hidden />} />
          <dl className="divide-y divide-border text-[15px]">
            <InfoRow label="Ngày sinh" value={formatDate(patient.dateOfBirth)} />
            <InfoRow label="Điện thoại" value={patient.phone} />
            <InfoRow label="CCCD" value={patient.idNumber} />
            <InfoRow label="BHYT" value={patient.insuranceNumber} />
            <InfoRow label="Địa chỉ" value={patient.address} />
          </dl>
        </Card>
        <Card>
          <CardHeader title="Tiền sử bệnh" />
          <TextBlock>{patient.medicalHistory}</TextBlock>
        </Card>
        {patient.notes && (
          <Card>
            <CardHeader title="Ghi chú" />
            <TextBlock>{patient.notes}</TextBlock>
          </Card>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex gap-4 px-5 py-3">
      <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-foreground">{value || "—"}</dd>
    </div>
  );
}

function TextBlock({ children }: { children: ReactNode }) {
  return (
    <p className="px-5 py-4 text-[15px] whitespace-pre-line text-foreground/90">
      {children || <span className="text-subtle-foreground">Chưa ghi nhận</span>}
    </p>
  );
}
