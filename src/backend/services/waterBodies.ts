import { createClient } from "@/backend/supabase/server";
import type {
  SourceType,
  WaterBody,
  WaterReading,
  WaterStatus,
} from "@/frontend/data/mock-ecotrack";
import { formatRelativeTime, formatShortDate } from "@/backend/utils/format";

export type SeriesRange = "24 h" | "7 d" | "30 d" | "6 mo" | "Custom";

export interface SeriesPoint {
  recordedAt: string;
  tds: number;
  turbidity: number;
  temperature: number;
}

interface WaterBodyRow {
  id: string;
  slug: string;
  name: string;
  type: "Lake" | "Reservoir" | "River" | "Pond";
  location: string;
  status: WaterStatus;
  source_type: SourceType;
  data_mode?: "hardware" | "simulated" | "satellite" | null;
  freshness: "Current" | "Stale" | "Offline";
  wqi: number;
  lat: number;
  lng: number;
  primary_node_id: string | null;
  updated_at: string;
}

interface ReadingRow {
  water_body_id: string;
  tds_ppm: number;
  turbidity_ntu: number;
  temp_c: number;
  calibration_status: "Calibrated" | "Calibration due";
  recorded_at: string;
}

interface SatelliteRow {
  water_body_id: string;
  acquired_at: string;
  water_extent_ha: number;
  cloud_cover_pct: number;
  ndwi_layer_url: string | null;
  ndci_layer_url: string | null;
  true_color_url: string | null;
}

function mapWaterBodyRow(
  row: WaterBodyRow,
  latestReading: ReadingRow | undefined,
  latestSat: SatelliteRow | undefined
): WaterBody {
  const updatedLabel = latestReading
    ? formatRelativeTime(latestReading.recorded_at)
    : latestSat
      ? formatShortDate(latestSat.acquired_at)
      : formatRelativeTime(row.updated_at);

  const readings: WaterReading[] = latestReading
    ? [
        {
          parameter: "TDS",
          value: String(Math.round(Number(latestReading.tds_ppm))),
          unit: "ppm",
          updatedAt: updatedLabel,
          calibrationStatus: latestReading.calibration_status,
        },
        {
          parameter: "Turbidity",
          value: Number(latestReading.turbidity_ntu).toFixed(1),
          unit: "NTU",
          updatedAt: updatedLabel,
          calibrationStatus: latestReading.calibration_status,
        },
        {
          parameter: "Temperature",
          value: Number(latestReading.temp_c).toFixed(1),
          unit: "°C",
          updatedAt: updatedLabel,
          calibrationStatus: latestReading.calibration_status,
        },
      ]
    : [];

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.type,
    location: row.location,
    status: row.status,
    sourceType: row.source_type,
    dataMode: row.data_mode ?? (row.source_type === "Satellite only" ? "satellite" : "simulated"),
    freshness: row.freshness,
    wqi: row.wqi,
    updatedAt: updatedLabel,
    nodeId: row.primary_node_id ?? undefined,
    readings,
    satellite: {
      acquiredAt: latestSat ? formatShortDate(latestSat.acquired_at) : "—",
      waterExtentHa: latestSat
        ? `${Number(latestSat.water_extent_ha).toFixed(0)} ha`
        : "—",
      cloudCoverPct: latestSat ? Math.round(Number(latestSat.cloud_cover_pct)) : 0,
      previewImageUrl: latestSat
        ? latestSat.true_color_url ||
          latestSat.ndci_layer_url ||
          latestSat.ndwi_layer_url ||
          null
        : null,
    },
    coordinates: { lat: row.lat, lng: row.lng },
  };
}

export async function listWaterBodies(filters?: {
  q?: string;
  status?: string;
  source?: string;
}): Promise<WaterBody[]> {
  const supabase = await createClient();

  let query = supabase
    .from("water_bodies")
    .select(
      "id, slug, name, type, location, status, source_type, data_mode, freshness, wqi, lat, lng, primary_node_id, updated_at"
    )
    .order("name", { ascending: true });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters?.source && filters.source !== "all") {
    if (filters.source === "iot") {
      query = query.neq("source_type", "Satellite only");
    } else {
      query = query.eq("source_type", filters.source);
    }
  }
  if (filters?.q?.trim()) {
    const term = filters.q.trim().replace(/[,%()]/g, "");
    query = query.or(`name.ilike.%${term}%,location.ilike.%${term}%`);
  }

  const { data: rows, error } = await query;
  if (error || !rows || rows.length === 0) return [];

  const ids = rows.map((r) => r.id);

  const [{ data: readings }, { data: sats }] = await Promise.all([
    supabase
      .from("sensor_readings")
      .select("water_body_id, tds_ppm, turbidity_ntu, temp_c, calibration_status, recorded_at")
      .in("water_body_id", ids)
      .eq("is_valid", true)
      .order("recorded_at", { ascending: false })
      .limit(ids.length * 4),
    supabase
      .from("satellite_observations")
      .select(
        "water_body_id, acquired_at, water_extent_ha, cloud_cover_pct, ndwi_layer_url, ndci_layer_url, true_color_url"
      )
      .in("water_body_id", ids)
      .order("acquired_at", { ascending: false })
      .limit(ids.length * 2),
  ]);

  const latestReadingMap = new Map<string, ReadingRow>();
  for (const r of (readings ?? []) as ReadingRow[]) {
    if (!latestReadingMap.has(r.water_body_id)) {
      latestReadingMap.set(r.water_body_id, r);
    }
  }

  const latestSatMap = new Map<string, SatelliteRow>();
  for (const s of (sats ?? []) as SatelliteRow[]) {
    if (!latestSatMap.has(s.water_body_id)) {
      latestSatMap.set(s.water_body_id, s);
    }
  }

  return (rows as WaterBodyRow[]).map((row) =>
    mapWaterBodyRow(row, latestReadingMap.get(row.id), latestSatMap.get(row.id))
  );
}

