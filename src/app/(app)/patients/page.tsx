import type { Metadata } from "next";
import { AlertTriangle, ChevronLeft, ChevronRight, Plus, Users } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SearchBox } from "@/components/search-box";
import {
  Badge,
  buttonClass,
  Card,
  cn,
  EmptyState,
  Initials,
  LinkButton,
  PageHeader,
  PageSkeleton,
} from "@/components/ui";
import { ageFrom, formatDate, GENDER_LABEL, relativeDay, todayISO } from "@/lib/format";
import { listPatients } from "@/lib/queries";

export const metadata: Metadata = { title: "Bệnh nhân" };

type SearchParams = Promise<{ q?: string; page?: string }>;

export default function PatientsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Bệnh nhân"
        description="Hồ sơ bệnh nhân của phòng khám"
        actions={
          <LinkButton href="/patients/new">
            <Plus className="h-4 w-4" aria-hidden />
            Thêm bệnh nhân
          </LinkButton>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <PatientList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PatientList({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { q = "", page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const today = todayISO();
  const { rows, total, pageCount } = await listPatients({ q, page });

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return s ? `/patients?${s}` : "/patients";
  };

  return (
    <div className="space-y-4">
      <SearchBox placeholder="Tìm theo tên, SĐT, CCCD hoặc mã BN" defaultValue={q} />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden />}
            title={q ? `Không tìm thấy bệnh nhân cho “${q}”` : "Chưa có bệnh nhân nào"}
            description={q ? "Thử tìm bằng số điện thoại hoặc tên không dấu." : "Bắt đầu bằng việc thêm hồ sơ bệnh nhân đầu tiên."}
            action={
              !q && (
                <LinkButton href="/patients/new" size="sm">
                  <Plus className="h-4 w-4" aria-hidden />
                  Thêm bệnh nhân
                </LinkButton>
              )
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[15px]">
                <thead className="border-b border-border text-sm text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Bệnh nhân</th>
                    <th scope="col" className="px-3 py-3 font-medium">Tuổi / Giới</th>
                    <th scope="col" className="px-3 py-3 font-medium">Điện thoại</th>
                    <th scope="col" className="px-3 py-3 font-medium">Thuốc đang dùng</th>
                    <th scope="col" className="px-5 py-3 font-medium">Tái khám tiếp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((p) => {
                    const age = ageFrom(p.dateOfBirth, today);
                    return (
                      <tr key={p.id} className="group relative transition-colors hover:bg-muted/60">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Initials name={p.fullName} />
                            <div className="min-w-0">
                              <Link
                                href={`/patients/${p.id}`}
                                className="font-medium text-foreground after:absolute after:inset-0 group-hover:text-primary"
                              >
                                {p.fullName}
                              </Link>
                              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                {p.code}
                                {p.allergies && (
                                  <Badge tone="danger">
                                    <AlertTriangle className="h-3 w-3" aria-hidden />
                                    Dị ứng
                                  </Badge>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {age !== null ? `${age} tuổi` : "—"} · {GENDER_LABEL[p.gender]}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground tabular-nums">{p.phone ?? "—"}</td>
                        <td className="px-3 py-3">
                          {p.activeMeds > 0 ? (
                            <Badge tone="primary">{p.activeMeds} thuốc</Badge>
                          ) : (
                            <span className="text-subtle-foreground">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {p.nextFollowUp ? (
                            <div>
                              <p className={cn("font-medium", p.nextFollowUp < today ? "text-danger" : "text-foreground")}>
                                {formatDate(p.nextFollowUp)}
                              </p>
                              <p className="text-sm text-muted-foreground">{relativeDay(p.nextFollowUp, today)}</p>
                            </div>
                          ) : (
                            <span className="text-subtle-foreground">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-border md:hidden">
              {rows.map((p) => {
                const age = ageFrom(p.dateOfBirth, today);
                return (
                  <li key={p.id}>
                    <Link href={`/patients/${p.id}`} className="flex items-start gap-3 px-4 py-3.5 hover:bg-muted/60">
                      <Initials name={p.fullName} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground">{p.fullName}</p>
                        <p className="text-sm text-muted-foreground">
                          {p.code} · {age !== null ? `${age} tuổi` : GENDER_LABEL[p.gender]}
                          {p.phone && ` · ${p.phone}`}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {p.allergies && <Badge tone="danger">Dị ứng</Badge>}
                          {p.activeMeds > 0 && <Badge tone="primary">{p.activeMeds} thuốc</Badge>}
                          {p.nextFollowUp && (
                            <Badge tone={p.nextFollowUp < today ? "danger" : "neutral"}>
                              Tái khám {formatDate(p.nextFollowUp)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>

      {total > 0 && (
        <nav className="flex items-center justify-between gap-3 text-sm text-muted-foreground" aria-label="Phân trang">
          <span>
            {total} bệnh nhân · Trang {page}/{pageCount}
          </span>
          <div className="flex gap-2">
            <Link
              href={pageHref(page - 1)}
              aria-disabled={page <= 1}
              className={buttonClass("secondary", "sm", page <= 1 && "pointer-events-none opacity-50")}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              Trước
            </Link>
            <Link
              href={pageHref(page + 1)}
              aria-disabled={page >= pageCount}
              className={buttonClass("secondary", "sm", page >= pageCount && "pointer-events-none opacity-50")}
            >
              Sau
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
