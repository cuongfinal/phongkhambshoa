import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { clinicInfo } from "@/lib/clinic";
import { ageFrom, formatDate, GENDER_LABEL, weekdayOf } from "@/lib/format";
import { getVisit } from "@/lib/queries";
import { formatVitalsInline } from "@/lib/vitals";
import { PrintToolbar } from "../../print-toolbar";
import { Line, SheetFrame, SheetHeader, Signature, TextLine } from "../../sheet";

export const metadata: Metadata = { title: "In đơn thuốc" };

type Params = Promise<{ id: string }>;

export default function PrintVisitPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted-foreground">Đang tải đơn thuốc…</p>}>
      <Prescription params={params} />
    </Suspense>
  );
}

async function Prescription({ params }: { params: Params }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const row = await getVisit(id);
  if (!row) notFound();

  const { visit, patient, vitals } = row;
  const clinic = clinicInfo();
  const age = ageFrom(patient.dateOfBirth, visit.visitDate);
  const vitalsText = vitals ? formatVitalsInline(vitals) : "";

  return (
    <>
      <PrintToolbar backHref={`/patients/${patient.id}?tab=visits&visit=${visit.id}`} backLabel="Quay lại phiếu khám" />
      <SheetFrame>
        <SheetHeader
          clinic={clinic}
          right={
            <>
              <p>
                Mã BN: <strong>{patient.code}</strong>
              </p>
              <p>Số phiếu: {String(visit.id).padStart(6, "0")}</p>
            </>
          }
        />

        <h1 className="my-3 text-center text-lg font-bold tracking-wide">ĐƠN THUỐC</h1>

        <section className="space-y-0.5">
          <div className="flex flex-wrap justify-between gap-x-4">
            <Line label="Họ tên">
              <span className="uppercase">{patient.fullName}</span>
            </Line>
            <p>
              {age !== null ? (
                <>
                  Tuổi: <strong>{age}</strong>
                </>
              ) : null}
              {age !== null && " · "}
              Giới: <strong>{GENDER_LABEL[patient.gender]}</strong>
            </p>
          </div>
          {patient.address && <Line label="Địa chỉ">{patient.address}</Line>}
          <div className="flex flex-wrap gap-x-6">
            {patient.phone && <Line label="Điện thoại">{patient.phone}</Line>}
            {patient.insuranceNumber && <Line label="Số thẻ BHYT">{patient.insuranceNumber}</Line>}
          </div>
        </section>

        <section className="mt-2 space-y-0.5 border-t border-dashed border-black/40 pt-2">
          {visit.reason && <TextLine label="Lý do khám">{visit.reason}</TextLine>}
          {visit.examination && <TextLine label="Khám lâm sàng">{visit.examination}</TextLine>}
          {vitalsText && <TextLine label="Chỉ số">{vitalsText}</TextLine>}
          {visit.diagnosis || visit.icdCode ? (
            <Line label="Chẩn đoán">
              {visit.diagnosis}
              {visit.icdCode && (visit.diagnosis ? ` (${visit.icdCode})` : visit.icdCode)}
            </Line>
          ) : (
            // Left blank for the doctor to write in by hand.
            <p className="flex items-end gap-1">
              <span className="shrink-0">Chẩn đoán:</span>
              <span className="mb-1 flex-1 border-b border-dotted border-black" aria-hidden />
            </p>
          )}
          {visit.treatment && <TextLine label="Chỉ định / điều trị">{visit.treatment}</TextLine>}
        </section>

        <section className="mt-3 border-t border-dashed border-black/40 pt-2">
          <p className="mb-1.5 font-semibold">Thuốc điều trị:</p>
          {visit.prescription.length === 0 ? (
            <p className="italic">(Không kê thuốc)</p>
          ) : (
            <ol className="space-y-2">
              {visit.prescription.map((rx, i) => (
                <li key={rx.patientMedicationId} className="break-inside-avoid">
                  <div className="flex items-baseline justify-between gap-3">
                    <p>
                      <span className="font-semibold">
                        {i + 1}. {rx.name}
                        {rx.strength && ` ${rx.strength}`}
                      </span>
                      {rx.activeIngredient && rx.activeIngredient !== rx.name && (
                        <span className="text-[12px]"> ({rx.activeIngredient})</span>
                      )}
                      {rx.dosageForm && <span className="text-[12px]"> · {rx.dosageForm}</span>}
                    </p>
                    {rx.quantity && <p className="shrink-0 font-semibold">SL: {rx.quantity}</p>}
                  </div>
                  <p className="pl-4 italic">
                    {rx.dosage} × {rx.frequency}
                    {rx.instructions && `, ${rx.instructions}`}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {visit.advice && (
          <section className="mt-3">
            <p className="font-semibold">Lời dặn:</p>
            <p className="whitespace-pre-line">{visit.advice}</p>
          </section>
        )}

        {row.nextFollowUpDate && (
          <p className="mt-2">
            Tái khám:{" "}
            <strong>
              {row.nextFollowUpTime && `${row.nextFollowUpTime}, `}
              {weekdayOf(row.nextFollowUpDate)}, {formatDate(row.nextFollowUpDate)}
            </strong>
          </p>
        )}

        <Signature date={visit.visitDate} title="Bác sĩ khám bệnh" name={clinic.doctorName} />

        <p className="mt-auto pt-4 text-[11px] italic">Khám lại xin mang theo đơn này.</p>
      </SheetFrame>
    </>
  );
}
