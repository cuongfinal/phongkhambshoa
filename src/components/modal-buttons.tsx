"use client";

import { Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { deleteMedication, resumeMedication, stopMedication } from "@/lib/actions";
import { FollowUpForm, type FollowUpValues, type PatientOption } from "./follow-up-form";
import { MedicationForm, type MedicationValues, type MedicineOption } from "./medication-form";
import { buttonClass } from "./ui";
import { ActionButton, ConfirmAction, Modal } from "./ui/client";

export function MedicationModalButton({
  patientId,
  medicines,
  initial,
  today,
  children,
  className,
  label,
}: {
  patientId: number;
  medicines: MedicineOption[];
  initial?: MedicationValues;
  today: string;
  children?: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <Modal
      title={initial ? "Sửa thuốc đang dùng" : "Kê thuốc cho bệnh nhân"}
      trigger={(open) => (
        <button type="button" onClick={open} className={className ?? buttonClass("primary", "sm")} aria-label={label}>
          {children ?? (
            <>
              <Plus className="h-4 w-4" aria-hidden />
              Thêm thuốc
            </>
          )}
        </button>
      )}
    >
      {(close) => (
        <MedicationForm patientId={patientId} medicines={medicines} initial={initial} today={today} onDone={close} />
      )}
    </Modal>
  );
}

export function FollowUpModalButton({
  patientId,
  patients,
  initial,
  today,
  children,
  className,
  label,
}: {
  patientId?: number;
  patients?: PatientOption[];
  initial?: FollowUpValues;
  today: string;
  children?: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <Modal
      title={initial ? "Sửa lịch tái khám" : "Đặt lịch tái khám"}
      trigger={(open) => (
        <button type="button" onClick={open} className={className ?? buttonClass("primary", "sm")} aria-label={label}>
          {children ?? (
            <>
              <Plus className="h-4 w-4" aria-hidden />
              Đặt lịch
            </>
          )}
        </button>
      )}
    >
      {(close) => (
        <FollowUpForm patientId={patientId} patients={patients} initial={initial} today={today} onDone={close} />
      )}
    </Modal>
  );
}

const iconBtn = buttonClass("ghost", "sm", "w-9 px-0");

/** Row actions for a patient's medication: edit, stop/resume, delete. */
export function MedicationRowActions({
  patientId,
  medicines,
  medication,
  active,
  today,
}: {
  patientId: number;
  medicines: MedicineOption[];
  medication: MedicationValues;
  active: boolean;
  today: string;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <MedicationModalButton
        patientId={patientId}
        medicines={medicines}
        initial={medication}
        today={today}
        className={iconBtn}
        label="Sửa"
      >
        <Pencil className="h-4 w-4" aria-hidden />
      </MedicationModalButton>
      {active ? (
        <ConfirmAction
          action={() => stopMedication(medication.id)}
          title="Ngưng thuốc này?"
          description="Thuốc sẽ chuyển sang lịch sử với ngày kết thúc là hôm nay."
          confirmLabel="Ngưng thuốc"
          tone="primary"
          triggerClassName={buttonClass("ghost", "sm")}
          triggerLabel="Ngưng thuốc"
        >
          <Pause className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Ngưng</span>
        </ConfirmAction>
      ) : (
        <ActionButton action={() => resumeMedication(medication.id)} className={iconBtn} label="Dùng lại">
          <Play className="h-4 w-4" aria-hidden />
        </ActionButton>
      )}
      <ConfirmAction
        action={() => deleteMedication(medication.id)}
        title="Xóa thuốc khỏi hồ sơ?"
        description="Chỉ nên xóa khi nhập nhầm. Để kết thúc đợt dùng thuốc, hãy chọn “Ngưng”."
        confirmLabel="Xóa"
        triggerClassName={buttonClass("ghost", "sm", "w-9 px-0 hover:text-danger")}
        triggerLabel="Xóa"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </ConfirmAction>
    </div>
  );
}
