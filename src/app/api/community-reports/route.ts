import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

const VALID_CATEGORIES = new Set([
  "Algae / Odor",
  "Foam / Discharge",
  "Dead fish",
  "Sensor damage",
]);

/** POST /api/community-reports — Submits a citizen observation with optional Supabase Storage photo URL. */
export async function POST(req: Request) {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      waterBodyId?: string | null;
      locationLabel?: string;
      category?: string;
      description?: string;
      photoUrl?: string | null;
    };

    const locationLabel = body.locationLabel?.trim();
    const description = body.description?.trim();
    const category = body.category?.trim() ?? "";

    if (!locationLabel) {
      return NextResponse.json({ error: "Location is required." }, { status: 400 });
    }
    if (!VALID_CATEGORIES.has(category)) {
      return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    }
    if (!description || description.length < 5) {
      return NextResponse.json(
        { error: "Please provide a brief description of what you observed." },
        { status: 400 }
      );
    }

    // Validate photo URL originates from our Supabase community-photos bucket when supplied
    let safePhotoUrl: string | null = null;
    if (body.photoUrl && typeof body.photoUrl === "string") {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
      const expectedPrefix = `${supabaseUrl}/storage/v1/object/public/community-photos/`;
      if (supabaseUrl && body.photoUrl.startsWith(expectedPrefix)) {
        safePhotoUrl = body.photoUrl;
      } else {
        return NextResponse.json(
          { error: "Invalid photo URL." },
          { status: 400 }
        );
      }
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("community_reports")
      .insert({
        water_body_id: body.waterBodyId || null,
        location_label: locationLabel.slice(0, 160),
        user_id: gate.auth.userId,
        category,
        description: description.slice(0, 2000),
        photo_url: safePhotoUrl,
        status: "pending",
      })
      .select("id, location_label, category, photo_url, status, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, report: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
