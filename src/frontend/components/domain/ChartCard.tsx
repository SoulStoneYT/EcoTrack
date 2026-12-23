"use client";

import * as React from "react";
import { FilterChip } from "@/frontend/components/ui/Chips";

type Parameter = "TDS" | "Turbidity" | "Temp.";
type Range = "24 h" | "7 d" | "30 d" | "6 mo" | "Custom";

const SERIES: Record<Parameter, { pointsLeft: number[]; pointsRight: number[]; unit: string }> = {
  TDS: {
    pointsLeft: [310, 325, 318, 345, 332, 360, 348],
    pointsRight: [338, 346, 330, 355],
    unit: "ppm",
  },
  Turbidity: {
    pointsLeft: [3.8, 4.1, 3.9, 4.6, 4.3, 4.9, 4.5],
    pointsRight: [4.2, 4.4, 4.0, 4.2],
    unit: "NTU",
  },
  "Temp.": {
    pointsLeft: [25.8, 26.0, 26.1, 26.5, 26.3, 26.7, 26.4],
    pointsRight: [26.2, 26.5, 26.3, 26.4],
    unit: "°C",
  },
};

function toSvgPath(values: number[], xStart: number, xStep: number, min: number, max: number) {
  return values
    .map((val, idx) => {
      const x = xStart + idx * xStep;
      const norm = (val - min) / (max - min || 1);
      const y = 110 - norm * 80;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function ChartCard({ title }: { title?: string }) {
  const [param, setParam] = React.useState<Parameter>("TDS");
  const [range, setRange] = React.useState<Range>("7 d");

  const data = SERIES[param];
  const all = [...data.pointsLeft, ...data.pointsRight];
  const min = Math.min(...all) * 0.95;
  const max = Math.max(...all) * 1.05;

  const leftPath = toSvgPath(data.pointsLeft, 12, 34, min, max);
  const rightPath = toSvgPath(data.pointsRight, 290, 38, min, max);

  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
      {title && (
        <h3 className="font-display text-lg font-semibold text-text-primary">
          {title}
        </h3>
      )}

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chart parameter">
        {(["TDS", "Turbidity", "Temp."] as Parameter[]).map((p) => (
          <FilterChip key={p} active={param === p} onClick={() => setParam(p)}>
            {p}
          </FilterChip>
        ))}
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox="0 0 420 130"
          className="h-36 w-full"
          role="img"
          aria-label={`${param} trend over ${range} showing a brief device offline gap`}
        >
          {/* Grid lines */}
          {[25, 55, 85, 115].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="420"
              y2={y}
              stroke="var(--border-default)"
              strokeWidth="1"
            />
          ))}

          {/* Device offline gap */}
          <rect
            x="224"
            y="8"
            width="58"
            height="112"
            fill="var(--bg-subtle)"
            rx="4"
          />
          <text
            x="253"
            y="108"
            textAnchor="middle"
            fill="var(--text-secondary)"
            fontSize="10"
          >
            Device offline
          </text>

          {/* Line series (#0EA5E9 sky) */}
          <path
            d={leftPath}
            fill="none"
            stroke="var(--chart-line)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={rightPath}
            fill="none"
            stroke="var(--chart-line)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Time range">
          {(["24 h", "7 d", "30 d", "6 mo", "Custom"] as Range[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              aria-pressed={range === r}
              className={[
                "inline-flex min-h-[44px] items-center rounded px-2.5 text-xs font-medium cursor-pointer transition-colors md:min-h-[32px]",
                range === r
                  ? "bg-bg-subtle text-text-link font-semibold"
                  : "text-text-secondary hover:bg-bg-subtle/60 hover:text-text-primary",
              ].join(" ")}
            >
              {r}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-text-secondary">
          Latest: {all[all.length - 1]} {data.unit}
        </span>
      </div>
    </div>
  );
}
