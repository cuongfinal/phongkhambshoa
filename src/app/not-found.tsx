import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Không tìm thấy trang</h1>
      <p className="mt-2 text-muted-foreground">Hồ sơ hoặc trang bạn tìm không tồn tại hoặc đã bị xóa.</p>
      <Link href="/" className={buttonClass("primary", "md", "mt-6")}>
        Về trang tổng quan
      </Link>
    </main>
  );
}
