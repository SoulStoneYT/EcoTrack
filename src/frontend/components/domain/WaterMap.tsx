"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { FilterChip } from "@/frontend/components/ui/Chips";
import type { MapLayerMode } from "@/frontend/components/domain/LeafletWaterMap";

const LeafletWaterMap = dynamic(
  () => import("@/frontend/components/domain/LeafletWaterMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[260px] w-full items-center justify-center bg-map-land text-sm text-text-secondary">
        Loading GIS map…
      </div>
    ),
  }
);

export interface WaterMapProps {
  waterBodies: WaterBody[];
  selectedId?: string;
  initialLayer?: MapLayerMode;
  onSelect?: (waterBody: WaterBody) => void;
  className?: string;
}

export function WaterMap({
  waterBodies,
  selectedId = "wb-powai",
  initialLayer = "pins",
  onSelect,
  className = "",
}: WaterMapProps) {
  const [layerMode, setLayerMode] = React.useState<MapLayerMode>(initialLayer);

  return (
    <div
      className={`relative isolate z-0 overflow-hidden rounded-lg border border-border-default bg-map-land ${className}`}
      role="region"
      aria-label="Interactive GIS water bodies map"
    >
      {/* Floating Map Layer Switcher */}
      <div className="absolute left-3 top-3 z-[400] flex max-w-[calc(100%-4.5rem)] flex-wrap items-center gap-1 rounded-lg border border-border-default bg-bg-surface/95 p-1 shadow-default">
        <FilterChip
          active={layerMode === "pins"}
          onClick={() => setLayerMode("pins")}
        >
          Probe Pins
        </FilterChip>
        <FilterChip
          active={layerMode === "heatmap"}
          onClick={() => setLayerMode("heatmap")}
        >
          Contamination Heatmap
        </FilterChip>
        <FilterChip
          active={layerMode === "satellite"}
          onClick={() => setLayerMode("satellite")}
        >
          Satellite
        </FilterChip>
      </div>

      {/* Leaflet GIS Map */}
      <LeafletWaterMap
        waterBodies={waterBodies}
        selectedId={selectedId}
        layerMode={layerMode}
        onSelect={onSelect}
      />

      {/* Compact Heatmap Legend */}
      <div className="pointer-events-none absolute bottom-3 right-3 z-[400] w-56 rounded-lg border border-border-default bg-bg-surface/95 p-3 shadow-default">
        <div className="text-[11px] font-medium text-text-primary">
          WQI / Contamination Risk
        </div>
        <div
          className="mt-1.5 h-2 w-full rounded bg-gradient-to-r from-[#22C55E] via-[#EAB308] to-[#EF4444]"
          aria-hidden
        />
        <div className="mt-1 flex justify-between text-[10px] text-text-secondary">
          <span>Good (80+)</span>
          <span>Warning</span>
          <span>Critical (&lt;30)</span>
        </div>
      </div>
    </div>
  );
}
