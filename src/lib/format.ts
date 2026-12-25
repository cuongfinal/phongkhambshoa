import type { FollowUpStatus, Gender, MedicationStatus } from "@/db/schema";

export const CLINIC_NAME = "Phòng Khám Đa Khoa TS.BS Lê Huy Hòa";
export const CLINIC_SHORT_NAME = "PK Lê Huy Hòa";
export const TIME_ZONE = "Asia/Ho_Chi_Minh";

/** Today's date in Vietnam as YYYY-MM-DD (servers on Vercel run in UTC). */
export function todayISO(now: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Add days to a YYYY-MM-DD string without timezone drift. */
export function addDaysISO(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Add calendar months, clamping to the month's last day (31/01 + 1 tháng = 28/02). */
export function addMonthsISO(iso: string, months: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

export function diffDaysISO(from: string, to: string) {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** YYYY-MM-DD → dd/mm/yyyy */
export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

const WEEKDAYS = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

export function weekdayOf(iso: string) {
  return WEEKDAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()];
}

export function formatDateLong(iso: string) {
  return `${weekdayOf(iso)}, ${formatDate(iso)}`;
}

export function ageFrom(dob: string | null | undefined, today: string) {
  if (!dob) return null;
  const [by, bm, bd] = dob.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return age >= 0 ? age : null;
}

/** Human phrase for how far a date is from today: "Hôm nay", "Ngày mai", "3 ngày nữa", "Trễ 2 ngày". */
export function relativeDay(iso: string, today: string) {
  const diff = diffDaysISO(today, iso);
  if (diff === 0) return "Hôm nay";
  if (diff === 1) return "Ngày mai";
  if (diff === -1) return "Hôm qua";
  if (diff > 1) return `${diff} ngày nữa`;
  return `${-diff} ngày trước`;
}

/** Lowercase + strip Vietnamese diacritics for accent-insensitive search. */
export function normalizeSearch(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export const GENDER_LABEL: Record<Gender, string> = { nam: "Nam", nu: "Nữ", khac: "Khác" };

export const FOLLOW_UP_STATUS_LABEL: Record<FollowUpStatus, string> = {
  cho_kham: "Chờ khám",
  da_kham: "Đã khám",
  vang: "Vắng mặt",
  huy: "Đã hủy",
};

export const MEDICATION_STATUS_LABEL: Record<MedicationStatus, string> = {
  dang_dung: "Đang dùng",
  da_ngung: "Đã ngưng",
};

export function medicineDisplayName(m: { name: string; strength: string | null }) {
  return m.strength ? `${m.name} ${m.strength}` : m.name;
}
