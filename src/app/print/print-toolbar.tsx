"use client";

import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui";

export function PrintToolbar({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 print:hidden">
      <Link href={backHref} className={buttonClass("ghost", "sm")}>
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {backLabel}
      </Link>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-muted-foreground sm:inline">Khổ giấy A5 · tắt “Đầu trang và chân trang” khi in</span>
        <button type="button" onClick={() => window.print()} className={buttonClass("primary", "sm")}>
          <Printer className="h-4 w-4" aria-hidden />
          In
        </button>
      </div>
    </div>
  );
}
