import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { createPatient } from "@/lib/actions";
import { todayISO } from "@/lib/format";
import { PatientForm } from "../patient-form";

export const metadata: Metadata = { title: "Thêm bệnh nhân" };

export default function NewPatientPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Thêm bệnh nhân"
        back={
          <Link href="/patients" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Danh sách bệnh nhân
          </Link>
        }
      />
      <Suspense fallback={<PageSkeleton rows={4} />}>
        <NewPatientForm />
      </Suspense>
    </div>
  );
}

async function NewPatientForm() {
  await connection();
  return <PatientForm action={createPatient} cancelHref="/patients" today={todayISO()} />;
}
