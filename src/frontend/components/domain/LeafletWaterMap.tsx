"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";

export type MapLayerMode = "pins" | "heatmap" | "satellite";

interface LeafletWaterMapProps {
  waterBodies: WaterBody[];
  selectedId?: string;
  layerMode: MapLayerMode;
  onSelect?: (waterBody: WaterBody) => void;
}

const TILE_URLS: Record<"osm" | "satellite", { url: string; attribution: string }> = {
  osm: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
  },
};

/**
 * Interactive Leaflet map displaying monitored water bodies with support for
 * status-coded pins, a WQI-weighted heatmap overlay (`leaflet.heat`), and Esri satellite tiles.
 */
export default function LeafletWaterMap({
  waterBodies,
  selectedId,
  layerMode,
  onSelect,
}: LeafletWaterMapProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const tileLayerRef = React.useRef<L.TileLayer | null>(null);
  const markersGroupRef = React.useRef<L.LayerGroup | null>(null);
  const heatLayerRef = React.useRef<L.Layer | null>(null);

  // Initialize Leaflet map once
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [19.152, 72.912],
      zoom: 12,
      zoomControl: false,
    });

    L.control.zoom({ position: "topright" }).addTo(map);

    const tile = L.tileLayer(TILE_URLS.osm.url, {
      attribution: TILE_URLS.osm.attribution,
      maxZoom: 18,
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tile;
    markersGroupRef.current = markersGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersGroupRef.current = null;
      heatLayerRef.current = null;
    };
  }, []);

  // Update base tiles when switching Satellite vs Street
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const cfg = layerMode === "satellite" ? TILE_URLS.satellite : TILE_URLS.osm;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(map);
  }, [layerMode]);

  // Update markers & heatmap overlay
  React.useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();

    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    waterBodies.forEach((wb) => {
      const isSelected = wb.id === selectedId;
      const color =
        wb.status === "good"
          ? "#059669"
          : wb.status === "warning"
            ? "#A16207"
            : wb.status === "critical"
              ? "#B91C1C"
              : "#64748B";

      const readingText = wb.readings[0]
        ? `${wb.readings[0].value} ${wb.readings[0].unit}`
        : wb.satellite.waterExtentHa;

      const marker = L.circleMarker([wb.coordinates.lat, wb.coordinates.lng], {
        radius: isSelected ? 11 : 8,
        fillColor: color,
        color: "#FFFFFF",
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.95,
      });

      marker.bindTooltip(
        `${wb.name} · ${wb.status.toUpperCase()} · WQI ${wb.wqi}/100 · ${readingText}`,
        { direction: "top", offset: [0, -8] }
      );

      marker.on("click", () => onSelect?.(wb));
      marker.addTo(markersGroup);
    });

    if (layerMode === "heatmap") {
      let cancelled = false;
      const heatPoints: Array<[number, number, number]> = waterBodies.flatMap(
        (wb) => {
          const intensity = Math.max(0.25, Math.min(1, (100 - wb.wqi) / 60));
          return [
            [wb.coordinates.lat, wb.coordinates.lng, intensity],
            [wb.coordinates.lat + 0.004, wb.coordinates.lng - 0.004, intensity * 0.7],
            [wb.coordinates.lat - 0.003, wb.coordinates.lng + 0.005, intensity * 0.65],
          ];
        }
      );

      const addHeatLayer = async () => {
        const win = window as unknown as { L?: typeof L & { heatLayer?: typeof L.heatLayer } };
        if (!win.L) win.L = L;
        if (typeof L.heatLayer !== "function" && typeof win.L.heatLayer !== "function") {
          await import("leaflet.heat");
        }
        if (cancelled) return;
        const heatFn =
          typeof L.heatLayer === "function" ? L.heatLayer : win.L?.heatLayer;
        if (typeof heatFn !== "function") return;

        heatLayerRef.current = heatFn(heatPoints, {
          radius: 42,
          blur: 28,
          maxZoom: 15,
          gradient: {
            0.2: "#22C55E",
            0.55: "#EAB308",
            0.9: "#EF4444",
          },
        }).addTo(map);
      };

      void addHeatLayer();
      return () => {
        cancelled = true;
      };
    }
  }, [waterBodies, selectedId, layerMode, onSelect]);

  return <div ref={containerRef} className="h-full w-full min-h-[260px]" />;
}
