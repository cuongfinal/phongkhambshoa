import type { Metadata } from "next";
import { Stethoscope } from "lucide-react";
import { Suspense } from "react";
import { CLINIC_NAME } from "@/lib/format";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-on-primary">
            <Stethoscope className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="text-xl font-semibold text-balance text-foreground">{CLINIC_NAME}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">Đăng nhập để quản lý phòng khám</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-6">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
