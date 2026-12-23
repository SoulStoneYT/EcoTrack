"use client";

import * as React from "react";
import { AppShell, FilterChip, SourceTag, WQIBadge } from "@/frontend/components";
import { WATER_BODIES } from "@/frontend/data/mock-ecotrack";

type SatLayer =
  | "NDWI"
  | "NDTI (Turbidity)"
  | "NDCI (Chlorophyll)"
  | "True Color";

const PASS_DATES = [
  { date: "12 Dec 2026", cloudPct: 8 },
  { date: "07 Dec 2026", cloudPct: 14 },
  { date: "02 Dec 2026", cloudPct: 5 },
] as const;

const LAYER_LEGENDS: Record<
  SatLayer,
  { label: string; minLabel: string; maxLabel: string; gradient: string; tint: string }
> = {
  NDWI: {
    label: "NDWI (Normalized Difference Water Index)",
    minLabel: "Dry Land (-0.3)",
    maxLabel: "Open Water (+0.6)",
    gradient: "from-[#E2E8F0] via-[#7DD3FC] to-[#0284C7]",
    tint: "bg-map-water/70",
  },
  "NDTI (Turbidity)": {
    label: "NDTI (Normalized Difference Turbidity Index)",
    minLabel: "Clear Water (-0.2)",
    maxLabel: "High Suspended Solids (+0.5)",
    gradient: "from-[#38BDF8] via-[#FACC15] to-[#B45309]",
    tint: "bg-status-warning-bg",
  },
  "NDCI (Chlorophyll)": {
    label: "NDCI (Normalized Difference Chlorophyll Index)",
    minLabel: "Low Algae (-0.2)",
    maxLabel: "High Chlorophyll Bloom (+0.4)",
    gradient: "from-[#0EA5E9] via-[#22C55E] to-[#EAB308]",
    tint: "bg-status-good-bg",
  },
  "True Color": {
    label: "Sentinel-2 RGB True Color Composite",
    minLabel: "Deep Water",
    maxLabel: "Urban / Shoreline",
    gradient: "from-[#0F172A] via-[#047857] to-[#CBD5E1]",
    tint: "bg-bg-subtle",
  },
};

export default function SatellitePage() {
  const [layer, setLayer] = React.useState<SatLayer>("NDCI (Chlorophyll)");
  const [passDate, setPassDate] = React.useState<string>(PASS_DATES[0].date);

  const activePass =
    PASS_DATES.find((p) => p.date === passDate) ?? PASS_DATES[0];
  const legend = LAYER_LEGENDS[layer];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              Satellite Explorer
            </h1>
            <p className="mt-1 text-base text-text-secondary">
              Sentinel-2 surface extent, chlorophyll (NDCI), and optical water
              indicators.
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Satellite index layer">
            {(
              [
                "NDWI",
                "NDTI (Turbidity)",
                "NDCI (Chlorophyll)",
                "True Color",
              ] as SatLayer[]
            ).map((l) => (
              <FilterChip
                key={l}
                active={layer === l}
                onClick={() => setLayer(l)}
              >
                {l}
              </FilterChip>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <div className="rounded-lg border border-border-default bg-map-land p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SourceTag>Sentinel-2 · {layer}</SourceTag>
                <span className="font-mono text-xs text-text-secondary">
                  Pass: {activePass.date} · Cloud cover: {activePass.cloudPct}%
                </span>
              </div>

              <div
                className={`flex h-[320px] items-center justify-center rounded-lg ${legend.tint} transition-colors`}
              >
                <span className="rounded-lg bg-bg-surface/95 px-4 py-2 text-sm font-medium text-text-primary shadow-sm">
                  Powai Lake · {layer} ({activePass.date})
                </span>
              </div>

              {/* Satellite Pass Timeline */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="mr-1 text-xs font-medium text-text-secondary">
                  Satellite Pass:
                </span>
                {PASS_DATES.map((p) => (
                  <FilterChip
                    key={p.date}
                    active={passDate === p.date}
                    onClick={() => setPassDate(p.date)}
                  >
                    {p.date}
                  </FilterChip>
                ))}
              </div>
            </div>

            {/* Color Scale Legend */}
            <div className="rounded-lg border border-border-default bg-bg-surface p-4 space-y-2">
              <div className="text-xs font-medium text-text-primary">
                {legend.label}
              </div>
              <div
                className={`h-2.5 w-full rounded bg-gradient-to-r ${legend.gradient}`}
                aria-hidden
              />
              <div className="flex justify-between font-mono text-[11px] text-text-secondary">
                <span>{legend.minLabel}</span>
                <span>{legend.maxLabel}</span>
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            {WATER_BODIES.map((wb) => (
              <div
                key={wb.id}
                className="rounded-lg border border-border-default bg-bg-surface p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-base font-semibold text-text-primary">
                    {wb.name}
                  </div>
                  <WQIBadge score={wb.wqi} />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Water extent</span>
                  <span className="font-mono">{wb.satellite.waterExtentHa}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Cloud cover</span>
                  <span className="font-mono">{activePass.cloudPct}%</span>
                </div>
              </div>
            ))}
            <p className="rounded-lg bg-bg-subtle p-4 text-xs text-text-secondary">
              Satellite indices (NDWI, NDTI, NDCI) are derived optical
              indicators, not direct measurements of TDS or turbidity.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
