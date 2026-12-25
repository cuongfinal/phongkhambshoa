import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Alert, PageHeader, PageSkeleton } from "@/components/ui";
import { formatDate, todayISO } from "@/lib/format";
import { getFollowUp, getPatient, getPatientVitals, getPrescribableMedications, listMedicineOptions } from "@/lib/queries";
import { VisitForm, type RxOption } from "../visit-form";

export const metadata: Metadata = { title: "Phiếu khám mới" };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ followUp?: string }>;

export default function NewVisitPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<PageSkeleton rows={6} />}>
        <NewVisit params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewVisit({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const followUpId = Number((await searchParams).followUp) || undefined;

  const [patient, meds, medicines, source, vitals] = await Promise.all([
    getPatient(id),
    getPrescribableMedications(id),
    listMedicineOptions(),
    followUpId ? getFollowUp(followUpId) : null,
    getPatientVitals(id),
  ]);
  if (!patient) notFound();
  const fu = source && source.patient.id === id ? source.followUp : null;
  const today = todayISO();
  const lastHeight = vitals.findLast((v) => v.height != null)?.height ?? null;

  const rxOptions: RxOption[] = meds
    .filter((m) => m.status === "dang_dung")
    .map((m) => ({ ...m, checked: true, quantity: null, stopped: false }));

  return (
    <>
      <PageHeader
        title="Phiếu khám mới"
        description={`${patient.fullName} · ${patient.code}`}
        back={
          <Link href={`/patients/${id}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Hồ sơ bệnh nhân
          </Link>
        }
      />
      <div className="mb-6 space-y-3">
        {patient.allergies && (
          <Alert tone="danger" title="Dị ứng" icon={<AlertTriangle className="h-5 w-5" aria-hidden />}>
            {patient.allergies}
          </Alert>
        )}
        {fu && (
          <Alert tone="primary" title={`Khám theo lịch hẹn ngày ${formatDate(fu.scheduledDate)}`}>
            Lưu phiếu sẽ đánh dấu lịch hẹn này là “Đã khám”.{fu.reason && ` Nội dung hẹn: ${fu.reason}.`}
          </Alert>
        )}
      </div>
      <VisitForm
        patientId={id}
        visitId={null}
        sourceFollowUpId={fu?.id}
        initial={{
          visitDate: today,
          reason: fu?.reason ?? null,
          examination: null,
          icdCode: null,
          diagnosis: null,
          treatment: null,
          advice: null,
          notes: null,
          nextFollowUpDate: null,
          nextFollowUpTime: null,
          nextFollowUpReason: null,
          // Height rarely changes: carry the last one over so BMI is computed.
          vitals: lastHeight ? { systolic: null, diastolic: null, pulse: null, temperature: null, weight: null, height: lastHeight, spo2: null, glucose: null } : null,
        }}
        rxOptions={rxOptions}
        medicines={medicines}
        today={today}
        cancelHref={`/patients/${id}`}
      />
    </>
  );
}
