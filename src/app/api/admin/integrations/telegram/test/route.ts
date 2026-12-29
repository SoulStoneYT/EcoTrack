import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";
import {
  getOpsChannelId,
  getPublicChannelId,
  sendTelegramMessage,
} from "@/backend/services/telegram";

/**
 * POST /api/admin/integrations/telegram/test
 * Admin-only smoke test to verify `TELEGRAM_BOT_TOKEN` and channel permissions.
 * Body: `{ target?: "public" | "ops" }` (defaults to `"public"`).
 */
export async function POST(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json().catch(() => ({}))) as {
      target?: "public" | "ops";
    };
    const target = body.target === "ops" ? "ops" : "public";
    const chatId = target === "ops" ? getOpsChannelId() : getPublicChannelId();

    if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
      return NextResponse.json(
        { error: "TELEGRAM_BOT_TOKEN is not configured." },
        { status: 400 }
      );
    }

    if (!chatId) {
      return NextResponse.json(
        {
          error:
            target === "ops"
              ? "TELEGRAM_OPS_CHANNEL_ID is not configured."
              : "TELEGRAM_CHANNEL_ID is not configured.",
        },
        { status: 400 }
      );
    }

    const result = await sendTelegramMessage({
      chatId,
      html: [
        `✅ <b>EcoTrack Telegram Test (${target.toUpperCase()})</b>`,
        `Alert channel connection verified at ${new Date().toISOString()}.`,
      ].join("\n"),
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, target, error: result.error ?? "Failed to send message." },
        { status: 502 }
      );
    }

    const supabase = await createClient();
    await supabase.from("audit_events").insert({
      event: `Sent Telegram test message (${target})`,
      target: `telegram-${target}`,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: "info",
    });

    return NextResponse.json({
      ok: true,
      target,
      messageId: result.messageId ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
