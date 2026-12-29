import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

/** GET /api/follows — Lists the signed-in user's followed water bodies. */
export async function GET() {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("followed_water_bodies")
    .select(
      "water_body_id, email_alerts, in_site_alerts, telegram_alerts, digest_frequency, created_at"
    )
    .eq("user_id", gate.auth.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ items: data ?? [] });
}

/** POST /api/follows — Follow or update alert preferences for a water body. */
export async function POST(req: Request) {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      waterBodyId?: string;
      emailAlerts?: boolean;
      inSiteAlerts?: boolean;
      telegramAlerts?: boolean;
      digestFrequency?: "instant" | "daily";
    };

    if (!body.waterBodyId || typeof body.waterBodyId !== "string") {
      return NextResponse.json({ error: "waterBodyId is required" }, { status: 400 });
    }

    const digest = body.digestFrequency === "daily" ? "daily" : "instant";
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("followed_water_bodies")
      .upsert(
        {
          user_id: gate.auth.userId,
          water_body_id: body.waterBodyId,
          email_alerts: body.emailAlerts ?? true,
          in_site_alerts: body.inSiteAlerts ?? true,
          telegram_alerts: body.telegramAlerts ?? true,
          digest_frequency: digest,
        },
        { onConflict: "user_id,water_body_id" }
      )
      .select(
        "water_body_id, email_alerts, in_site_alerts, telegram_alerts, digest_frequency"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, item: data });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}

/** DELETE /api/follows?waterBodyId=... — Unfollow a water body. */
export async function DELETE(req: Request) {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const waterBodyId = searchParams.get("waterBodyId");
  if (!waterBodyId) {
    return NextResponse.json({ error: "waterBodyId is required" }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("followed_water_bodies")
    .delete()
    .eq("user_id", gate.auth.userId)
    .eq("water_body_id", waterBodyId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
