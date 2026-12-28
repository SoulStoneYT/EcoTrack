import { NextResponse } from "next/server";
import { recordPageView, type TrackEventInput } from "@/backend/services/analytics";

/**
 * POST /api/analytics/track
 * Persists a privacy-first page view event into Supabase `public.page_views`.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<TrackEventInput>;
    if (!body.route || typeof body.route !== "string") {
      return NextResponse.json({ error: "Missing route" }, { status: 400 });
    }
    const result = await recordPageView({
      route: body.route,
      viewport: body.viewport ?? "desktop",
      theme: body.theme ?? "light",
      sessionHash: body.sessionHash ?? null,
      durationSec: body.durationSec ?? null,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
