import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** POST /api/admin/water-bodies — Creates a new monitored water body and logs an audit event. */
export async function POST(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      name?: string;
      type?: "Lake" | "Reservoir" | "River" | "Pond";
      location?: string;
      sourceType?: "IoT + Satellite" | "IoT sensor" | "Satellite only";
      lat?: number;
      lng?: number;
      tdsMaxPpm?: number;
      turbidityMaxNtu?: number;
    };

    const name = body.name?.trim();
    const location = body.location?.trim();
    if (!name || !location) {
      return NextResponse.json(
        { error: "Name and location are required." },
        { status: 400 }
      );
    }

    const slug = slugify(name);
    const id = `wb-${slug}`;
    const type = body.type ?? "Lake";
    const sourceType = body.sourceType ?? "Satellite only";
    const lat = Number(body.lat);
    const lng = Number(body.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: "Valid numeric latitude and longitude are required." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("water_bodies")
      .insert({
        id,
        slug,
        name,
        type,
        location,
        source_type: sourceType,
        status: "nodata",
        freshness: "Current",
        wqi: 0,
        lat,
        lng,
        tds_max_ppm: Number.isFinite(Number(body.tdsMaxPpm)) ? Number(body.tdsMaxPpm) : 500,
        turbidity_max_ntu: Number.isFinite(Number(body.turbidityMaxNtu))
          ? Number(body.turbidityMaxNtu)
          : 5.0,
      })
      .select("id, slug, name, location")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await supabase.from("audit_events").insert({
      event: `Water body added (${name})`,
      target: id,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: "info",
    });

    return NextResponse.json({ ok: true, waterBody: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

/** DELETE /api/admin/water-bodies?id=... — Removes a monitored water body. */
export async function DELETE(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Water body id is required." }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase.from("water_bodies").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("audit_events").insert({
    event: `Water body deleted (${id})`,
    target: id,
    actor: gate.auth.email || "Admin",
    actor_id: gate.auth.userId,
    severity: "warning",
  });

  return NextResponse.json({ ok: true });
}
