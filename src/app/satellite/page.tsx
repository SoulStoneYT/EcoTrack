"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import {
  AppShell,
  Button,
  FilterChip,
  SourceTag,
  WQIBadge,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import type { SatellitePassSummary } from "@/backend/services/satellite";

type SatLayer =
  | "NDWI"
  | "NDTI (Turbidity)"
  | "NDCI (Chlorophyll)"
  | "True Color";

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
  const { role } = useUserRole();
  const [layer, setLayer] = React.useState<SatLayer>("NDCI (Chlorophyll)");
  const [passes, setPasses] = React.useState<SatellitePassSummary[]>([]);
  const [passDateIso, setPassDateIso] = React.useState<string>("");
  const [selectedWbId, setSelectedWbId] = React.useState<string>("");
  const [loading, setLoading] = React.useState(true);
  const [syncing, setSyncing] = React.useState(false);
  const [syncMsg, setSyncMsg] = React.useState<string | null>(null);

  const loadPasses = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/satellite");
      if (!res.ok) return;
      const data = (await res.json()) as { passes?: SatellitePassSummary[] };
      const list = data.passes ?? [];
      setPasses(list);
      if (list[0]) {
        setPassDateIso((prev) =>
          prev && list.some((p) => p.dateIso === prev) ? prev : list[0].dateIso
        );
        setSelectedWbId((prev) => prev || list[0].observations[0]?.waterBodyId || "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadPasses();
  }, [loadPasses]);

  const activePass =
    passes.find((p) => p.dateIso === passDateIso) ?? passes[0];
  const activeObs =
    activePass?.observations.find((o) => o.waterBodyId === selectedWbId) ??
    activePass?.observations[0];

  const activeImageUrl = activeObs
    ? layer === "NDWI"
      ? activeObs.ndwiLayerUrl
      : layer === "NDTI (Turbidity)"
        ? activeObs.ndtiLayerUrl
        : layer === "NDCI (Chlorophyll)"
          ? activeObs.ndciLayerUrl
          : activeObs.trueColorUrl
    : null;

  const legend = LAYER_LEGENDS[layer];

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/cron/satellite-sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSyncMsg(data.error ?? "Sync failed.");
        return;
      }
      setSyncMsg(
        `Synced ${data.synced?.length ?? 0} Sentinel-2 scene(s)${
          data.skipped?.length ? `, skipped ${data.skipped.length}` : ""
        }.`
      );
      await loadPasses();
    } catch {
      setSyncMsg("Network error triggering sync.");
    } finally {
      setSyncing(false);
    }
  };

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
          <div className="flex flex-wrap items-center gap-2">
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
            {role === "Admin" && (
              <Button
                variant="secondary"
                size="sm"
                disabled={syncing}
                onClick={() => void handleSync()}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                  aria-hidden
                />
                <span>{syncing ? "Syncing..." : "Sync CDSE"}</span>
              </Button>
            )}
          </div>
        </div>

        {syncMsg && (
          <p role="status" className="rounded-lg bg-bg-subtle px-4 py-2 text-xs font-medium text-text-primary">
            {syncMsg}
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <div className="rounded-lg border border-border-default bg-map-land p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SourceTag>Sentinel-2 · {layer}</SourceTag>
                  {activeObs && (
                    <span className="text-sm font-semibold text-text-primary">
                      {activeObs.waterBodyName}
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-text-secondary">
                  {activeObs
                    ? `Pass: ${activeObs.acquiredLabel} · Cloud cover: ${activeObs.cloudCoverPct}%`
                    : loading
                      ? "Loading passes..."
                      : "No passes synced yet"}
                </span>
              </div>

              {activeImageUrl ? (
                <div className="overflow-hidden rounded-lg border border-border-default bg-bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    key={`${activeObs?.waterBodyId}-${activeObs?.acquiredDate}-${layer}`}
                    src={activeImageUrl}
                    alt={`${activeObs?.waterBodyName ?? "Water body"} ${layer} Sentinel-2 overlay`}
                    className="h-[340px] w-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className={`flex h-[340px] items-center justify-center rounded-lg ${legend.tint} transition-colors`}
                >
                  <span className="rounded-lg bg-bg-surface/95 px-4 py-2 text-sm font-medium text-text-primary shadow-sm">
                    {activeObs
                      ? `${activeObs.waterBodyName} · ${layer} (${activeObs.acquiredLabel}) — click Sync CDSE to fetch PNG`
                      : loading
                        ? "Loading Sentinel-2 preview..."
                        : "No imagery synced yet"}
                  </span>
                </div>
              )}

              {activeObs && (
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-text-secondary">
                  <span>
                    Center: {activeObs.lat.toFixed(4)}, {activeObs.lng.toFixed(4)}
                  </span>
                  <span>Extent: {activeObs.waterExtentHa}</span>
                </div>
              )}

              {passes.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="mr-1 text-xs font-medium text-text-secondary">
                    Satellite Pass:
                  </span>
                  {passes.map((p) => (
                    <FilterChip
                      key={p.dateIso}
                      active={p.dateIso === activePass?.dateIso}
                      onClick={() => {
                        setPassDateIso(p.dateIso);
                        if (!p.observations.some((o) => o.waterBodyId === selectedWbId)) {
                          setSelectedWbId(p.observations[0]?.waterBodyId ?? "");
                        }
                      }}
                    >
                      {p.dateLabel}
                    </FilterChip>
                  ))}
                </div>
              )}
            </div>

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

          <div className="min-w-0 space-y-3">
            {(activePass?.observations ?? []).map((obs) => {
              const isSelected = obs.waterBodyId === activeObs?.waterBodyId;
              const metricVal =
                layer === "NDWI"
                  ? obs.ndwiMean
                  : layer === "NDTI (Turbidity)"
                    ? obs.ndtiMean
                    : layer === "NDCI (Chlorophyll)"
                      ? obs.ndciMean
                      : null;

              return (
                <button
                  key={`${obs.waterBodyId}-${obs.sceneId}-${obs.acquiredDate}`}
                  type="button"
                  onClick={() => setSelectedWbId(obs.waterBodyId)}
                  aria-pressed={isSelected}
                  className={[
                    "w-full rounded-lg bg-bg-surface p-4 text-left space-y-2 transition-colors cursor-pointer",
                    isSelected
                      ? "border-2 border-text-primary"
                      : "border border-border-default hover:border-border-strong",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold text-text-primary">
                        {obs.waterBodyName}
                      </div>
                      <div className="font-mono text-[11px] text-text-secondary">
                        {obs.lat.toFixed(4)}, {obs.lng.toFixed(4)} · {obs.acquiredLabel}
                      </div>
                    </div>
                    {obs.wqi > 0 ? (
                      <WQIBadge score={obs.wqi} />
                    ) : (
                      <span className="shrink-0 rounded-full bg-bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                        Sat only
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-text-secondary">Water extent</span>
                    <span className="font-mono">{obs.waterExtentHa}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-text-secondary">Cloud cover</span>
                    <span className="font-mono">{obs.cloudCoverPct}%</span>
                  </div>
                  {metricVal !== null && (
                    <div className="flex justify-between text-xs">
                      <span className="text-text-secondary">{layer.split(" ")[0]} mean</span>
                      <span className="font-mono text-text-link">
                        {metricVal.toFixed(3)}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
            <p className="rounded-lg bg-bg-subtle p-4 text-xs text-text-secondary">
              Satellite indices are derived indicators, not direct measurements
              of TDS or turbidity.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
