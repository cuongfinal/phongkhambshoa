# Phòng Khám Đa Khoa TS.BS Lê Huy Hòa — Quản lý phòng khám

Web app quản lý bệnh nhân, lịch tái khám và thuốc đang dùng.

**Stack:** Next.js 16 (App Router, Cache Components) · Tailwind CSS 4 · Drizzle ORM · PostgreSQL · deploy Vercel.

## Chức năng
- **Tổng quan** — số lịch tái khám hôm nay, số ca quá hạn, lịch 7 ngày tới, bệnh nhân mới.
- **Bệnh nhân** — hồ sơ (mã BN tự sinh `BN00001`), tìm kiếm không dấu theo tên/SĐT/CCCD/mã, cảnh báo dị ứng, tiền sử bệnh.
- **Thuốc đang dùng** — kê thuốc từ danh mục cho từng bệnh nhân (liều, số lần, cách dùng, ngày bắt đầu/kết thúc), ngưng / dùng lại, lịch sử thuốc đã ngưng.
- **Phiếu khám / lịch sử khám** — mỗi lượt khám ghi lý do, khám lâm sàng, chẩn đoán + mã ICD-10 (gợi ý ~40 mã thường gặp), chỉ định, lời dặn, đơn thuốc (chốt lại theo lượt khám, có số lượng) và hẹn tái khám. Bấm “Khám” trên lịch hẹn → lưu phiếu tự đánh dấu “Đã khám”. Trang **Lượt khám** xem theo ngày.
- **Chỉ số sinh tồn** — huyết áp, mạch, nhiệt độ, SpO2, đường huyết, cân nặng, chiều cao, BMI; nhập trong phiếu khám hoặc ghi riêng; biểu đồ diễn tiến (có vạch ngưỡng 140/90) + bảng số liệu.
- **In ấn (A5)** — đơn thuốc theo lượt khám, giấy hẹn tái khám.
- **Lịch tái khám** — đặt lịch (chọn nhanh +1 tuần/+1 tháng…), lọc Hôm nay / Sắp tới / Quá hạn / Đã xử lý, đánh dấu Đã khám / Vắng.
- **Danh mục thuốc** — thêm/sửa, ngưng sử dụng, xem số bệnh nhân đang dùng.
- Đăng nhập một tài khoản (cấu hình qua biến môi trường).

## Chạy local
Yêu cầu Node 20+ và Docker.

```bash
docker run -d --name quanlypk-pg -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=quanlypk -p 5433:5432 postgres:17-alpine
cp .env.example .env.local   # sửa DATABASE_URL=postgres://postgres:postgres@localhost:5433/quanlypk
npm install
npm run db:migrate           # tạo bảng
npm run db:seed              # (tuỳ chọn) dữ liệu mẫu
npm run dev                  # http://localhost:3000
```

## Deploy lên Vercel
1. Push repo lên GitHub, vào Vercel → **Add New Project** → import repo.
2. Tab **Storage** → tạo **Neon Postgres** (Marketplace) và connect vào project — Vercel tự thêm `DATABASE_URL`.
   Nếu dùng Postgres khác, tự thêm `DATABASE_URL` (dùng URL *pooled*, có `sslmode=require`).
3. **Settings → Environment Variables**, thêm:
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD` — tài khoản đăng nhập
   - `SESSION_SECRET` — chuỗi ngẫu nhiên ≥ 32 ký tự (`openssl rand -base64 32`)
   - (tuỳ chọn) `CLINIC_ADDRESS`, `CLINIC_PHONE`, `DOCTOR_NAME` — in trên đơn thuốc / giấy hẹn
4. Deploy. `vercel.json` chạy `npm run db:migrate` trước `next build`, nên bảng được tạo/cập nhật tự động mỗi lần deploy.
   Region mặc định `sin1` (Singapore) — nên chọn database Neon cùng region.

> Lưu ý: preview deployment cũng chạy migrate vào cùng `DATABASE_URL`. Nếu muốn tách, đặt `DATABASE_URL` riêng cho môi trường Preview.

## Thay đổi cấu trúc database
Sửa `src/db/schema.ts` → `npm run db:generate` (tạo file SQL trong `drizzle/`) → commit → `npm run db:migrate`.

## Cấu trúc
```
src/
  app/(app)/          trang sau đăng nhập: tổng quan, patients, follow-ups, medicines
  app/(app)/patients/[id]/visits/   tạo / sửa phiếu khám
  app/print/          trang in đơn thuốc, giấy hẹn (A5)
  app/login/          đăng nhập
  components/         sidebar, ui primitives, modal, combobox, form kê thuốc / tái khám
  db/                 schema Drizzle + kết nối
  lib/                actions (server actions), queries, auth/session, validation, format
  proxy.ts            chặn truy cập khi chưa đăng nhập
scripts/              migrate, seed
drizzle/              file migration SQL
```
