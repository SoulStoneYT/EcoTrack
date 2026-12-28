"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { FilterChip } from "@/frontend/components/ui/Chips";
import { SkeletonBlock } from "@/frontend/components/skeletons/SkeletonPrimitives";
import type { MapLayerMode } from "@/frontend/components/domain/LeafletWaterMap";
import { useI18n, type TranslationKey } from "@/i18n";

const LeafletWaterMap = dynamic(
  () => import("@/frontend/components/domain/LeafletWaterMap"),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading GIS map"
        className="relative flex h-full min-h-[260px] w-full items-center justify-center overflow-hidden bg-map-land"
      >
        <SkeletonBlock className="absolute inset-0 rounded-none opacity-65" />
        <div className="relative flex flex-col items-center gap-2 rounded-lg border border-border-default bg-bg-surface/90 px-4 py-2.5 shadow-sm">
          <SkeletonBlock className="h-3.5 w-28" />
          <SkeletonBlock className="h-2.5 w-20" />
        </div>
        <span className="sr-only">Loading GIS map...</span>
      </div>
    ),
  }
);

const LAYER_OPTIONS: { id: MapLayerMode; labelKey: TranslationKey }[] = [
  { id: "pins", labelKey: "map.pins" },
  { id: "heatmap", labelKey: "map.heatmap" },
  { id: "satellite", labelKey: "map.satellite" },
];

export interface WaterMapProps {
  waterBodies: WaterBody[];
  selectedId?: string;
  initialLayer?: MapLayerMode;
  layer?: MapLayerMode;
  onLayerChange?: (layer: MapLayerMode) => void;
  onSelect?: (waterBody: WaterBody) => void;
  className?: string;
}

export function WaterMap({
  waterBodies,
  selectedId = "wb-powai",
  initialLayer = "pins",
  layer,
  onLayerChange,
  onSelect,
  className = "",
}: WaterMapProps) {
  const { t } = useI18n();
  const [internalLayer, setInternalLayer] = React.useState<MapLayerMode>(initialLayer);
  const layerMode = layer ?? internalLayer;
  const setLayerMode = (next: MapLayerMode) => {
    if (layer === undefined) setInternalLayer(next);
    onLayerChange?.(next);
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-lg border border-border-default bg-bg-surface ${className}`}
      role="region"
      aria-label={t("map.regionAria")}
    >
      {/* Map View Toolbar (outside Leaflet panes so it is never covered) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-bg-surface px-3 py-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={t("map.viewAria")}
        >
          {LAYER_OPTIONS.map((opt) => (
            <FilterChip
              key={opt.id}
              active={layerMode === opt.id}
              onClick={() => setLayerMode(opt.id)}
            >
              {t(opt.labelKey)}
            </FilterChip>
          ))}
        </div>
        <span className="hidden text-xs text-text-secondary sm:inline">
          {layerMode === "pins"
            ? t("map.pinsDesc")
            : layerMode === "heatmap"
              ? t("map.heatmapDesc")
              : t("map.satelliteDesc")}
        </span>
      </div>

      {/* Isolated Leaflet GIS Map Canvas */}
      <div className="relative isolate z-0 min-h-[220px] flex-1 bg-map-land">
        <LeafletWaterMap
          waterBodies={waterBodies}
          selectedId={selectedId}
          layerMode={layerMode}
          onSelect={onSelect}
        />
      </div>

      {/* Heatmap Legend Bar (only shown in Heatmap mode; never covers map attribution) */}
      {layerMode === "heatmap" && (
        <div className="flex shrink-0 flex-col gap-1.5 border-t border-border-default bg-bg-surface px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-medium text-text-primary">
            {t("map.legendTitle")}
          </span>
          <div className="flex items-center gap-2 sm:w-64">
            <span className="text-[11px] text-text-secondary">{t("map.legendGood")}</span>
            <div
              className="h-2 flex-1 rounded bg-gradient-to-r from-[#22C55E] via-[#EAB308] to-[#EF4444]"
              aria-hidden
            />
            <span className="text-[11px] text-text-secondary">{t("map.legendCritical")}</span>
          </div>
        </div>
      )}
    </div>
  );
}
