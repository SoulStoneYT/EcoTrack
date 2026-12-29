import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

/** GET /api/preferences — Returns user's notification preferences and followed lakes. */
export async function GET() {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  const supabase = await createClient();
  const [{ data: prefs }, { data: follows }] = await Promise.all([
    supabase
      .from("notification_preferences")
      .select(
        "email_enabled, in_site_enabled, telegram_enabled, telegram_chat_id, telegram_username, telegram_linked_at, digest_frequency"
      )
      .eq("user_id", gate.auth.userId)
      .maybeSingle(),
    supabase
      .from("followed_water_bodies")
      .select(
        "water_body_id, email_alerts, in_site_alerts, telegram_alerts, digest_frequency"
      )
      .eq("user_id", gate.auth.userId),
  ]);

  return NextResponse.json({
    preferences: {
      email_enabled: prefs?.email_enabled ?? true,
      in_site_enabled: prefs?.in_site_enabled ?? true,
      telegram_enabled: prefs?.telegram_enabled ?? true,
      telegram_linked: Boolean(prefs?.telegram_chat_id),
      telegram_username: prefs?.telegram_username ?? null,
      telegram_linked_at: prefs?.telegram_linked_at ?? null,
      digest_frequency: prefs?.digest_frequency ?? "instant",
    },
    follows: follows ?? [],
  });
}

/** PATCH /api/preferences — Saves user's global notification preferences. */
export async function PATCH(req: Request) {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      emailEnabled?: boolean;
      inSiteEnabled?: boolean;
      telegramEnabled?: boolean;
      digestFrequency?: "instant" | "daily";
    };

    const digest = body.digestFrequency === "daily" ? "daily" : "instant";
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notification_preferences")
      .upsert(
        {
          user_id: gate.auth.userId,
          email_enabled: body.emailEnabled ?? true,
          in_site_enabled: body.inSiteEnabled ?? true,
          telegram_enabled: body.telegramEnabled ?? true,
          digest_frequency: digest,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      )
      .select(
        "email_enabled, in_site_enabled, telegram_enabled, digest_frequency"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, preferences: data });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
