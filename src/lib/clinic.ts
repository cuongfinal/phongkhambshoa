import "server-only";
import { CLINIC_NAME } from "./format";

/**
 * Thông tin in trên đơn thuốc / giấy hẹn. Đặt qua biến môi trường
 * (Vercel → Settings → Environment Variables) để đổi mà không cần sửa code.
 */
export function clinicInfo() {
  return {
    name: CLINIC_NAME,
    address: process.env.CLINIC_ADDRESS?.trim() || null,
    phone: process.env.CLINIC_PHONE?.trim() || null,
    doctorName: process.env.DOCTOR_NAME?.trim() || "TS.BS Lê Huy Hòa",
  };
}

export type ClinicInfo = ReturnType<typeof clinicInfo>;
