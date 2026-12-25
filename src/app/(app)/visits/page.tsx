import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, ClipboardList, Printer } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge, buttonClass, Card, EmptyState, PageHeader, PageSkeleton } from "@/components/ui";
import { addDaysISO, formatDate, formatDateLong, relativeDay, TIME_ZONE, todayISO } from "@/lib/format";
import { listVisitsByDate } from "@/lib/queries";

export const metadata: Metadata = { title: "Lượt khám" };

type SearchParams = Promise<{ date?: string; q?: string }>;

export default function VisitsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Visits searchParams={searchParams} />
    </Suspense>
  );
}

const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });

async function Visits({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const sp = await searchParams;
  const today = todayISO();
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  const q = sp.q ?? "";
  const rows = await listVisitsByDate(date, q);

  const href = (d: string) => `/visits?${new URLSearchParams({ date: d, ...(q && { q }) })}`;

  return (
    <>
      <PageHeader
        title="Lượt khám"
        description={`${formatDateLong(date)} · ${relativeDay(date, today)}`}
        actions={
          <Link href="/patients" className={buttonClass("primary")}>
            Chọn bệnh nhân để khám
          </Link>
        }
      />

      {/* Row 1: ‹ date › — Row 2: search + Xem. Stacks on phones, one line on desktop. */}
      <form className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex items-center gap-2">
          <Link href={href(addDaysISO(date, -1))} className={buttonClass("secondary", "md", "w-11 shrink-0 px-0")} aria-label="Ngày trước">
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Link>
          <label htmlFor="date" className="sr-only">
            Chọn ngày
          </label>
          <input id="date" name="date" type="date" defaultValue={date} max={today} className="h-11 rounded-lg border border-border-strong bg-surface px-3 text-base focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none sm:text-[15px] min-w-0 flex-1 sm:w-44 sm:flex-none" />
          {date < today ? (
            <Link href={href(addDaysISO(date, 1))} className={buttonClass("secondary", "md", "w-11 shrink-0 px-0")} aria-label="Ngày sau">
              <ChevronRight className="h-5 w-5" aria-hidden />
            </Link>
          ) : (
            <span className="w-11 shrink-0" aria-hidden />
          )}
        </div>
        <div className="flex items-center gap-2 sm:flex-1">
          <label htmlFor="q" className="sr-only">
            Lọc theo bệnh nhân
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Lọc theo tên, SĐT, mã BN"
            className="h-11 rounded-lg border border-border-strong bg-surface px-3 text-base focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none sm:text-[15px] min-w-0 flex-1 placeholder:text-subtle-foreground sm:max-w-xs"
          />
          <button type="submit" className={buttonClass("secondary", "md", "shrink-0")}>
            Xem
          </button>
          {date !== today && (
            <Link href={href(today)} className={buttonClass("ghost", "md", "shrink-0")}>
              Hôm nay
            </Link>
          )}
        </div>
      </form>

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" aria-hidden />}
            title={q ? `Không có lượt khám khớp “${q}”` : "Không có lượt khám trong ngày"}
            description="Ghi phiếu khám từ hồ sơ bệnh nhân (nút “Khám bệnh”) hoặc từ lịch tái khám."
          />
        ) : (
          <>
            <p className="border-b border-border px-5 py-3 text-sm text-muted-foreground">{rows.length} lượt khám</p>
            <ul className="divide-y divide-border">
              {rows.map((v) => (
                <li key={v.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                  <span className="w-12 shrink-0 pt-0.5 text-sm text-muted-foreground tabular-nums">{timeFmt.format(v.createdAt)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/patients/${v.patientId}?tab=visits&visit=${v.id}`} className="font-medium break-words text-foreground hover:text-primary">
                          {v.patientName}
                        </Link>
                        <span className="ml-2 text-sm whitespace-nowrap text-muted-foreground">{v.patientCode}</span>
                      </div>
                      <Link
                        href={`/print/visits/${v.id}`}
                        className={buttonClass("ghost", "sm", "-mt-1 -mr-2 shrink-0")}
                        aria-label={`In đơn thuốc của ${v.patientName}`}
                      >
                        <Printer className="h-4 w-4" aria-hidden />
                        <span className="hidden sm:inline">In đơn</span>
                      </Link>
                    </div>
                    <p className="text-sm break-words text-muted-foreground">
                      {v.icdCode && <span className="font-medium text-primary">{v.icdCode} · </span>}
                      {v.diagnosis || v.reason || "Chưa ghi chẩn đoán"}
                    </p>
                    {(v.prescriptionCount > 0 || v.nextFollowUpDate) && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {v.prescriptionCount > 0 && <Badge tone="primary">{v.prescriptionCount} thuốc</Badge>}
                        {v.nextFollowUpDate && <Badge>Hẹn {formatDate(v.nextFollowUpDate)}</Badge>}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}
