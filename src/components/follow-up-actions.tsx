"use client";

import { Check, Printer, RotateCcw, Stethoscope, Trash2, UserX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { FollowUpStatus } from "@/db/schema";
import { deleteFollowUp, setFollowUpStatus } from "@/lib/actions";
import { buttonClass, cn } from "./ui";
import { ActionButton, ConfirmAction } from "./ui/client";

/** Quick status buttons for one follow-up row. */
export function FollowUpActions({
  id,
  status,
  showDelete = true,
  patientId,
  leading,
  className,
}: {
  id: number;
  status: FollowUpStatus;
  showDelete?: boolean;
  /** Extra icon controls rendered first in the icon group (e.g. the edit button). */
  leading?: ReactNode;
  className?: string;
  /** When given, shows "Khám" which opens a visit tied to this appointment. */
  patientId?: number;
}) {
  // Two groups that wrap as units: the text buttons, then the icon buttons.
  return (
    <div className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-2 sm:justify-end", className)}>
      {status === "cho_kham" && (
        <div className="flex items-center gap-1.5">
          {patientId && (
            <Link href={`/patients/${patientId}/visits/new?followUp=${id}`} className={buttonClass("primary", "sm")}>
              <Stethoscope className="h-4 w-4" aria-hidden />
              Khám
            </Link>
          )}
          <ActionButton
            action={() => setFollowUpStatus(id, "da_kham")}
            className={buttonClass("secondary", "sm", "text-success")}
          >
            <Check className="h-4 w-4" aria-hidden />
            Đã khám
          </ActionButton>
        </div>
      )}
      <div className="flex items-center gap-0.5">
        {leading}
        {status === "cho_kham" ? (
          <>
            <ActionButton
              action={() => setFollowUpStatus(id, "vang")}
              className={buttonClass("ghost", "sm")}
              label="Đánh dấu vắng mặt"
            >
              <UserX className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Vắng</span>
            </ActionButton>
            <Link
              href={`/print/follow-ups/${id}`}
              className={buttonClass("ghost", "sm", "w-9 px-0")}
              aria-label="In giấy hẹn"
              title="In giấy hẹn"
            >
              <Printer className="h-4 w-4" aria-hidden />
            </Link>
          </>
        ) : (
          <ActionButton
            action={() => setFollowUpStatus(id, "cho_kham")}
            className={buttonClass("ghost", "sm")}
            label="Chuyển lại chờ khám"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Hoàn tác</span>
          </ActionButton>
        )}
        {showDelete && (
          <ConfirmAction
            action={() => deleteFollowUp(id)}
            title="Xóa lịch tái khám?"
            description="Lịch hẹn này sẽ bị xóa vĩnh viễn."
            confirmLabel="Xóa"
            triggerLabel="Xóa lịch tái khám"
            triggerClassName={buttonClass("ghost", "sm", "w-9 px-0 text-subtle-foreground hover:text-danger")}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </ConfirmAction>
        )}
      </div>
    </div>
  );
}
