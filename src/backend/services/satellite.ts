import { createClient } from "@/backend/supabase/server";

export interface SatellitePassSummary {
  dateIso: string;
  dateLabel: string;
  cloudPct: number;
  observations: {
    waterBodyId: string;
    waterBodyName: string;
    wqi: number;
    sceneId: string;
    waterExtentHa: string;
    cloudCoverPct: number;
    ndwiMean: number | null;
    ndtiMean: number | null;
    ndciMean: number | null;
    ndwiLayerUrl: string | null;
    ndtiLayerUrl: string | null;
    ndciLayerUrl: string | null;
    trueColorUrl: string | null;
  }[];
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

export async function listSatellitePasses(): Promise<SatellitePassSummary[]> {
  const supabase = await createClient();

  const [{ data: obs, error }, { data: wbs }] = await Promise.all([
    supabase
      .from("satellite_observations")
      .select(
        "water_body_id, scene_id, acquired_at, water_extent_ha, cloud_cover_pct, ndwi_mean, ndti_mean, ndci_mean, ndwi_layer_url, ndti_layer_url, ndci_layer_url, true_color_url"
      )
      .order("acquired_at", { ascending: false }),
    supabase.from("water_bodies").select("id, name, wqi"),
  ]);

  if (error || !obs) return [];

  const wbMap = new Map<string, { name: string; wqi: number }>();
  for (const wb of wbs ?? []) {
    wbMap.set(wb.id, { name: wb.name, wqi: wb.wqi });
  }

  const byDate = new Map<string, SatellitePassSummary>();
  for (const row of obs) {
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
    const wb = wbMap.get(row.water_body_id);
    group.observations.push({
      waterBodyId: row.water_body_id,
      waterBodyName: wb?.name ?? row.water_body_id,
      wqi: wb?.wqi ?? 0,
      sceneId: row.scene_id,
      waterExtentHa: `${Math.round(Number(row.water_extent_ha))} ha`,
      cloudCoverPct: Math.round(Number(row.cloud_cover_pct)),
      ndwiMean: row.ndwi_mean !== null ? Number(row.ndwi_mean) : null,
      ndtiMean: row.ndti_mean !== null ? Number(row.ndti_mean) : null,
      ndciMean: row.ndci_mean !== null ? Number(row.ndci_mean) : null,
      ndwiLayerUrl: row.ndwi_layer_url,
      ndtiLayerUrl: row.ndti_layer_url,
      ndciLayerUrl: row.ndci_layer_url,
      trueColorUrl: row.true_color_url,
    });
  }

  return Array.from(byDate.values());
}
