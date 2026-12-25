import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { formatDate, todayISO } from "@/lib/format";
import { getPrescribableMedications, getVisit, listMedicineOptions } from "@/lib/queries";
import { VisitForm, type RxOption } from "../../visit-form";

export const metadata: Metadata = { title: "Sửa phiếu khám" };

type Params = Promise<{ id: string; visitId: string }>;

export default function EditVisitPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<PageSkeleton rows={6} />}>
        <EditVisit params={params} />
      </Suspense>
    </div>
  );
}

async function EditVisit({ params }: { params: Params }) {
  await connection();
  const { id: rawId, visitId: rawVisitId } = await params;
  const id = Number(rawId);
  const visitId = Number(rawVisitId);
  if (!Number.isInteger(id) || !Number.isInteger(visitId)) notFound();

  const [row, meds, medicines] = await Promise.all([getVisit(visitId), getPrescribableMedications(id), listMedicineOptions()]);
  if (!row || row.patient.id !== id) notFound();
  const { visit, vitals, patient } = row;

  // Lines already on the prescription first (frozen text), then active meds not yet on it.
  const onRx = new Set(visit.prescription.map((i) => i.patientMedicationId));
  const statusById = new Map(meds.map((m) => [m.id, m.status]));
  const rxOptions: RxOption[] = [
    ...visit.prescription.map((i) => ({
      id: i.patientMedicationId,
      name: i.name,
      strength: i.strength,
      dosage: i.dosage,
      frequency: i.frequency,
      instructions: i.instructions,
      unit: i.unit,
      checked: true,
      quantity: i.quantity,
      stopped: statusById.get(i.patientMedicationId) === "da_ngung",
    })),
    ...meds
      .filter((m) => m.status === "dang_dung" && !onRx.has(m.id))
      .map((m) => ({ ...m, checked: false, quantity: null, stopped: false })),
  ];

  return (
    <>
      <PageHeader
        title="Sửa phiếu khám"
        description={`${patient.fullName} · ${patient.code} · khám ngày ${formatDate(visit.visitDate)}`}
        back={
          <Link href={`/patients/${id}?tab=visits&visit=${visitId}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Lịch sử khám
          </Link>
        }
      />
      <VisitForm
        patientId={id}
        visitId={visitId}
        initial={{
          ...visit,
          nextFollowUpDate: row.nextFollowUpDate,
          nextFollowUpTime: row.nextFollowUpTime,
          nextFollowUpReason: row.nextFollowUpReason,
          vitals,
        }}
        rxOptions={rxOptions}
        medicines={medicines}
        today={todayISO()}
        cancelHref={`/patients/${id}?tab=visits&visit=${visitId}`}
      />
    </>
  );
}
