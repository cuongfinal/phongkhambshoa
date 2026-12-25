import { formatNumber, type VitalsLike } from "@/lib/vitals";
import { errorProps, Field, Input } from "./ui";

type Values = Partial<Record<keyof VitalsLike, number | null>>;

const FIELDS: Array<{
  name: keyof VitalsLike;
  label: string;
  unit: string;
  step?: string;
  decimal?: boolean;
}> = [
  { name: "systolic", label: "HA tâm thu", unit: "mmHg" },
  { name: "diastolic", label: "HA tâm trương", unit: "mmHg" },
  { name: "pulse", label: "Mạch", unit: "lần/phút" },
  { name: "temperature", label: "Nhiệt độ", unit: "°C", decimal: true },
  { name: "spo2", label: "SpO2", unit: "%" },
  { name: "glucose", label: "Đường huyết", unit: "mmol/L", decimal: true },
  { name: "weight", label: "Cân nặng", unit: "kg", decimal: true },
  { name: "height", label: "Chiều cao", unit: "cm", decimal: true },
];

/** Grid of vital-sign inputs; shared by the visit form and the standalone vitals form. */
export function VitalsFields({
  values,
  echo,
  errors,
  idPrefix = "",
}: {
  values?: Values | null;
  echo?: Record<string, string>;
  errors?: Record<string, string>;
  idPrefix?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
      {FIELDS.map((f) => {
        const id = `${idPrefix}${f.name}`;
        return (
          <Field key={f.name} label={`${f.label} (${f.unit})`} htmlFor={id} error={errors?.[f.name]}>
            <Input
              id={id}
              name={f.name}
              inputMode={f.decimal ? "decimal" : "numeric"}
              autoComplete="off"
              defaultValue={echo?.[f.name] ?? formatNumber(values?.[f.name] ?? null)}
              {...errorProps(f.name, errors)}
            />
          </Field>
        );
      })}
    </div>
  );
}
