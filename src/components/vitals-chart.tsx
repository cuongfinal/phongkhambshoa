"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import { bmi, formatNumber } from "@/lib/vitals";
import { cn } from "./ui";

/*
 * Line chart for vital signs over time, following the dataviz skill:
 * validated categorical slots (blue/orange), 2px lines, >=8px markers with a
 * surface ring, hairline solid grid, dashed reference lines, crosshair tooltip,
 * direct end labels + legend for 2 series. The history table below is the table view.
 */

export type VitalPoint = {
  id: number;
  measuredOn: string;
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  temperature: number | null;
  weight: number | null;
  height: number | null;
  spo2: number | null;
  glucose: number | null;
};

type SeriesKey = "systolic" | "diastolic" | "pulse" | "temperature" | "weight" | "spo2" | "glucose" | "bmi";

type Metric = {
  key: string;
  label: string;
  unit: string;
  series: Array<{ key: SeriesKey; label: string; color: string }>;
  refs?: Array<{ value: number; label: string }>;
};

const S1 = "var(--series-1)";
const S2 = "var(--series-2)";

const METRICS: Metric[] = [
  {
    key: "bp",
    label: "Huyết áp",
    unit: "mmHg",
    series: [
      { key: "systolic", label: "Tâm thu", color: S1 },
      { key: "diastolic", label: "Tâm trương", color: S2 },
    ],
    refs: [
      { value: 140, label: "Ngưỡng tâm thu 140" },
      { value: 90, label: "Ngưỡng tâm trương 90" },
    ],
  },
  { key: "pulse", label: "Mạch", unit: "lần/phút", series: [{ key: "pulse", label: "Mạch", color: S1 }] },
  { key: "weight", label: "Cân nặng", unit: "kg", series: [{ key: "weight", label: "Cân nặng", color: S1 }] },
  { key: "bmi", label: "BMI", unit: "kg/m²", series: [{ key: "bmi", label: "BMI", color: S1 }], refs: [{ value: 23, label: "Thừa cân 23" }] },
  { key: "glucose", label: "Đường huyết", unit: "mmol/L", series: [{ key: "glucose", label: "Đường huyết", color: S1 }] },
  { key: "spo2", label: "SpO2", unit: "%", series: [{ key: "spo2", label: "SpO2", color: S1 }] },
  { key: "temperature", label: "Nhiệt độ", unit: "°C", series: [{ key: "temperature", label: "Nhiệt độ", color: S1 }] },
];

const HEIGHT = 260;
const PAD = { top: 16, right: 92, bottom: 30, left: 44 };

function valueOf(p: VitalPoint, key: SeriesKey) {
  return key === "bmi" ? bmi(p) : p[key];
}