export async function getWaterBodyBySlug(slug: string): Promise<WaterBody | null> {
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("water_bodies")
    .select(
      "id, slug, name, type, location, status, source_type, data_mode, freshness, wqi, lat, lng, primary_node_id, updated_at"
    )
    .eq("slug", slug)
    .single();

  if (error || !row) return null;

  const [{ data: reading }, { data: sat }] = await Promise.all([
    supabase
      .from("sensor_readings")
      .select("water_body_id, tds_ppm, turbidity_ntu, temp_c, calibration_status, recorded_at")
      .eq("water_body_id", row.id)
      .eq("is_valid", true)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("satellite_observations")
      .select(
        "water_body_id, acquired_at, water_extent_ha, cloud_cover_pct, ndwi_layer_url, ndci_layer_url, true_color_url"
      )
      .eq("water_body_id", row.id)
      .order("acquired_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return mapWaterBodyRow(
    row as WaterBodyRow,
    (reading ?? undefined) as ReadingRow | undefined,
    (sat ?? undefined) as SatelliteRow | undefined
  );
}

function getSinceDate(range: string): Date {
  const now = Date.now();
  switch (range) {
    case "24 h":
    case "24h":
      return new Date(now - 24 * 60 * 60 * 1000);
    case "30 d":
    case "30d":
      return new Date(now - 30 * 24 * 60 * 60 * 1000);
    case "6 mo":
    case "6mo":
      return new Date(now - 180 * 24 * 60 * 60 * 1000);
    case "7 d":
    case "7d":
    default:
      return new Date(now - 7 * 24 * 60 * 60 * 1000);
  }
}

function matchesSeason(iso: string, season?: string): boolean {
  if (!season || season === "all") return true;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const m = d.getUTCMonth() + 1;
  if (season === "Monsoon") return m >= 6 && m <= 9;
  if (season === "Winter") return m >= 10 || m <= 2;
  if (season === "Summer") return m >= 3 && m <= 5;
  return true;
}

/**
 * Queries time-series readings for a water body and downsamples into ~20 buckets
 * so charts remain fast and readable across any time range or season.
 */
export async function getWaterBodySeries(
  waterBodyId: string,
  range = "7 d",
  fromIso?: string,
  toIso?: string,
  season?: string
): Promise<SeriesPoint[]> {
  const supabase = await createClient();

  // Fetch newest readings first so capping never silently drops the latest data
  const rowLimit = season && season !== "all" ? 2000 : 1000;
  let query = supabase
    .from("sensor_readings")
    .select("tds_ppm, turbidity_ntu, temp_c, recorded_at")
    .eq("water_body_id", waterBodyId)
    .eq("is_valid", true)
    .order("recorded_at", { ascending: false })
    .limit(rowLimit);

  if (fromIso) {
    const fromDate = new Date(fromIso);
    if (!Number.isNaN(fromDate.getTime())) {
      query = query.gte("recorded_at", fromDate.toISOString());
    }
  } else if (!season || season === "all") {
    query = query.gte("recorded_at", getSinceDate(range).toISOString());
  }

  if (toIso) {
    const toDate = new Date(toIso);
    if (!Number.isNaN(toDate.getTime())) {
      // Include the full end day when a YYYY-MM-DD date string is passed
      if (/^\d{4}-\d{2}-\d{2}$/.test(toIso)) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
      query = query.lte("recorded_at", toDate.toISOString());
    }
  }

  const { data: rawRows, error } = await query;
  if (error || !rawRows || rawRows.length === 0) return [];

  const chronologicalRows = [...rawRows].reverse();
  const rows =
    season && season !== "all"
      ? chronologicalRows.filter((r) => matchesSeason(r.recorded_at, season))
      : chronologicalRows;
  if (rows.length === 0) return [];

  const targetBuckets = 20;
  if (rows.length <= targetBuckets) {
    return rows.map((r) => ({
      recordedAt: r.recorded_at,
      tds: Number(r.tds_ppm),
      turbidity: Number(r.turbidity_ntu),
      temperature: Number(r.temp_c),
    }));
  }

  const bucketSize = Math.ceil(rows.length / targetBuckets);
  const bucketed: SeriesPoint[] = [];
  for (let i = 0; i < rows.length; i += bucketSize) {
    const slice = rows.slice(i, i + bucketSize);
    const len = slice.length;
    const tds = slice.reduce((acc, r) => acc + Number(r.tds_ppm), 0) / len;
    const turbidity =
      slice.reduce((acc, r) => acc + Number(r.turbidity_ntu), 0) / len;
    const temperature =
      slice.reduce((acc, r) => acc + Number(r.temp_c), 0) / len;
    bucketed.push({
      recordedAt: slice[len - 1].recorded_at,
      tds: Number(tds.toFixed(1)),
      turbidity: Number(turbidity.toFixed(2)),
      temperature: Number(temperature.toFixed(2)),
    });
  }

  return bucketed;
}
