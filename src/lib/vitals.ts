/** Display helpers for vital signs — safe for client and server. */

export type VitalsLike = {
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  temperature: number | null;
  weight: number | null;
  height: number | null;
  spo2: number | null;
  glucose: number | null;
};

export function bmi(v: Pick<VitalsLike, "weight" | "height">) {
  if (!v.weight || !v.height) return null;
  const m = v.height / 100;
  return Math.round((v.weight / (m * m)) * 10) / 10;
}

/** WHO Asia-Pacific cut-offs, commonly used in Vietnam. */
export function bmiLabel(value: number) {
  if (value < 18.5) return "Gầy";
  if (value < 23) return "Bình thường";
  if (value < 25) return "Thừa cân";
  return "Béo phì";
}

const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));

export function vitalItems(v: VitalsLike) {
  const items: Array<{ key: string; label: string; value: string; unit: string }> = [];
  if (v.systolic != null && v.diastolic != null)
    items.push({ key: "bp", label: "Huyết áp", value: `${v.systolic}/${v.diastolic}`, unit: "mmHg" });
  if (v.pulse != null) items.push({ key: "pulse", label: "Mạch", value: num(v.pulse), unit: "l/p" });
  if (v.temperature != null) items.push({ key: "temp", label: "Nhiệt độ", value: num(v.temperature), unit: "°C" });
  if (v.spo2 != null) items.push({ key: "spo2", label: "SpO2", value: num(v.spo2), unit: "%" });
  if (v.weight != null) items.push({ key: "weight", label: "Cân nặng", value: num(v.weight), unit: "kg" });
  if (v.height != null) items.push({ key: "height", label: "Chiều cao", value: num(v.height), unit: "cm" });
  const b = bmi(v);
  if (b != null) items.push({ key: "bmi", label: "BMI", value: num(b), unit: bmiLabel(b) });
  if (v.glucose != null) items.push({ key: "glucose", label: "Đường huyết", value: num(v.glucose), unit: "mmol/L" });
  return items;
}

export function formatVitalsInline(v: VitalsLike) {
  return vitalItems(v)
    .filter((i) => i.key !== "height")
    .map((i) => `${i.label} ${i.value}${i.key === "bmi" ? "" : ` ${i.unit}`}`)
    .join(" · ");
}

export function formatNumber(n: number | null | undefined) {
  return n == null ? "" : num(n);
}
