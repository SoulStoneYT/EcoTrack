import { NextResponse } from "next/server";
import {
  getWaterBodyBySlug,
  getWaterBodySeries,
} from "@/backend/services/waterBodies";
import { listSatelliteSeriesByWaterBody } from "@/backend/services/satellite";

/** GET /api/water-bodies/[slug]?range=7d&from=&to=&season= — Returns lake detail, sensor trends, and Sentinel-2 optical series. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") ?? "7 d";
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const season = searchParams.get("season") ?? undefined;

  const waterBody = await getWaterBodyBySlug(slug);
  if (!waterBody) {
    return NextResponse.json({ error: "Water body not found" }, { status: 404 });
  }

  const [series, satelliteSeries] = await Promise.all([
    getWaterBodySeries(waterBody.id, range, from, to, season),
    listSatelliteSeriesByWaterBody(waterBody.id),
  ]);
  return NextResponse.json({ waterBody, series, satelliteSeries, range, season });
}
