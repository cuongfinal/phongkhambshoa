import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { clinicInfo } from "@/lib/clinic";
import { formatDate, todayISO, weekdayOf } from "@/lib/format";
import { getFollowUp } from "@/lib/queries";
import { PrintToolbar } from "../../print-toolbar";
import { Line, SheetFrame, SheetHeader, Signature } from "../../sheet";

export const metadata: Metadata = { title: "In giấy hẹn tái khám" };

type Params = Promise<{ id: string }>;

export default function PrintFollowUpPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted-foreground">Đang tải giấy hẹn…</p>}>
      <Appointment params={params} />
    </Suspense>
  );
}

async function Appointment({ params }: { params: Params }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const row = await getFollowUp(id);
  if (!row) notFound();

  const { followUp: f, patient } = row;
  const clinic = clinicInfo();

  return (
    <>
      <PrintToolbar backHref={`/patients/${patient.id}`} backLabel="Quay lại hồ sơ" />
      <SheetFrame>
        <SheetHeader clinic={clinic} right={<p>Mã BN: <strong>{patient.code}</strong></p>} />

        <h1 className="my-3 text-center text-lg font-bold tracking-wide">GIẤY HẸN TÁI KHÁM</h1>

        <section className="space-y-0.5">
          <Line label="Họ tên">
            <span className="uppercase">{patient.fullName}</span>
          </Line>
          <div className="flex flex-wrap gap-x-6">
            {patient.dateOfBirth && <Line label="Năm sinh">{patient.dateOfBirth.slice(0, 4)}</Line>}
            {patient.phone && <Line label="Điện thoại">{patient.phone}</Line>}
          </div>
        </section>

        <section className="my-4 rounded border border-black px-4 py-3 text-center">
          <p>Mời ông/bà đến tái khám vào</p>
          <p className="mt-1 text-xl font-bold">
            {f.scheduledTime && `${f.scheduledTime} · `}
            {weekdayOf(f.scheduledDate)}, {formatDate(f.scheduledDate)}
          </p>
        </section>

        {f.reason && <Line label="Nội dung">{f.reason}</Line>}
        {f.notes && <Line label="Ghi chú">{f.notes}</Line>}
        <p className="mt-2 text-[12px]">
          Vui lòng mang theo giấy hẹn và đơn thuốc cũ. Nếu có dấu hiệu bất thường, xin đến khám ngay không cần chờ đến ngày hẹn.
        </p>

        <Signature date={todayISO()} title="Bác sĩ" name={clinic.doctorName} />
      </SheetFrame>
    </>
  );
}
