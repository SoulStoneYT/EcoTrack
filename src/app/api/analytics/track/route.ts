import { NextResponse } from "next/server";
import { recordPageView, type TrackEventInput } from "@/backend/services/analytics";

/**
 * POST /api/analytics/track
 * Records a page view event with route, viewport category, and active theme.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<TrackEventInput>;
    if (!body.route || typeof body.route !== "string") {
      return NextResponse.json({ error: "Missing route" }, { status: 400 });
    }
    const result = recordPageView({
      route: body.route,
      viewport: body.viewport ?? "desktop",
      theme: body.theme ?? "light",
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