function niceTicks(min: number, max: number, count = 4) {
  const span = max - min || Math.abs(max) || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

const dayMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function VitalsChart({ data }: { data: VitalPoint[] }) {
  const available = useMemo(
    () => METRICS.filter((m) => data.some((p) => m.series.every((s) => valueOf(p, s.key) != null))),
    [data],
  );
  const [metricKey, setMetricKey] = useState(available[0]?.key);
  const metric = available.find((m) => m.key === metricKey) ?? available[0];

  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!metric) {
    return <p className="px-5 py-10 text-center text-sm text-muted-foreground">Chưa có dữ liệu để vẽ biểu đồ.</p>;
  }

  const points = data.filter((p) => metric.series.every((s) => valueOf(p, s.key) != null));
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const t0 = dayMs(points[0].measuredOn);
  const t1 = dayMs(points[points.length - 1].measuredOn);
  const x = (iso: string) => (t1 === t0 ? plotW / 2 : ((dayMs(iso) - t0) / (t1 - t0)) * plotW);

  const values = points.flatMap((p) => metric.series.map((s) => valueOf(p, s.key) as number));
  const refValues = (metric.refs ?? []).map((r) => r.value);
  let lo = Math.min(...values, ...refValues);
  let hi = Math.max(...values, ...refValues);
  const pad = (hi - lo) * 0.1 || Math.max(1, hi * 0.05);
  lo -= pad;
  hi += pad;
  const ticks = niceTicks(lo, hi);
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const y = (v: number) => plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;

  const showMarkers = points.length <= 40;
  const spansYears = points[0].measuredOn.slice(0, 4) !== points[points.length - 1].measuredOn.slice(0, 4);
  const tickLabel = (iso: string) => {
    const [yy, mm, dd] = iso.split("-");
    return spansYears ? `${mm}/${yy.slice(2)}` : `${dd}/${mm}`;
  };
  const xTickCount = Math.min(points.length, Math.max(2, Math.floor(plotW / 90)));
  // Evenly spaced tick indices, one per distinct date (same-day readings share a label).
  const seenDates = new Set<string>();
  const xTickIdx = [...new Set(Array.from({ length: xTickCount }, (_, i) => Math.round((i * (points.length - 1)) / Math.max(1, xTickCount - 1))))].filter(
    (i) => !seenDates.has(points[i].measuredOn) && seenDates.add(points[i].measuredOn),
  );

  const nearest = (px: number) => {
    let best = 0;
    let dist = Infinity;
    points.forEach((p, i) => {
      const d = Math.abs(x(p.measuredOn) - px);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return best;
  };

  const last = points[points.length - 1];
  // Direct end labels, nudged apart when they would collide.
  const endLabels = metric.series.map((s) => ({ s, v: valueOf(last, s.key) as number, ly: y(valueOf(last, s.key) as number) }));
  endLabels.sort((a, b) => a.ly - b.ly);
  for (let i = 1; i < endLabels.length; i++) {
    if (endLabels[i].ly - endLabels[i - 1].ly < 30) endLabels[i].ly = endLabels[i - 1].ly + 30;
  }

  const activePoint = active != null ? points[active] : null;
  const ax = activePoint ? x(activePoint.measuredOn) : 0;

  return (
    <div className="viz-root">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <div role="tablist" aria-label="Chọn chỉ số" className="flex flex-wrap gap-1">
          {available.map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={m.key === metric.key}
              onClick={() => {
                setMetricKey(m.key);
                setActive(null);
              }}
              className={cn(
                "h-9 cursor-pointer rounded-lg px-3 text-sm font-medium transition-colors",
                m.key === metric.key ? "bg-primary-soft text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        {metric.series.length > 1 && (
          <ul className="flex gap-4 text-sm text-muted-foreground" aria-label="Chú thích">
            {metric.series.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <svg width="16" height="8" aria-hidden>
                  <line x1="0" y1="4" x2="16" y2="4" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
                </svg>
                {s.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div ref={wrapRef} className="relative px-2 pb-3">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Biểu đồ ${metric.label} (${metric.unit}), ${points.length} lần đo, gần nhất ${formatDate(last.measuredOn)}: ${metric.series
            .map((s) => `${s.label} ${formatNumber(valueOf(last, s.key))}`)
            .join(", ")}`}
          tabIndex={0}
          className="block max-w-full touch-none select-none focus-visible:outline-2 focus-visible:outline-primary"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setActive(nearest(e.clientX - rect.left - PAD.left));
          }}
          onPointerLeave={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              const dir = e.key === "ArrowRight" ? 1 : -1;
              setActive((a) => Math.min(points.length - 1, Math.max(0, (a ?? (dir > 0 ? -1 : points.length)) + dir)));
            } else if (e.key === "Escape") setActive(null);
          }}
          onBlur={() => setActive(null)}
        >
          <g transform={`translate(${PAD.left},${PAD.top})`}>
            {/* grid + y axis */}
            {ticks.map((t) => (
              <g key={t}>
                <line x1={0} x2={plotW} y1={y(t)} y2={y(t)} stroke="var(--color-border)" strokeWidth={1} />
                <text x={-8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-subtle-foreground text-[11px] tabular-nums">
                  {formatNumber(t)}
                </text>
              </g>
            ))}
            {/* x axis labels */}
            {xTickIdx.map((i) => (
              <text
                key={i}
                x={x(points[i].measuredOn)}
                y={plotH + 20}
                textAnchor={points.length === 1 ? "middle" : i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
                className="fill-subtle-foreground text-[11px] tabular-nums"
              >
                {tickLabel(points[i].measuredOn)}
              </text>
            ))}
            {/* reference lines: under data, labeled with name and number */}
            {metric.refs?.map((r) => (
              <g key={r.label}>
                <line x1={0} x2={plotW} y1={y(r.value)} y2={y(r.value)} stroke="var(--color-muted-foreground)" strokeWidth={1.5} strokeDasharray="6 4" opacity={0.7} />
                <text
                  x={4}
                  y={y(r.value) - 5}
                  stroke="var(--color-surface)"
                  strokeWidth={4}
                  strokeLinejoin="round"
                  style={{ paintOrder: "stroke" }}
                  className="fill-muted-foreground text-[11px]"
                >
                  {r.label}
                </text>
              </g>
            ))}
            {/* crosshair */}
            {activePoint && <line x1={ax} x2={ax} y1={0} y2={plotH} stroke="var(--color-border-strong)" strokeWidth={1} />}
            {/* lines */}
            {metric.series.map((s) => (
              <path
                key={s.key}
                d={points.map((p, i) => `${i ? "L" : "M"}${x(p.measuredOn)},${y(valueOf(p, s.key) as number)}`).join("")}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {/* markers with surface ring */}
            {metric.series.map((s) =>
              points.map((p, i) =>
                showMarkers || i === points.length - 1 || i === active ? (
                  <circle
                    key={`${s.key}-${p.id}`}
                    cx={x(p.measuredOn)}
                    cy={y(valueOf(p, s.key) as number)}
                    r={i === active ? 5.5 : 4}
                    fill={s.color}
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                  />
                ) : null,
              ),
            )}
            {/* direct end labels (text wears text ink, the key carries the color) */}
            {endLabels.map(({ s, v, ly }) => (
              <g key={s.key} transform={`translate(${x(last.measuredOn) + 10},${ly})`}>
                <line x1={0} x2={10} y1={0} y2={0} stroke={s.color} strokeWidth={2} strokeLinecap="round" />
                <text x={14} dy="0.32em" className="fill-foreground text-[12px] font-semibold tabular-nums">
                  {formatNumber(v)}
                </text>
                {metric.series.length > 1 && (
                  <text x={14} y={13} className="fill-muted-foreground text-[10px]">
                    {s.label}
                  </text>
                )}
              </g>
            ))}
          </g>
        </svg>

        {activePoint && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border border-border bg-surface px-3 py-2 text-sm shadow-lg"
            style={{
              left: Math.min(width - 160, Math.max(8, PAD.left + ax + 14)),
            }}
            role="status"
          >
            <p className="mb-1 text-xs text-muted-foreground">{formatDate(activePoint.measuredOn)}</p>
            {metric.series.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <svg width="12" height="6" aria-hidden>
                  <line x1="0" y1="3" x2="12" y2="3" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
                </svg>
                <strong className="font-semibold tabular-nums">{formatNumber(valueOf(activePoint, s.key))}</strong>
                <span className="text-muted-foreground">{metric.series.length > 1 ? s.label : metric.unit}</span>
              </p>
            ))}
            {metric.series.length > 1 && <p className="mt-0.5 text-xs text-muted-foreground">{metric.unit}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
