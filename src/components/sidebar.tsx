"use client";

import {
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/lib/actions";
import { CLINIC_NAME } from "@/lib/format";
import { cn } from "./ui";

const NAV = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/patients", label: "Bệnh nhân", icon: Users },
  { href: "/visits", label: "Lượt khám", icon: ClipboardList },
  { href: "/follow-ups", label: "Lịch tái khám", icon: CalendarClock },
  { href: "/medicines", label: "Danh mục thuốc", icon: Pill },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-lg px-2 py-1">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
        <Stethoscope className="h-5 w-5" aria-hidden />
      </span>
      <span className="text-sm leading-snug font-semibold text-foreground">{CLINIC_NAME}</span>
    </Link>
  );
}

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Điều hướng chính" className="flex-1 space-y-1 px-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors duration-150",
              active
                ? "bg-primary-soft text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function LogoutButton() {
  return (
    <form action={logout} className="border-t border-border p-3">
      <button
        type="submit"
        className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <LogOut className="h-5 w-5" aria-hidden />
        Đăng xuất
      </button>
    </form>
  );
}

/** Reads the URL, so it must sit inside <Suspense>; the fallback is the same UI without highlight. */
export function Sidebar() {
  return <SidebarView pathname={usePathname()} />;
}

export function SidebarView({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);

  // Close the mobile drawer on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="px-3 py-5">
          <Brand />
        </div>
        <NavList pathname={pathname} />
        <LogoutButton />
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface px-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-foreground hover:bg-muted"
          aria-label="Mở menu"
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          <Menu className="h-6 w-6" aria-hidden />
        </button>
        <span className="truncate text-sm font-semibold">{CLINIC_NAME}</span>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside
            id="mobile-nav"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-surface shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 px-3 py-4">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-muted"
                aria-label="Đóng menu"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
            <LogoutButton />
          </aside>
        </div>
      )}
    </>
  );
}
