"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  AppShell,
  Button,
  FilterChip,
  ImageLightbox,
  ListRowSkeleton,
  SkeletonBlock,
  SkeletonRegion,
  SourceTag,
  WQIBadge,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import type { SatellitePassSummary } from "@/backend/services/satellite";
import { useI18n, type TranslationKey } from "@/i18n";

type SatLayer =
  | "NDWI"
  | "NDTI (Turbidity)"
  | "NDCI (Chlorophyll)"
  | "True Color";

type SourceFilter = "all" | "iot" | "sat";
type ZoomPreset = "tight" | "normal" | "wide" | "basin";

const ZOOM_OPTIONS: { key: ZoomPreset; labelKey: TranslationKey; hint: string }[] = [
  { key: "tight", labelKey: "satellite.zoomTight", hint: "~3 km" },
  { key: "normal", labelKey: "satellite.zoomNormal", hint: "~6 km" },
  { key: "wide", labelKey: "satellite.zoomWide", hint: "~13 km" },
  { key: "basin", labelKey: "satellite.zoomBasin", hint: "~22 km" },
];

const LAYER_LABEL_KEYS: Record<SatLayer, TranslationKey> = {
  NDWI: "satellite.layerNdwi",
  "NDTI (Turbidity)": "satellite.layerNdti",
  "NDCI (Chlorophyll)": "satellite.layerNdci",
  "True Color": "satellite.layerTrueColor",
};

const LAYER_LEGENDS: Record<
  SatLayer,
  { labelKey: TranslationKey; minKey: TranslationKey; maxKey: TranslationKey; gradient: string; tint: string }
> = {
  NDWI: {
    labelKey: "satellite.legendNdwiLabel",
    minKey: "satellite.legendNdwiMin",
    maxKey: "satellite.legendNdwiMax",
    gradient: "from-[#E2E8F0] via-[#7DD3FC] to-[#0284C7]",
    tint: "bg-map-water/70",
  },
  "NDTI (Turbidity)": {
    labelKey: "satellite.legendNdtiLabel",
    minKey: "satellite.legendNdtiMin",
    maxKey: "satellite.legendNdtiMax",
    gradient: "from-[#38BDF8] via-[#FACC15] to-[#B45309]",
    tint: "bg-status-warning-bg",
  },
  "NDCI (Chlorophyll)": {
    labelKey: "satellite.legendNdciLabel",
    minKey: "satellite.legendNdciMin",
    maxKey: "satellite.legendNdciMax",
    gradient: "from-[#0EA5E9] via-[#22C55E] to-[#EAB308]",
    tint: "bg-status-good-bg",
  },
  "True Color": {
    labelKey: "satellite.legendRgbLabel",
    minKey: "satellite.legendRgbMin",
    maxKey: "satellite.legendRgbMax",
    gradient: "from-[#0F172A] via-[#047857] to-[#CBD5E1]",
    tint: "bg-bg-subtle",
  },
};

function getMetricValue(
  obs: SatellitePassSummary["observations"][number],
  layer: SatLayer
): number | null {
  if (layer === "NDWI") return obs.ndwiMean;
  if (layer === "NDTI (Turbidity)") return obs.ndtiMean;
  if (layer === "NDCI (Chlorophyll)") return obs.ndciMean;
  return null;
}

