import type { FollowUpStatus } from "@/db/schema";
import { FOLLOW_UP_STATUS_LABEL, relativeDay } from "@/lib/format";
import { Badge } from "./ui";

/** Status badge that also flags overdue pending appointments. */
export function FollowUpStatusBadge({
  status,
  date,
  today,
}: {
  status: FollowUpStatus;
  date: string;
  today: string;
}) {
  if (status === "cho_kham") {
    if (date < today) return <Badge tone="danger">Quá hạn</Badge>;
    if (date === today) return <Badge tone="warning">Hôm nay</Badge>;
    return <Badge tone="primary">Chờ khám</Badge>;
  }
  const tone = status === "da_kham" ? "success" : "neutral";
  return <Badge tone={tone}>{FOLLOW_UP_STATUS_LABEL[status]}</Badge>;
}

export function RelativeDay({ date, today, status }: { date: string; today: string; status: FollowUpStatus }) {
  const overdue = status === "cho_kham" && date < today;
  return (
    <span className={overdue ? "font-medium text-danger" : "text-muted-foreground"}>
      {relativeDay(date, today)}
    </span>
  );
}
