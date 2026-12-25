import { NextResponse } from "next/server";
import {
  getWaterBodyBySlug,
  getWaterBodySeries,
} from "@/backend/services/waterBodies";

/** GET /api/water-bodies/[slug]?range=7d&from=&to= — Returns lake detail and time-bucketed sensor trends. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") ?? "7 d";
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;

  const waterBody = await getWaterBodyBySlug(slug);
  if (!waterBody) {
    return NextResponse.json({ error: "Water body not found" }, { status: 404 });
  }

  const series = await getWaterBodySeries(waterBody.id, range, from, to);
  return NextResponse.json({ waterBody, series, range });
}
