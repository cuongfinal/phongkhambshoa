import type { Metadata } from "next";
import { CalendarCheck, Pencil, Phone } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { FollowUpActions } from "@/components/follow-up-actions";
import { FollowUpStatusBadge, RelativeDay } from "@/components/follow-up-bits";
import { FollowUpModalButton } from "@/components/modal-buttons";
import { SearchBox } from "@/components/search-box";
import { buttonClass, Card, EmptyState, PageHeader, PageSkeleton, SegmentedNav } from "@/components/ui";
import { formatDate, todayISO, weekdayOf } from "@/lib/format";
import { followUpCounts, listFollowUps, listPatientOptions, type FollowUpFilter } from "@/lib/queries";

export const metadata: Metadata = { title: "Lịch tái khám" };

type SearchParams = Promise<{ filter?: string; q?: string }>;

const FILTERS: { key: FollowUpFilter; label: string }[] = [
  { key: "today", label: "Hôm nay" },
  { key: "upcoming", label: "Sắp tới" },
  { key: "overdue", label: "Quá hạn" },
  { key: "done", label: "Đã xử lý" },
  { key: "all", label: "Tất cả" },
];

const EMPTY_TEXT: Record<FollowUpFilter, string> = {
  today: "Hôm nay không có lịch tái khám",
  upcoming: "Không có lịch hẹn sắp tới",
  overdue: "Không có bệnh nhân quá hạn tái khám",
  done: "Chưa có lịch nào được xử lý",
  all: "Chưa có lịch tái khám nào",
};

export default function FollowUpsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FollowUps searchParams={searchParams} />
    </Suspense>
  );
}

async function FollowUps({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const params = await searchParams;
  const filter = (FILTERS.some((f) => f.key === params.filter) ? params.filter : "today") as FollowUpFilter;
  const q = params.q ?? "";
  const today = todayISO();

  const [rows, counts, patients] = await Promise.all([
    listFollowUps(filter, today, q),
    followUpCounts(today),
    listPatientOptions(),
  ]);
  const countFor: Partial<Record<FollowUpFilter, number>> = {
    today: counts.today,
    upcoming: counts.upcoming,
    overdue: counts.overdue,
  };

  // Group rows by date for a scannable agenda.
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = groups.get(r.scheduledDate) ?? [];
    list.push(r);
    groups.set(r.scheduledDate, list);
  }

  return (
    <>
      <PageHeader
        title="Lịch tái khám"
        description="Theo dõi lịch hẹn và bệnh nhân cần gọi nhắc"
        actions={<FollowUpModalButton patients={patients} today={today} className={buttonClass("primary")} />}
      />

      <div className="mb-4 flex flex-col gap-3">
        <SegmentedNav
          label="Lọc lịch"
          items={FILTERS.map((f) => ({
            key: f.key,
            label: f.label,
            href: `/follow-ups?filter=${f.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`,
            active: f.key === filter,
            count: countFor[f.key],
            countTone: f.key === "overdue" ? "danger" : "neutral",
          }))}
        />
        <SearchBox placeholder="Lọc theo tên, SĐT, mã BN" defaultValue={q} hidden={{ filter }} />
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<CalendarCheck className="h-6 w-6" aria-hidden />} title={q ? `Không có kết quả cho “${q}”` : EMPTY_TEXT[filter]} />
        </Card>
      ) : (
        <div className="space-y-4">
          {[...groups.entries()].map(([date, items]) => (
            <Card key={date}>
              <div className="flex items-baseline gap-2 border-b border-border px-5 py-3">
                <h2 className="font-semibold text-foreground">
                  {weekdayOf(date)}, {formatDate(date)}
                </h2>
                <span className="text-sm text-muted-foreground">
                  · <RelativeDay date={date} today={today} status={items.some((i) => i.status === "cho_kham") ? "cho_kham" : "da_kham"} /> · {items.length} lịch
                </span>
              </div>
              <ul className="divide-y divide-border">
                {items.map((f) => (
                  <li key={f.id} className="flex items-start gap-3 px-4 py-3.5 sm:items-center sm:gap-4 sm:px-5">
                    <span className="w-12 shrink-0 pt-0.5 text-sm font-medium text-muted-foreground tabular-nums sm:pt-0">
                      {f.scheduledTime ?? "--:--"}
                    </span>
                    <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link href={`/patients/${f.patientId}`} className="font-medium break-words text-foreground hover:text-primary">
                            {f.patientName}
                          </Link>
                          <FollowUpStatusBadge status={f.status} date={f.scheduledDate} today={today} />
                        </div>
                        <p className="text-sm break-words text-muted-foreground">
                          {f.patientCode}
                          {f.patientPhone && (
                            <>
                              {" · "}
                              <a href={`tel:${f.patientPhone}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                                <Phone className="h-3 w-3" aria-hidden />
                                {f.patientPhone}
                              </a>
                            </>
                          )}
                          {f.reason && ` · ${f.reason}`}
                        </p>
                      </div>
                      <FollowUpActions
                        id={f.id}
                        status={f.status}
                        patientId={f.patientId}
                        className="mt-2 sm:mt-0 sm:shrink-0"
                        leading={
                          <FollowUpModalButton
                            initial={{ ...f }}
                            today={today}
                            className={buttonClass("ghost", "sm", "w-9 px-0")}
                            label="Sửa lịch"
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </FollowUpModalButton>
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