export default function SatellitePage() {
  const { role } = useUserRole();
  const { t, tTimeLabel } = useI18n();
  const [layer, setLayer] = React.useState<SatLayer>("NDCI (Chlorophyll)");
  const [passes, setPasses] = React.useState<SatellitePassSummary[]>([]);
  const [passDateIso, setPassDateIso] = React.useState<string>("");
  const [selectedWbId, setSelectedWbId] = React.useState<string>("");
  const [search, setSearch] = React.useState("");
  const [sourceFilter, setSourceFilter] = React.useState<SourceFilter>("all");
  const [loading, setLoading] = React.useState(true);
  const [loadedImageUrl, setLoadedImageUrl] = React.useState<string | null>(null);
  const [syncing, setSyncing] = React.useState(false);
  const [resyncingOne, setResyncingOne] = React.useState(false);
  const [zoomPreset, setZoomPreset] = React.useState<ZoomPreset>("wide");
  const [syncMsg, setSyncMsg] = React.useState<string | null>(null);

  const applyPasses = React.useCallback((list: SatellitePassSummary[]) => {
    setPasses(list);
    if (list[0]) {
      setPassDateIso((prev) =>
        prev && list.some((p) => p.dateIso === prev) ? prev : list[0].dateIso
      );
      setSelectedWbId((prev) => prev || list[0].observations[0]?.waterBodyId || "");
    }
  }, []);

  const loadPasses = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/satellite");
      if (!res.ok) return;
      const data = (await res.json()) as { passes?: SatellitePassSummary[] };
      applyPasses(data.passes ?? []);
    } finally {
      setLoading(false);
    }
  }, [applyPasses]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/satellite")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { passes?: SatellitePassSummary[] } | null) => {
        if (active && data) applyPasses(data.passes ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyPasses]);

  const activePass =
    passes.find((p) => p.dateIso === passDateIso) ?? passes[0];

  const allObservations = React.useMemo(
    () => activePass?.observations ?? [],
    [activePass]
  );

  const filteredObservations = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return allObservations.filter((obs) => {
      if (sourceFilter === "iot" && obs.sourceType === "Satellite only") {
        return false;
      }
      if (sourceFilter === "sat" && obs.sourceType !== "Satellite only") {
        return false;
      }
      if (q && !obs.waterBodyName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allObservations, search, sourceFilter]);

  const activeObs =
    allObservations.find((o) => o.waterBodyId === selectedWbId) ??
    filteredObservations[0] ??
    allObservations[0];

  const navList =
    filteredObservations.length > 0 ? filteredObservations : allObservations;
  const activeIdx = activeObs
    ? navList.findIndex((o) => o.waterBodyId === activeObs.waterBodyId)
    : -1;

  const stepLake = (delta: -1 | 1) => {
    if (navList.length === 0) return;
    const base = activeIdx >= 0 ? activeIdx : 0;
    const nextIdx = (base + delta + navList.length) % navList.length;
    setSelectedWbId(navList[nextIdx].waterBodyId);
  };

  const activeImageUrl = activeObs
    ? layer === "NDWI"
      ? activeObs.ndwiLayerUrl
      : layer === "NDTI (Turbidity)"
        ? activeObs.ndtiLayerUrl
        : layer === "NDCI (Chlorophyll)"
          ? activeObs.ndciLayerUrl
          : activeObs.trueColorUrl
    : null;

  const activeMetricVal = activeObs ? getMetricValue(activeObs, layer) : null;
  const shortLayerLabel = layer.split(" ")[0];
  const legend = LAYER_LEGENDS[layer];

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/cron/satellite-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zoom: "auto" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncMsg(data.error ?? "Sync failed.");
        return;
      }
      setSyncMsg(
        `Synced ${data.synced?.length ?? 0} Sentinel-2 scene(s) with auto lake/dam framing${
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

  const handleResyncSelected = async (targetZoom: ZoomPreset) => {
    if (!activeObs) return;
    setZoomPreset(targetZoom);
    setResyncingOne(true);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/cron/satellite-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waterBodyId: activeObs.waterBodyId,
          zoom: targetZoom,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncMsg(data.error ?? "Re-sync failed.");
        return;
      }
      const item = data.synced?.[0];
      setSyncMsg(
        item
          ? `Re-framed ${activeObs.waterBodyName} at ${targetZoom} zoom (extent: ${Math.round(item.waterExtentHa)} ha).`
          : `No recent clear scene found for ${activeObs.waterBodyName}.`
      );
      await loadPasses();
    } catch {
      setSyncMsg("Network error re-syncing lake.");
    } finally {
      setResyncingOne(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        {/* Header & Layer Controls */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              {t("satellite.title")}
            </h1>
            <p className="mt-1 text-base text-text-secondary">
              {t("satellite.subtitle")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("satellite.layerAria")}>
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
                  {t(LAYER_LABEL_KEYS[l])}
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
                <span>{syncing ? t("satellite.syncing") : t("satellite.syncCdse")}</span>
              </Button>
            )}
          </div>
        </div>

        {syncMsg && (
          <p role="status" className="rounded-lg bg-bg-subtle px-4 py-2 text-xs font-medium text-text-primary">
            {syncMsg}
          </p>
        )}

        {/* Main Split Layout: Sticky Viewer + Compact Scrollable List */}
        <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          {/* Left: Pinned Viewer + Legend */}
          <div className="min-w-0 space-y-4 lg:sticky lg:top-24">
            <div className="space-y-4 rounded-xl border border-border-default bg-map-land p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SourceTag>Sentinel-2 · {t(LAYER_LABEL_KEYS[layer])}</SourceTag>
                  {activeObs && (
                    <span className="text-sm font-semibold text-text-primary">
                      {activeObs.waterBodyName}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-text-secondary">
                    {activeObs
                      ? `${tTimeLabel(activeObs.acquiredLabel)} · ${t("common.cloudPct", { pct: activeObs.cloudCoverPct })}`
                      : loading
                        ? t("satellite.loadingPasses")
                        : t("satellite.noPasses")}
                  </span>
                </div>
              </div>

              {activeImageUrl ? (
                <div className="relative overflow-hidden rounded-lg border border-border-default bg-bg-surface">
                  {loadedImageUrl !== activeImageUrl && (
                    <SkeletonBlock className="absolute inset-0 aspect-[16/10] w-full rounded-none" />
                  )}
                  <ImageLightbox
                    key={`${activeObs?.waterBodyId}-${activeObs?.acquiredDate}-${layer}-${activeImageUrl}`}
                    src={activeImageUrl}
                    alt={`${activeObs?.waterBodyName ?? ""} ${t(LAYER_LABEL_KEYS[layer])} Sentinel-2`}
                    title={`${activeObs?.waterBodyName ?? ""} · ${t(LAYER_LABEL_KEYS[layer])}`}
                    caption={
                      activeObs
                        ? `${tTimeLabel(activeObs.acquiredLabel)} · ${activeObs.waterExtentHa}${
                            activeMetricVal !== null
                              ? ` · ${shortLayerLabel}: ${activeMetricVal.toFixed(3)}`
                              : ""
                          }`
                        : undefined
                    }
                    onLoad={() => setLoadedImageUrl(activeImageUrl)}
                    onError={() => setLoadedImageUrl(activeImageUrl)}
                    triggerClassName="rounded-none"
                    imgClassName={`aspect-[16/10] w-full bg-[#0F172A]/5 object-contain transition-opacity duration-200 ${
                      loadedImageUrl === activeImageUrl ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </div>
              ) : loading ? (
                <SkeletonRegion label={t("satellite.loadingPreview")}>
                  <SkeletonBlock className="aspect-[16/10] w-full rounded-lg" />
                </SkeletonRegion>
              ) : (
                <div
                  className={`flex aspect-[16/10] w-full items-center justify-center rounded-lg ${legend.tint} transition-colors`}
                >
                  <span className="rounded-lg bg-bg-surface/95 px-4 py-2 text-sm font-medium text-text-primary shadow-sm">
                    {activeObs
                      ? t("satellite.noImageryHint", {
                          name: activeObs.waterBodyName,
                          layer: t(LAYER_LABEL_KEYS[layer]),
                          date: tTimeLabel(activeObs.acquiredLabel),
                        })
                      : t("satellite.noImagery")}
                  </span>
                </div>
              )}

              {/* Selected Lake Details + Prev/Next */}
              {activeObs && (
                <div className="space-y-3 border-t border-border-default/70 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-text-secondary">
                      <span>
                        {t("satellite.center")}: {activeObs.lat.toFixed(4)}, {activeObs.lng.toFixed(4)}
                      </span>
                      <span>
                        {t("common.extent")}:{" "}
                        <strong className="text-text-primary">
                          {activeObs.waterExtentHa}
                        </strong>
                      </span>
                      {activeMetricVal !== null && (
                        <span>
                          {shortLayerLabel}:{" "}
                          <strong className="text-text-link">
                            {activeMetricVal.toFixed(3)}
                          </strong>
                        </span>
                      )}
                      {activeImageUrl && (
                        <a
                          href={activeImageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1 text-text-link underline underline-offset-2 md:min-h-0 md:no-underline md:hover:underline"
                        >
                          <span>{t("satellite.fullImage")}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden />
                        </a>
                      )}
                    </div>

                    {navList.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => stepLake(-1)}
                          aria-label={t("satellite.prevWaterBody")}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-border-default bg-bg-surface px-3 text-xs font-medium text-text-primary transition-colors hover:bg-bg-subtle cursor-pointer md:min-h-0 md:h-8 md:px-2.5"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                          <span>{t("common.prev")}</span>
                        </button>
                        <span className="min-w-[44px] text-center font-mono text-xs text-text-secondary">
                          {activeIdx >= 0 ? activeIdx + 1 : 1}/{navList.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => stepLake(1)}
                          aria-label={t("satellite.nextWaterBody")}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-border-default bg-bg-surface px-3 text-xs font-medium text-text-primary transition-colors hover:bg-bg-subtle cursor-pointer md:min-h-0 md:h-8 md:px-2.5"
                        >
                          <span>{t("common.next")}</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
                    )}
                  </div>

                  {role === "Admin" && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-xs font-medium text-text-secondary">
                        {t("satellite.frameSize")}
                      </span>
                      {ZOOM_OPTIONS.map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          disabled={resyncingOne || syncing}
                          onClick={() => void handleResyncSelected(opt.key)}
                          className={[
                            "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-60",
                            zoomPreset === opt.key
                              ? "border-text-primary bg-text-primary text-bg-surface"
                              : "border-border-default bg-bg-surface text-text-secondary hover:text-text-primary",
                          ].join(" ")}
                        >
                          {t(opt.labelKey)}{" "}
                          <span className="opacity-70">{opt.hint}</span>
                        </button>
                      ))}
                      {resyncingOne && (
                        <span className="ml-1 inline-flex items-center gap-1 text-[11px] text-text-link">
                          <RefreshCw className="h-3 w-3 animate-spin" aria-hidden />
                          {t("satellite.reframing")}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Pass Date Selector */}
              {passes.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="mr-1 text-xs font-medium text-text-secondary">
                    {t("satellite.satellitePass")}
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
                      {tTimeLabel(p.dateLabel)}
                    </FilterChip>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 rounded-lg border border-border-default bg-bg-surface p-4">
              <div className="text-xs font-medium text-text-primary">
                {t(legend.labelKey)}
              </div>
              <div
                className={`h-2.5 w-full rounded bg-gradient-to-r ${legend.gradient}`}
                aria-hidden
              />
              <div className="flex justify-between font-mono text-[11px] text-text-secondary">
                <span>{t(legend.minKey)}</span>
                <span>{t(legend.maxKey)}</span>
              </div>
            </div>
          </div>

          {/* Right: Compact Searchable, Scrollable Water Body List */}
          <aside className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border-default bg-bg-surface lg:max-h-[600px]">
            {/* Fixed Panel Header */}
            <div className="shrink-0 space-y-3 border-b border-border-default p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-text-primary">
                  {t("satellite.waterBodiesHeading")}
                </h2>
                <span className="font-mono text-xs text-text-secondary">
                  {filteredObservations.length} / {allObservations.length}
                </span>
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary"
                  aria-hidden
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("satellite.searchPlaceholder")}
                  aria-label={t("satellite.searchAria")}
                  className="h-11 w-full rounded-lg border border-border-default bg-bg-page pl-8 pr-11 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-text-primary md:h-9 md:pr-8"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label={t("common.clearSearch")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("satellite.sourceFilterAria")}>
                {(
                  [
                    { key: "all", label: t("common.all") },
                    { key: "iot", label: t("common.iotPlusSat") },
                    { key: "sat", label: t("common.satOnly") },
                  ] as const
                ).map((tab) => (
                  <FilterChip
                    key={tab.key}
                    active={sourceFilter === tab.key}
                    onClick={() => setSourceFilter(tab.key)}
                  >
                    {tab.label}
                  </FilterChip>
                ))}
              </div>
            </div>

            {/* Scrollable Compact Rows */}
            <div className="min-h-0 flex-1 divide-y divide-border-default overflow-y-auto">
              {loading && allObservations.length === 0 ? (
                <SkeletonRegion label={t("satellite.loadingList")}>
                  {Array.from({ length: 7 }).map((_, idx) => (
                    <ListRowSkeleton key={idx} />
                  ))}
                </SkeletonRegion>
              ) : filteredObservations.length === 0 ? (
                <div className="p-4 text-xs text-text-secondary">
                  {t("satellite.noMatches")}
                </div>
              ) : (
                filteredObservations.map((obs) => {
                  const isSelected = obs.waterBodyId === activeObs?.waterBodyId;
                  const metricVal = getMetricValue(obs, layer);
                  return (
                    <button
                      key={`${obs.waterBodyId}-${obs.sceneId}-${obs.acquiredDate}`}
                      type="button"
                      onClick={() => setSelectedWbId(obs.waterBodyId)}
                      aria-pressed={isSelected}
                      className={[
                        "w-full border-l-2 px-4 py-3 text-left transition-colors cursor-pointer",
                        isSelected
                          ? "border-l-text-primary bg-bg-subtle"
                          : "border-l-transparent hover:bg-bg-page",
                      ].join(" ")}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-text-primary">
                          {obs.waterBodyName}
                        </span>
                        {obs.wqi > 0 ? (
                          <WQIBadge score={obs.wqi} />
                        ) : (
                          <span className="shrink-0 rounded-full bg-bg-page px-2 py-0.5 text-[10px] font-medium text-text-secondary border border-border-default">
                            {obs.sourceType === "Satellite only"
                              ? t("common.satOnly")
                              : obs.sourceType}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-text-secondary">
                        <span>{obs.waterExtentHa}</span>
                        <span>·</span>
                        <span>{t("common.cloudPct", { pct: obs.cloudCoverPct })}</span>
                        {metricVal !== null && (
                          <>
                            <span>·</span>
                            <span className="text-text-link">
                              {metricVal.toFixed(3)} {shortLayerLabel}
                            </span>
                          </>
                        )}
                        <span>·</span>
                        <span>{tTimeLabel(obs.acquiredLabel.replace(/\s+\d{4}$/, ""))}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Fixed Footer Note */}
            <div className="shrink-0 border-t border-border-default bg-bg-page px-4 py-2.5 text-[11px] text-text-secondary">
              {t("satellite.disclaimer")}
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
