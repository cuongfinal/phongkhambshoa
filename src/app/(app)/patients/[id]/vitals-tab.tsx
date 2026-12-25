import { Activity } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { VitalsChart } from "@/components/vitals-chart";
import { DeleteVitalsButton, VitalsModalButton } from "@/components/vitals-form";
import type { VitalSigns } from "@/db/schema";
import { formatDate } from "@/lib/format";
import { bmi, formatNumber } from "@/lib/vitals";

export function VitalsTab({ patientId, vitals, today }: { patientId: number; vitals: VitalSigns[]; today: string }) {
  const add = <VitalsModalButton patientId={patientId} today={today} />;

  if (vitals.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Activity className="h-6 w-6" aria-hidden />}
          title="Chưa có chỉ số nào"
          description="Chỉ số nhập trong phiếu khám sẽ tự lưu ở đây. Có thể ghi riêng khi bệnh nhân chỉ đến đo."
          action={add}
        />
      </Card>
    );
  }

  const rows = [...vitals].reverse(); // newest first in the table

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Diễn tiến chỉ số" description={`${vitals.length} lần đo`} icon={<Activity className="h-5 w-5" aria-hidden />} action={add} />
        <VitalsChart data={vitals} />
      </Card>

      {/* Table view of the chart's data */}
      <Card>
        <CardHeader title="Bảng số liệu" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px] tabular-nums">
            <thead className="border-b border-border text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Ngày đo</th>
                <th scope="col" className="px-3 py-3 font-medium">Huyết áp<br /><span className="font-normal">mmHg</span></th>
                <th scope="col" className="px-3 py-3 font-medium">Mạch<br /><span className="font-normal">l/p</span></th>
                <th scope="col" className="px-3 py-3 font-medium">Nhiệt độ<br /><span className="font-normal">°C</span></th>
                <th scope="col" className="px-3 py-3 font-medium">SpO2<br /><span className="font-normal">%</span></th>
                <th scope="col" className="px-3 py-3 font-medium">Đường huyết<br /><span className="font-normal">mmol/L</span></th>
                <th scope="col" className="px-3 py-3 font-medium">Cân nặng<br /><span className="font-normal">kg</span></th>
                <th scope="col" className="px-3 py-3 font-medium">BMI</th>
                <th scope="col" className="px-5 py-3"><span className="sr-only">Thao tác</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((v) => (
                <tr key={v.id} className="align-top">
                  <td className="px-5 py-3">
                    <p className="font-medium text-foreground">{formatDate(v.measuredOn)}</p>
                    {v.visitId ? (
                      <Link href={`/patients/${patientId}?tab=visits&visit=${v.visitId}`} className="text-xs text-primary hover:underline">
                        Từ phiếu khám
                      </Link>
                    ) : (
                      v.notes && <p className="max-w-48 text-xs text-muted-foreground">{v.notes}</p>
                    )}
                  </td>
                  <Cell>{v.systolic != null && v.diastolic != null ? `${v.systolic}/${v.diastolic}` : null}</Cell>
                  <Cell>{formatNumber(v.pulse)}</Cell>
                  <Cell>{formatNumber(v.temperature)}</Cell>
                  <Cell>{formatNumber(v.spo2)}</Cell>
                  <Cell>{formatNumber(v.glucose)}</Cell>
                  <Cell>{formatNumber(v.weight)}</Cell>
                  <Cell>{formatNumber(bmi(v))}</Cell>
                  <td className="px-5 py-2">
                    <div className="flex justify-end gap-0.5">
                      <VitalsModalButton patientId={patientId} initial={v} today={today} />
                      {!v.visitId && <DeleteVitalsButton id={v.id} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Cell({ children }: { children: string | null }) {
  return <td className="px-3 py-3 text-foreground">{children || <span className="text-subtle-foreground">—</span>}</td>;
}
