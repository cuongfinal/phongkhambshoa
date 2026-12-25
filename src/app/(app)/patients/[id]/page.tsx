import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft, CalendarPlus, Pencil, Phone, Printer, Stethoscope, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FollowUpModalButton } from "@/components/modal-buttons";
import { Alert, buttonClass, cn, Initials, LinkButton, PageSkeleton } from "@/components/ui";
import { ConfirmAction } from "@/components/ui/client";
import { deletePatient } from "@/lib/actions";
import { ageFrom, GENDER_LABEL, todayISO } from "@/lib/format";
import {
  getPatient,
  getPatientFollowUps,
  getPatientMedications,
  getPatientVisits,
  getPatientVitals,
  listMedicineOptions,
} from "@/lib/queries";
import { OverviewTab } from "./overview-tab";
import { VisitsTab } from "./visits-tab";
import { VitalsTab } from "./vitals-tab";

export const metadata: Metadata = { title: "Hồ sơ bệnh nhân" };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ created?: string; tab?: string; visit?: string; saved?: string }>;

const TABS = [
  { key: "overview", label: "Tổng quan" },
  { key: "visits", label: "Lịch sử khám" },
  { key: "vitals", label: "Chỉ số sinh tồn" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function PatientDetailPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <>
      <Link href="/patients" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Danh sách bệnh nhân
      </Link>
      <Suspense fallback={<PageSkeleton rows={5} />}>
        <PatientDetail params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PatientDetail({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const tab: TabKey = TABS.some((t) => t.key === sp.tab) ? (sp.tab as TabKey) : "overview";
  const highlightVisit = Number(sp.visit) || null;

  const [patient, medications, followUps, medicineOptions, visits, vitals] = await Promise.all([
    getPatient(id),
    getPatientMedications(id),
    getPatientFollowUps(id),
    listMedicineOptions(),
    getPatientVisits(id),
    getPatientVitals(id),
  ]);
  if (!patient) notFound();

  const today = todayISO();
  const age = ageFrom(patient.dateOfBirth, today);
  const counts: Partial<Record<TabKey, number>> = { visits: visits.length, vitals: vitals.length };

  return (
    <div className="space-y-6">
      {sp.created && (
        <Alert tone="success" title="Đã tạo hồ sơ bệnh nhân">
          Bạn có thể ghi phiếu khám, kê thuốc hoặc đặt lịch tái khám ngay bên dưới.
        </Alert>
      )}
      {sp.saved && highlightVisit && (
        <Alert tone="success" title="Đã lưu phiếu khám">
          <Link href={`/print/visits/${highlightVisit}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
            <Printer className="h-4 w-4" aria-hidden />
            In đơn thuốc
          </Link>
        </Alert>
      )}

      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Initials name={patient.fullName} className="h-14 w-14 text-lg" />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">{patient.fullName}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted-foreground">
              <span className="font-medium text-foreground">{patient.code}</span>
              <span aria-hidden>·</span>
              <span>{GENDER_LABEL[patient.gender]}</span>
              {age !== null && (
                <>
                  <span aria-hidden>·</span>
                  <span>{age} tuổi</span>
                </>
              )}
              {patient.phone && (
                <>
                  <span aria-hidden>·</span>
                  <a href={`tel:${patient.phone}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                    <Phone className="h-3.5 w-3.5" aria-hidden />
                    {patient.phone}
                  </a>
                </>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/patients/${id}/visits/new`}>
            <Stethoscope className="h-4 w-4" aria-hidden />
            Khám bệnh
          </LinkButton>
          <FollowUpModalButton patientId={id} today={today} className={buttonClass("secondary")}>
            <CalendarPlus className="h-4 w-4" aria-hidden />
            Đặt tái khám
          </FollowUpModalButton>
          <LinkButton href={`/patients/${id}/edit`} variant="secondary">
            <Pencil className="h-4 w-4" aria-hidden />
            Sửa
          </LinkButton>
          <ConfirmAction
            action={deletePatient.bind(null, id)}
            title="Xóa hồ sơ bệnh nhân?"
            description={`Toàn bộ phiếu khám, chỉ số, thuốc và lịch tái khám của ${patient.fullName} cũng sẽ bị xóa. Không thể hoàn tác.`}
            confirmLabel="Xóa hồ sơ"
            triggerClassName={buttonClass("ghost", "md", "w-11 px-0 hover:text-danger")}
            triggerLabel="Xóa hồ sơ"
          >
            <Trash2 className="h-5 w-5" aria-hidden />
          </ConfirmAction>
        </div>
      </header>

      {patient.allergies && (
        <Alert tone="danger" title="Dị ứng" icon={<AlertTriangle className="h-5 w-5" aria-hidden />}>
          <span className="whitespace-pre-line">{patient.allergies}</span>
        </Alert>
      )}

      <nav aria-label="Mục hồ sơ" className="-mb-2 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => {
          const active = t.key === tab;
          const n = counts[t.key];
          return (
            <Link
              key={t.key}
              href={t.key === "overview" ? `/patients/${id}` : `/patients/${id}?tab=${t.key}`}
              aria-current={active ? "page" : undefined}
              scroll={false}
              className={cn(
                "-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-[15px] font-medium transition-colors",
                active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              {n ? <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">{n}</span> : null}
            </Link>
          );
        })}
      </nav>

      {tab === "overview" && (
        <OverviewTab
          patient={patient}
          medications={medications}
          followUps={followUps}
          medicineOptions={medicineOptions}
          latestVisit={visits[0] ?? null}
          latestVitals={vitals[vitals.length - 1] ?? null}
          today={today}
        />
      )}
      {tab === "visits" && <VisitsTab patientId={id} visits={visits} highlight={highlightVisit} />}
      {tab === "vitals" && <VitalsTab patientId={id} vitals={vitals} today={today} />}
    </div>
  );
}
