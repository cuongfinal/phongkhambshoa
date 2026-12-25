import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { updatePatient } from "@/lib/actions";
import { todayISO } from "@/lib/format";
import { getPatient } from "@/lib/queries";
import { PatientForm } from "../../patient-form";

export const metadata: Metadata = { title: "Sửa hồ sơ bệnh nhân" };

type Params = Promise<{ id: string }>;

export default function EditPatientPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<PageSkeleton rows={4} />}>
        <EditPatient params={params} />
      </Suspense>
    </div>
  );
}

async function EditPatient({ params }: { params: Params }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const patient = await getPatient(id);
  if (!patient) notFound();

  return (
    <>
      <PageHeader
        title="Sửa hồ sơ"
        description={`${patient.fullName} · ${patient.code}`}
        back={
          <Link href={`/patients/${id}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Quay lại hồ sơ
          </Link>
        }
      />
      <PatientForm
        action={updatePatient.bind(null, id)}
        patient={patient}
        cancelHref={`/patients/${id}`}
        today={todayISO()}
      />
    </>
  );
}
