import { AlertTriangle, CalendarCheck, CalendarClock, ClipboardList, Plus, Users } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { FollowUpActions } from "@/components/follow-up-actions";
import { FollowUpStatusBadge } from "@/components/follow-up-bits";
import {
  Card,
  CardHeader,
  cn,
  EmptyState,
  Initials,
  LinkButton,
  PageHeader,
  Skeleton,
} from "@/components/ui";
import { formatDate, formatDateLong, relativeDay, todayISO } from "@/lib/format";
import { dashboardData } from "@/lib/queries";

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await connection();
  const today = todayISO();
  const { counts, totalPatients, activeMedPatients, upcomingWeek, recentPatients, visitsToday } =
    await dashboardData(today);

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description={formatDateLong(today)}
        actions={
          <>
            <LinkButton href="/follow-ups?filter=today" variant="secondary">
              <CalendarClock className="h-4 w-4" aria-hidden />
              Lịch hôm nay
            </LinkButton>
            <LinkButton href="/patients/new">
              <Plus className="h-4 w-4" aria-hidden />
              Thêm bệnh nhân
            </LinkButton>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          href="/follow-ups?filter=today"
          label="Tái khám hôm nay"
          value={counts.today}
          sub={`${counts.todayPending} chưa khám`}
          icon={<CalendarCheck className="h-5 w-5" aria-hidden />}
        />
        <Stat
          href="/follow-ups?filter=overdue"
          label="Quá hạn chưa đến"
          value={counts.overdue}
          sub="cần gọi nhắc"
          tone={counts.overdue > 0 ? "danger" : "default"}
          icon={<AlertTriangle className="h-5 w-5" aria-hidden />}
        />
        <Stat
          href="/patients"
          label="Tổng bệnh nhân"
          value={totalPatients}
          sub={`${counts.next7} lịch hẹn 7 ngày tới`}
          icon={<Users className="h-5 w-5" aria-hidden />}
        />
        <Stat
          href="/visits"
          label="Lượt khám hôm nay"
          value={visitsToday}
          sub={`${activeMedPatients} BN đang dùng thuốc`}
          icon={<ClipboardList className="h-5 w-5" aria-hidden />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Lịch tái khám 7 ngày tới"
            icon={<CalendarClock className="h-5 w-5" aria-hidden />}
            action={
              <Link href="/follow-ups?filter=upcoming" className="text-sm font-medium text-primary hover:underline">
                Xem tất cả
              </Link>
            }
          />
          {upcomingWeek.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-6 w-6" aria-hidden />}
              title="Không có lịch hẹn trong 7 ngày tới"
              description="Đặt lịch tái khám từ trang chi tiết bệnh nhân."
            />
          ) : (
            <ul className="divide-y divide-border">
              {upcomingWeek.map((f) => (
                <li key={f.id} className="flex items-start gap-3 px-4 py-3.5 sm:items-center sm:px-5">
                  <div className="w-24 shrink-0">
                    <p className="text-sm font-semibold text-foreground">
                      {relativeDay(f.scheduledDate, today)}
                      {f.scheduledTime && <span className="font-normal text-muted-foreground"> {f.scheduledTime}</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDate(f.scheduledDate)}</p>
                  </div>
                  <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
                    <Link href={`/patients/${f.patientId}`} className="group block min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-medium break-words text-foreground group-hover:text-primary">{f.patientName}</span>
                        <FollowUpStatusBadge status={f.status} date={f.scheduledDate} today={today} />
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {f.patientCode}
                        {f.patientPhone && ` · ${f.patientPhone}`}
                        {f.reason && ` · ${f.reason}`}
                      </span>
                    </Link>
                    <FollowUpActions
                      id={f.id}
                      status={f.status}
                      showDelete={false}
                      patientId={f.patientId}
                      className="mt-2 sm:mt-0 sm:shrink-0"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Bệnh nhân mới"
            icon={<Users className="h-5 w-5" aria-hidden />}
            action={
              <Link href="/patients" className="text-sm font-medium text-primary hover:underline">
                Xem tất cả
              </Link>
            }
          />
          {recentPatients.length === 0 ? (
            <EmptyState
              title="Chưa có bệnh nhân"
              action={
                <LinkButton href="/patients/new" size="sm">
                  <Plus className="h-4 w-4" aria-hidden />
                  Thêm bệnh nhân đầu tiên
                </LinkButton>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {recentPatients.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/patients/${p.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted"
                  >
                    <Initials name={p.fullName} className="h-9 w-9 text-xs" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{p.fullName}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {p.code}
                        {p.phone && ` · ${p.phone}`}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Stat({
  href,
  label,
  value,
  sub,
  icon,
  tone = "default",
}: {
  href: string;
  label: string;
  value: number;
  sub: string;
  icon: ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-border bg-surface p-4 transition-colors duration-150 hover:border-primary-border"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn(tone === "danger" ? "text-danger" : "text-primary")}>{icon}</span>
      </div>
      <p className={cn("mt-2 text-3xl font-semibold tabular-nums", tone === "danger" ? "text-danger" : "text-foreground")}>
        {value}
      </p>
      <p className="mt-0.5 text-sm text-subtle-foreground">{sub}</p>
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải">
      <Skeleton className="mb-2 h-8 w-40" />
      <Skeleton className="mb-6 h-5 w-56" />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
