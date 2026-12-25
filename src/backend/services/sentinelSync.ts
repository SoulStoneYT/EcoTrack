import { createAdminClient } from "@/backend/supabase/admin";

const CDSE_TOKEN_URL =
  "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const CDSE_CATALOG_URL =
  "https://sh.dataspace.copernicus.eu/api/v1/catalog/1.0.0/search";
const CDSE_PROCESS_URL =
  "https://sh.dataspace.copernicus.eu/api/v1/process";
const CDSE_STATS_URL =
  "https://sh.dataspace.copernicus.eu/api/v1/statistics";

type LayerKey = "ndwi" | "ndti" | "ndci" | "true_color";

const EVALSCRIPTS: Record<LayerKey, string> = {
  ndwi: `//VERSION=3
function setup() {
  return { input: ["B03", "B08", "dataMask"], output: { bands: 4 } };
}
function evaluatePixel(s) {
  let v = (s.B03 - s.B08) / (s.B03 + s.B08 + 0.0001);
  if (v > 0.2) return [0.01, 0.52, 0.78, s.dataMask];
  if (v > 0.0) return [0.49, 0.83, 0.99, s.dataMask];
  return [0.89, 0.91, 0.94, s.dataMask];
}`,
  ndti: `//VERSION=3
function setup() {
  return { input: ["B03", "B04", "dataMask"], output: { bands: 4 } };
}
function evaluatePixel(s) {
  let v = (s.B04 - s.B03) / (s.B04 + s.B03 + 0.0001);
  if (v > 0.2) return [0.71, 0.33, 0.04, s.dataMask];
  if (v > 0.0) return [0.98, 0.80, 0.08, s.dataMask];
  return [0.22, 0.74, 0.97, s.dataMask];
}`,
  ndci: `//VERSION=3
function setup() {
  return { input: ["B04", "B05", "dataMask"], output: { bands: 4 } };
}
function evaluatePixel(s) {
  let v = (s.B05 - s.B04) / (s.B05 + s.B04 + 0.0001);
  if (v > 0.15) return [0.92, 0.70, 0.03, s.dataMask];
  if (v > 0.0) return [0.13, 0.77, 0.37, s.dataMask];
  return [0.05, 0.65, 0.91, s.dataMask];
}`,
  true_color: `//VERSION=3
function setup() {
  return { input: ["B02", "B03", "B04", "dataMask"], output: { bands: 4 } };
}
function evaluatePixel(s) {
  return [2.5 * s.B04, 2.5 * s.B03, 2.5 * s.B02, s.dataMask];
}`,
};

