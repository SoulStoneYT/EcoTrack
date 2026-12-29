import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createAdminClient } from "@/backend/supabase/admin";
import { createClient } from "@/backend/supabase/server";
import {
  getBotUsername,
  hashTelegramLinkToken,
} from "@/backend/services/telegram";

const TOKEN_TTL_MS = 10 * 60 * 1000;

/** GET /api/integrations/telegram/link — Returns the signed-in user's Telegram bot link status. */
export async function GET() {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  const botUsername = getBotUsername();
  const botConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() && botUsername
  );

  const supabase = await createClient();
  const { data } = await supabase
    .from("notification_preferences")
    .select(
      "telegram_enabled, telegram_chat_id, telegram_username, telegram_linked_at"
    )
    .eq("user_id", gate.auth.userId)
    .maybeSingle();

  return NextResponse.json({
    botConfigured,
    botUsername,
    linked: Boolean(data?.telegram_chat_id),
    enabled: data?.telegram_enabled ?? true,
    username: data?.telegram_username ?? null,
    linkedAt: data?.telegram_linked_at ?? null,
  });
}

/** POST /api/integrations/telegram/link — Generates a 10-minute one-time deep link for `/start <token>`. */
export async function POST() {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  const botUsername = getBotUsername();
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim() || !botUsername) {
    return NextResponse.json(
      {
        error:
          "Telegram bot is not configured yet (set TELEGRAM_BOT_TOKEN and TELEGRAM_BOT_USERNAME).",
      },
      { status: 503 }
    );
  }

  try {
    const rawToken = crypto.randomBytes(18).toString("base64url");
    const tokenHash = hashTelegramLinkToken(rawToken);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();

    const admin = createAdminClient();
    const privateDb = admin.schema("private");

    // Clean up stale tokens & any prior unused token for this user
    await Promise.all([
      privateDb
        .from("telegram_link_tokens")
        .delete()
        .eq("user_id", gate.auth.userId),
      privateDb
        .from("telegram_link_tokens")
        .delete()
        .lt("expires_at", new Date().toISOString()),
    ]);

    const { error } = await privateDb.from("telegram_link_tokens").insert({
      token_hash: tokenHash,
      user_id: gate.auth.userId,
      expires_at: expiresAt,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      botUsername,
      deepLink: `https://t.me/${botUsername}?start=${rawToken}`,
      expiresAt,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not create Telegram link token.",
      },
      { status: 500 }
    );
  }
}

/** DELETE /api/integrations/telegram/link — Unlinks the signed-in user's Telegram chat. */
export async function DELETE() {
  const gate = await requireRole(["Citizen", "Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  const supabase = await createClient();
  const { error } = await supabase
    .from("notification_preferences")
    .update({
      telegram_chat_id: null,
      telegram_username: null,
      telegram_linked_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", gate.auth.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  try {
    const admin = createAdminClient();
    await admin
      .schema("private")
      .from("telegram_link_tokens")
      .delete()
      .eq("user_id", gate.auth.userId);
  } catch {
    // Best effort cleanup
  }

  return NextResponse.json({ ok: true, linked: false });
}
