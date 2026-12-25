"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClass, Card, errorProps, Field, Input, Select, Textarea } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";
import type { Patient } from "@/db/schema";
import type { FormState } from "@/lib/validation";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function PatientForm({
  action,
  patient,
  cancelHref,
  today,
}: {
  action: Action;
  patient?: Patient;
  cancelHref: string;
  today: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const e = state.errors;
  // After a failed submit, show what the user typed; otherwise the stored value.
  const v = (name: keyof Patient) => state.values?.[name] ?? ((patient?.[name] as string | null) ?? "");

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <FormMessage state={state} />

      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold">Thông tin cá nhân</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ và tên" htmlFor="fullName" error={e?.fullName} required className="sm:col-span-2">
            <Input id="fullName" name="fullName" defaultValue={v("fullName")} autoComplete="off" required {...errorProps("fullName", e)} />
          </Field>
          <Field label="Giới tính" htmlFor="gender">
            <Select id="gender" name="gender" defaultValue={v("gender") || "nam"}>
              <option value="nam">Nam</option>
              <option value="nu">Nữ</option>
              <option value="khac">Khác</option>
            </Select>
          </Field>
          <Field label="Ngày sinh" htmlFor="dateOfBirth" error={e?.dateOfBirth}>
            <Input id="dateOfBirth" name="dateOfBirth" type="date" max={today} defaultValue={v("dateOfBirth")} {...errorProps("dateOfBirth", e)} />
          </Field>
          <Field label="Số điện thoại" htmlFor="phone" error={e?.phone}>
            <Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={v("phone")} {...errorProps("phone", e)} />
          </Field>
          <Field label="Số CCCD" htmlFor="idNumber">
            <Input id="idNumber" name="idNumber" inputMode="numeric" defaultValue={v("idNumber")} />
          </Field>
          <Field label="Số thẻ BHYT" htmlFor="insuranceNumber">
            <Input id="insuranceNumber" name="insuranceNumber" defaultValue={v("insuranceNumber")} />
          </Field>
          <Field label="Địa chỉ" htmlFor="address">
            <Input id="address" name="address" defaultValue={v("address")} />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold">Thông tin y khoa</h2>
        <div className="grid gap-4">
          <Field label="Dị ứng" htmlFor="allergies" hint="Thuốc, thức ăn… Sẽ hiển thị cảnh báo đỏ trên hồ sơ.">
            <Textarea id="allergies" name="allergies" rows={2} defaultValue={v("allergies")} />
          </Field>
          <Field label="Tiền sử bệnh" htmlFor="medicalHistory" hint="Bệnh nền, phẫu thuật, tiền sử gia đình…">
            <Textarea id="medicalHistory" name="medicalHistory" rows={3} defaultValue={v("medicalHistory")} />
          </Field>
          <Field label="Ghi chú" htmlFor="notes">
            <Textarea id="notes" name="notes" rows={2} defaultValue={v("notes")} />
          </Field>
        </div>
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className={buttonClass("secondary")}>
          Hủy
        </Link>
        <SubmitButton>{patient ? "Lưu thay đổi" : "Tạo hồ sơ"}</SubmitButton>
      </div>
    </form>
  );
}