const STATS_EVALSCRIPT = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B03", "B04", "B05", "B08", "dataMask"] }],
    output: [
      { id: "indices", bands: 4, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s) {
  let ndwi = (s.B03 - s.B08) / (s.B03 + s.B08 + 0.0001);
  let ndti = (s.B04 - s.B03) / (s.B04 + s.B03 + 0.0001);
  let ndci = (s.B05 - s.B04) / (s.B05 + s.B04 + 0.0001);
  let isWater = ndwi > 0.05 ? 1.0 : 0.0;
  return {
    indices: [ndwi, ndti, ndci, isWater],
    dataMask: [s.dataMask]
  };
}`;

function getBboxAndAreaHa(lat: number, lng: number, type?: string): {
  bbox: [number, number, number, number];
  areaHa: number;
} {
  // Use a tighter frame for urban lakes so neighboring lakes (Powai/Vihar/Tulsi) don't overlap heavily
  const isLarge = type === "Reservoir" || type === "River";
  const dLng = isLarge ? 0.025 : 0.014;
  const dLat = isLarge ? 0.02 : 0.011;
  const bbox: [number, number, number, number] = [
    lng - dLng,
    lat - dLat,
    lng + dLng,
    lat + dLat,
  ];
  const latKm = dLat * 2 * 111.32;
  const lngKm = dLng * 2 * 111.32 * Math.cos((lat * Math.PI) / 180);
  const areaHa = latKm * lngKm * 100;
  return { bbox, areaHa };
}

async function fetchCdseToken(clientId: string, clientSecret: string): Promise<string> {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch(CDSE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    throw new Error(`CDSE OAuth failed (${res.status}). Check CDSE_CLIENT_ID / CDSE_CLIENT_SECRET.`);
  }

  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

interface CatalogScene {
  id: string;
  acquiredIso: string;
  acquiredDate: string;
  cloudCover: number;
}

async function findLatestScene(
  token: string,
  bbox: [number, number, number, number]
): Promise<CatalogScene | null> {
  const to = new Date();
  const from = new Date(to.getTime() - 45 * 24 * 60 * 60 * 1000);

  const res = await fetch(CDSE_CATALOG_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      collections: ["sentinel-2-l2a"],
      datetime: `${from.toISOString()}/${to.toISOString()}`,
      bbox,
      limit: 12,
      filter: "eo:cloud_cover < 50",
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    features?: {
      id: string;
      properties: { datetime: string; "eo:cloud_cover"?: number };
    }[];
  };

  const features = data.features ?? [];
  if (features.length === 0) return null;

  // Prefer scenes with < 20% cloud cover; pick the lowest-cloud recent pass
  const sorted = [...features].sort((a, b) => {
    const ca = a.properties["eo:cloud_cover"] ?? 100;
    const cb = b.properties["eo:cloud_cover"] ?? 100;
    const aClear = ca < 20 ? 0 : 1;
    const bClear = cb < 20 ? 0 : 1;
    if (aClear !== bClear) return aClear - bClear;
    if (aClear === 0) {
      // Among clear scenes, pick the newest date
      return b.properties.datetime.localeCompare(a.properties.datetime);
    }
    return ca - cb;
  });

  const feat = sorted[0];
  const acquiredIso = feat.properties.datetime;
  return {
    id: feat.id,
    acquiredIso,
    acquiredDate: acquiredIso.slice(0, 10),
    cloudCover: Number((feat.properties["eo:cloud_cover"] ?? 0).toFixed(1)),
  };
}

async function computeSceneStats(
  token: string,
  bbox: [number, number, number, number],
  bboxAreaHa: number,
  acquiredDate: string
): Promise<{
  waterExtentHa: number;
  ndwiMean: number | null;
  ndtiMean: number | null;
  ndciMean: number | null;
}> {
  try {
    const res = await fetch(CDSE_STATS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: {
          bounds: { bbox },
          data: [
            {
              type: "sentinel-2-l2a",
              dataFilter: {
                maxCloudCoverage: 60,
              },
            },
          ],
        },
        aggregation: {
          timeRange: {
            from: `${acquiredDate}T00:00:00Z`,
            to: `${acquiredDate}T23:59:59Z`,
          },
          aggregationInterval: { of: "P1D" },
          evalscript: STATS_EVALSCRIPT,
          resx: 20,
          resy: 20,
        },
      }),
    });

    if (!res.ok) {
      return { waterExtentHa: 0, ndwiMean: null, ndtiMean: null, ndciMean: null };
    }

    const json = (await res.json()) as {
      data?: Array<{
        outputs?: {
          indices?: {
            bands?: Record<string, { stats?: { mean?: number } }>;
          };
        };
      }>;
    };

    const bands = json.data?.[0]?.outputs?.indices?.bands;
    const ndwi = bands?.B0?.stats?.mean;
    const ndti = bands?.B1?.stats?.mean;
    const ndci = bands?.B2?.stats?.mean;
    const waterFrac = bands?.B3?.stats?.mean;

    const toNum = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v) ? Number(v.toFixed(3)) : null;

    const waterExtentHa =
      typeof waterFrac === "number" && Number.isFinite(waterFrac) && waterFrac > 0
        ? Number((waterFrac * bboxAreaHa).toFixed(1))
        : 0;

    return {
      waterExtentHa,
      ndwiMean: toNum(ndwi),
      ndtiMean: toNum(ndti),
      ndciMean: toNum(ndci),
    };
  } catch {
    return { waterExtentHa: 0, ndwiMean: null, ndtiMean: null, ndciMean: null };
  }
}

async function renderLayerPng(
  token: string,
  bbox: [number, number, number, number],
  acquiredDate: string,
  layer: LayerKey
): Promise<Buffer> {
  const res = await fetch(CDSE_PROCESS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "image/png",
    },
    body: JSON.stringify({
      input: {
        bounds: { bbox },
        data: [
          {
            type: "sentinel-2-l2a",
            dataFilter: {
              timeRange: {
                from: `${acquiredDate}T00:00:00Z`,
                to: `${acquiredDate}T23:59:59Z`,
              },
              maxCloudCoverage: 60,
            },
          },
        ],
      },
      output: {
        width: 512,
        height: 320,
        responses: [{ identifier: "default", format: { type: "image/png" } }],
      },
      evalscript: EVALSCRIPTS[layer],
    }),
  });

  if (!res.ok) {
    throw new Error(`CDSE Process API (${layer}) failed: HTTP ${res.status}`);
  }

  return Buffer.from(await res.arrayBuffer());
}

export async function syncSentinel2Scenes(actorLabel = "cron") {
  const clientId = process.env.CDSE_CLIENT_ID;
  const clientSecret = process.env.CDSE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return {
      ok: false as const,
      status: 503,
      error:
        "Missing CDSE_CLIENT_ID / CDSE_CLIENT_SECRET in environment. Register free OAuth client credentials at Copernicus Data Space Ecosystem.",
    };
  }

  const token = await fetchCdseToken(clientId, clientSecret);
  const supabase = createAdminClient();

  const { data: waterBodies, error } = await supabase
    .from("water_bodies")
    .select("id, name, type, lat, lng");

  if (error || !waterBodies) {
    return { ok: false as const, status: 500, error: error?.message ?? "No water bodies found." };
  }

  const synced: { waterBodyId: string; sceneId: string; date: string; waterExtentHa: number }[] = [];
  const skipped: { waterBodyId: string; reason: string }[] = [];

  for (const wb of waterBodies) {
    const { bbox, areaHa } = getBboxAndAreaHa(wb.lat, wb.lng, wb.type);

    const scene = await findLatestScene(token, bbox);
    if (!scene) {
      skipped.push({ waterBodyId: wb.id, reason: "No low-cloud scene found in last 45d." });
      continue;
    }

    const [stats, ...pngs] = await Promise.all([
      computeSceneStats(token, bbox, areaHa, scene.acquiredDate),
      renderLayerPng(token, bbox, scene.acquiredDate, "ndwi"),
      renderLayerPng(token, bbox, scene.acquiredDate, "ndti"),
      renderLayerPng(token, bbox, scene.acquiredDate, "ndci"),
      renderLayerPng(token, bbox, scene.acquiredDate, "true_color"),
    ]);

    const layerKeys: LayerKey[] = ["ndwi", "ndti", "ndci", "true_color"];
    const layerUrls: Record<LayerKey, string> = {
      ndwi: "",
      ndti: "",
      ndci: "",
      true_color: "",
    };

    for (let i = 0; i < layerKeys.length; i++) {
      const layer = layerKeys[i];
      const storagePath = `${wb.id}/${scene.acquiredDate}/${layer}.png`;

      const { error: uploadErr } = await supabase.storage
        .from("satellite-overlays")
        .upload(storagePath, pngs[i], {
          contentType: "image/png",
          upsert: true,
          cacheControl: "86400",
        });

      if (uploadErr) {
        throw new Error(`Storage upload failed (${storagePath}): ${uploadErr.message}`);
      }

      const { data: pub } = supabase.storage
        .from("satellite-overlays")
        .getPublicUrl(storagePath);
      layerUrls[layer] = pub.publicUrl;
    }

    await supabase.from("satellite_observations").upsert(
      {
        water_body_id: wb.id,
        scene_id: scene.id,
        acquired_at: scene.acquiredDate,
        water_extent_ha: stats.waterExtentHa,
        cloud_cover_pct: scene.cloudCover,
        ndwi_mean: stats.ndwiMean,
        ndti_mean: stats.ndtiMean,
        ndci_mean: stats.ndciMean,
        ndwi_layer_url: layerUrls.ndwi,
        ndti_layer_url: layerUrls.ndti,
        ndci_layer_url: layerUrls.ndci,
        true_color_url: layerUrls.true_color,
      },
      { onConflict: "water_body_id,acquired_at,scene_id" }
    );

    synced.push({
      waterBodyId: wb.id,
      sceneId: scene.id,
      date: scene.acquiredDate,
      waterExtentHa: stats.waterExtentHa,
    });
  }

  await supabase.from("audit_events").insert({
    event: `Sentinel-2 sync completed (${synced.length} synced)`,
    target: "satellite-overlays",
    actor: actorLabel,
    severity: synced.length > 0 ? "good" : "info",
  });

  return { ok: true as const, status: 200, synced, skipped };
}
