"use client";

import * as React from "react";
import { Download } from "lucide-react";
import {
  AppShell,
  Button,
  ChartCard,
  FilterChip,
  StatusBadge,
} from "@/frontend/components";
import { WATER_BODIES } from "@/frontend/data/mock-ecotrack";

export default function AnalyticsPage() {
  const [season, setSeason] = React.useState<"Monsoon" | "Winter" | "Summer">(
    "Winter"
  );

  const lakeA = WATER_BODIES[0];
  const lakeB = WATER_BODIES[1];

  const handleExportCsv = () => {
    const rows = [
      "WaterBody,Location,Status,TDS_ppm,Turbidity_NTU,Temp_C,Updated",
      ...WATER_BODIES.map((wb) => {
        const tds = wb.readings.find((r) => r.parameter === "TDS")?.value ?? "";
        const turb =
          wb.readings.find((r) => r.parameter === "Turbidity")?.value ?? "";
        const temp =
          wb.readings.find((r) => r.parameter === "Temperature")?.value ?? "";
        return `"${wb.name}","${wb.location}","${wb.status}","${tds}","${turb}","${temp}","${wb.updatedAt}"`;
      }),
    ].join("\n");

    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecotrack-analytics-${season.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              Water Quality Analytics
            </h1>
            <p className="mt-1 text-base text-text-secondary">
              Compare two water bodies side-by-side across seasonal baselines.
            </p>
          </div>
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" aria-hidden />
            <span>Export CSV</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm font-medium text-text-secondary">
            Seasonal view:
          </span>
          {(["Monsoon", "Winter", "Summer"] as const).map((s) => (
            <FilterChip
              key={s}
              active={season === s}
              onClick={() => setSeason(s)}
            >
              {s}
            </FilterChip>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {[lakeA, lakeB].map((wb) => (
            <section
              key={wb.id}
              className="min-w-0 space-y-4 rounded-lg border border-border-default bg-bg-surface p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-text-primary">
                    {wb.name}
                  </h2>
                  <p className="text-xs text-text-secondary">
                    {wb.location} · {season} baseline
                  </p>
                </div>
                <StatusBadge status={wb.status} />
              </div>

              <div className="grid grid-cols-3 gap-3">
                {wb.readings.map((r) => (
                  <div
                    key={r.parameter}
                    className="rounded-lg bg-bg-subtle p-3"
                  >
                    <div className="text-xs text-text-secondary">
                      {r.parameter}
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-text-primary">
                      {r.value}{" "}
                      <span className="text-xs font-normal text-text-secondary">
                        {r.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <ChartCard />
            </section>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
