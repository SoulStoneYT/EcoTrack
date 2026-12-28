import { createClient } from "@/backend/supabase/server";

export interface SatelliteObservationItem {
  waterBodyId: string;
  waterBodyName: string;
  sourceType: string;
  lat: number;
  lng: number;
  wqi: number;
  sceneId: string;
  acquiredDate: string;
  acquiredLabel: string;
  waterExtentHa: string;
  cloudCoverPct: number;
  ndwiMean: number | null;
  ndtiMean: number | null;
  ndciMean: number | null;
  ndwiLayerUrl: string | null;
  ndtiLayerUrl: string | null;
  ndciLayerUrl: string | null;
  trueColorUrl: string | null;
}

export interface SatellitePassSummary {
  dateIso: string;
  dateLabel: string;
  cloudPct: number;
  observations: SatelliteObservationItem[];
}

function formatPassDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export interface SatelliteTrendPoint {
  acquiredAt: string;
  label: string;
  waterExtentHa: number;
  cloudCoverPct: number;
  ndwiMean: number | null;
  ndtiMean: number | null;
  ndciMean: number | null;
}

/** Returns chronologically ordered Sentinel-2 optical observations for a single water body. */
export async function listSatelliteSeriesByWaterBody(
  waterBodyId: string
): Promise<SatelliteTrendPoint[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("satellite_observations")
    .select(
      "acquired_at, water_extent_ha, cloud_cover_pct, ndwi_mean, ndti_mean, ndci_mean"
    )
    .eq("water_body_id", waterBodyId)
    .order("acquired_at", { ascending: true })
    .limit(50);

  if (error || !data) return [];

  // Deduplicate by date (keep latest row if multiple scenes share the same day)
  const byDate = new Map<string, SatelliteTrendPoint>();
  for (const row of data) {
    byDate.set(row.acquired_at, {
      acquiredAt: row.acquired_at,
      label: formatPassDate(row.acquired_at).replace(/\s+\d{4}$/, ""),
      waterExtentHa: Number(row.water_extent_ha),
      cloudCoverPct: Math.round(Number(row.cloud_cover_pct)),
      ndwiMean: row.ndwi_mean !== null ? Number(row.ndwi_mean) : null,
      ndtiMean: row.ndti_mean !== null ? Number(row.ndti_mean) : null,
      ndciMean: row.ndci_mean !== null ? Number(row.ndci_mean) : null,
    });
  }

  return Array.from(byDate.values());
}

export async function listSatellitePasses(): Promise<SatellitePassSummary[]> {
  const supabase = await createClient();

  const [{ data: obs, error }, { data: wbs }] = await Promise.all([
    supabase
      .from("satellite_observations")
      .select(
        "water_body_id, scene_id, acquired_at, water_extent_ha, cloud_cover_pct, ndwi_mean, ndti_mean, ndci_mean, ndwi_layer_url, ndti_layer_url, ndci_layer_url, true_color_url"
      )
      .order("acquired_at", { ascending: false }),
    supabase
      .from("water_bodies")
      .select("id, name, wqi, lat, lng, source_type")
      .order("created_at", { ascending: true }),
  ]);

  if (error || !obs) return [];

  const wbMap = new Map<
    string,
    { name: string; wqi: number; lat: number; lng: number; sourceType: string }
  >();
  for (const wb of wbs ?? []) {
    wbMap.set(wb.id, {
      name: wb.name,
      wqi: wb.wqi,
      lat: Number(wb.lat),
      lng: Number(wb.lng),
      sourceType: wb.source_type,
    });
  }

  const byDate = new Map<string, SatellitePassSummary>();
  const latestByWb = new Map<string, SatelliteObservationItem>();

  for (const row of obs) {
    const wb = wbMap.get(row.water_body_id);
    if (!wb) continue;

    const item: SatelliteObservationItem = {
      waterBodyId: row.water_body_id,
      waterBodyName: wb.name,
      sourceType: wb.sourceType,
      lat: wb.lat,
      lng: wb.lng,
      wqi: wb.wqi,
      sceneId: row.scene_id,
      acquiredDate: row.acquired_at,
      acquiredLabel: formatPassDate(row.acquired_at),
      waterExtentHa:
        Number(row.water_extent_ha) > 0
          ? `${Math.round(Number(row.water_extent_ha))} ha`
          : "Pending",
      cloudCoverPct: Math.round(Number(row.cloud_cover_pct)),
      ndwiMean: row.ndwi_mean !== null ? Number(row.ndwi_mean) : null,
      ndtiMean: row.ndti_mean !== null ? Number(row.ndti_mean) : null,
      ndciMean: row.ndci_mean !== null ? Number(row.ndci_mean) : null,
      ndwiLayerUrl: row.ndwi_layer_url,
      ndtiLayerUrl: row.ndti_layer_url,
      ndciLayerUrl: row.ndci_layer_url,
      trueColorUrl: row.true_color_url,
    };

    // Track the newest observation per lake (prefer rows that actually have rendered PNG overlays)
    const prevLatest = latestByWb.get(item.waterBodyId);
    if (!prevLatest) {
      latestByWb.set(item.waterBodyId, item);
    } else if (!prevLatest.ndwiLayerUrl && item.ndwiLayerUrl) {
      latestByWb.set(item.waterBodyId, item);
    }

    const key = row.acquired_at;
    let group = byDate.get(key);
    if (!group) {
      group = {
        dateIso: key,
        dateLabel: formatPassDate(key),
        cloudPct: Math.round(Number(row.cloud_cover_pct)),
        observations: [],
      };
      byDate.set(key, group);
    }
    // Deduplicate per lake inside the same pass date
    if (!group.observations.some((o) => o.waterBodyId === item.waterBodyId)) {
      group.observations.push(item);
    }
  }

  const latestItems = Array.from(latestByWb.values());
  const avgCloud =
    latestItems.length > 0
      ? Math.round(
          latestItems.reduce((sum, i) => sum + i.cloudCoverPct, 0) /
            latestItems.length
        )
      : 0;

  const passes: SatellitePassSummary[] = [];
  if (latestItems.length > 0) {
    passes.push({
      dateIso: "__latest__",
      dateLabel: `Latest (All ${latestItems.length})`,
      cloudPct: avgCloud,
      observations: latestItems,
    });
  }

  passes.push(...Array.from(byDate.values()));
  return passes;
}
