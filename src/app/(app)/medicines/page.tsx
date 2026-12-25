import type { Metadata } from "next";
import { Archive, ArchiveRestore, Pill, Trash2 } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SearchBox } from "@/components/search-box";
import { Badge, buttonClass, Card, cn, EmptyState, PageHeader, PageSkeleton } from "@/components/ui";
import { ActionButton, ConfirmAction } from "@/components/ui/client";
import { deleteMedicine, setMedicineActive } from "@/lib/actions";
import { listMedicines } from "@/lib/queries";
import { MedicineModalButton } from "./medicine-form";

export const metadata: Metadata = { title: "Danh mục thuốc" };

type SearchParams = Promise<{ q?: string; all?: string }>;

export default function MedicinesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Danh mục thuốc"
        description="Danh sách thuốc dùng để kê cho bệnh nhân"
        actions={<MedicineModalButton />}
      />
      <Suspense fallback={<PageSkeleton />}>
        <MedicineList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function MedicineList({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { q = "", all } = await searchParams;
  const showInactive = all === "1";
  const rows = await listMedicines({ q, showInactive });

  const toggleHref = `/medicines?${new URLSearchParams({ ...(q && { q }), ...(!showInactive && { all: "1" }) })}`;

  return (
    <div className="space-y-4">
      <SearchBox placeholder="Tìm theo tên thuốc hoặc hoạt chất" defaultValue={q} hidden={showInactive ? { all: "1" } : undefined}>
        <Link href={toggleHref} className={buttonClass("ghost", "md", "text-sm")}>
          {showInactive ? "Ẩn thuốc ngưng sử dụng" : "Hiện cả thuốc ngưng sử dụng"}
        </Link>
      </SearchBox>

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Pill className="h-6 w-6" aria-hidden />}
            title={q ? `Không tìm thấy thuốc cho “${q}”` : "Danh mục thuốc đang trống"}
            description={q ? undefined : "Thêm các thuốc phòng khám hay kê để chọn nhanh khi kê cho bệnh nhân."}
          />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((m) => (
              <li key={m.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5", !m.isActive && "bg-muted/50")}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden>
                  <Pill className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("font-medium", m.isActive ? "text-foreground" : "text-muted-foreground")}>
                      {m.name}
                      {m.strength && <span className="font-normal text-muted-foreground"> {m.strength}</span>}
                    </p>
                    {!m.isActive && <Badge>Ngưng sử dụng</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {[m.activeIngredient, m.dosageForm, m.unit && `đơn vị: ${m.unit}`].filter(Boolean).join(" · ") || "—"}
                  </p>
                  {m.usageNotes && <p className="mt-0.5 text-sm text-subtle-foreground">{m.usageNotes}</p>}
                </div>
                <div className="flex items-center gap-3">
                  {m.activeUsers > 0 ? (
                    <Badge tone="primary">{m.activeUsers} BN đang dùng</Badge>
                  ) : (
                    <span className="text-sm text-subtle-foreground">Chưa có BN dùng</span>
                  )}
                  <div className="flex items-center gap-0.5">
                    <MedicineModalButton initial={m} />
                    <ActionButton
                      action={setMedicineActive.bind(null, m.id, !m.isActive)}
                      className={buttonClass("ghost", "sm", "w-9 px-0")}
                      label={m.isActive ? "Ngưng sử dụng" : "Dùng lại"}
                    >
                      {m.isActive ? <Archive className="h-4 w-4" aria-hidden /> : <ArchiveRestore className="h-4 w-4" aria-hidden />}
                    </ActionButton>
                    {m.totalUses === 0 && (
                      <ConfirmAction
                        action={deleteMedicine.bind(null, m.id)}
                        title={`Xóa ${m.name}?`}
                        description="Thuốc sẽ bị xóa khỏi danh mục."
                        confirmLabel="Xóa"
                        triggerClassName={buttonClass("ghost", "sm", "w-9 px-0 hover:text-danger")}
                        triggerLabel={`Xóa ${m.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </ConfirmAction>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
