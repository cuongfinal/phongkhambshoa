import type { ReactNode } from "react";
import type { ClinicInfo } from "@/lib/clinic";

/** Shared header / signature blocks for printed documents. */

export function SheetFrame({ children }: { children: ReactNode }) {
  return (
    <main className="flex justify-center bg-muted px-2 py-6 print:block print:bg-white print:p-0">
      <article className="print-sheet flex flex-col shadow-lg">{children}</article>
    </main>
  );
}

export function SheetHeader({ clinic, right }: { clinic: ClinicInfo; right?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-black pb-2">
      <div>
        <p className="text-[13px] font-bold uppercase leading-snug">{clinic.name}</p>
        {clinic.address && <p className="text-[11px]">Đ/c: {clinic.address}</p>}
        {clinic.phone && <p className="text-[11px]">ĐT: {clinic.phone}</p>}
      </div>
      {right && <div className="shrink-0 text-right text-[11px]">{right}</div>}
    </header>
  );
}

export function dateLine(iso: string) {
  const [y, m, d] = iso.split("-");
  return `Ngày ${d} tháng ${m} năm ${y}`;
}

export function Signature({ date, title, name }: { date: string; title: string; name: string }) {
  return (
    <div className="ml-auto mt-4 w-56 text-center">
      <p className="italic">{dateLine(date)}</p>
      <p className="font-bold">{title}</p>
      <p className="text-[11px] italic">(Ký, ghi rõ họ tên)</p>
      <div className="h-16" />
      <p className="font-bold">{name}</p>
    </div>
  );
}

export function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p>
      <span>{label}: </span>
      <span className="font-semibold">{children}</span>
    </p>
  );
}

/** Label + free text (may span several lines), regular weight. */
export function TextLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="whitespace-pre-line">
      <span>{label}: </span>
      {children}
    </p>
  );
}
