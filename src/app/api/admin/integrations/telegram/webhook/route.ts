import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import {
  getAppBaseUrl,
  getBotUsername,
  getTelegramWebhookInfo,
  getWebhookSecret,
  setTelegramWebhook,
} from "@/backend/services/telegram";

/** GET /api/admin/integrations/telegram/webhook — Returns Telegram bot webhook status. */
export async function GET() {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const info = await getTelegramWebhookInfo();
  return NextResponse.json({
    ...info,
    botUsername: getBotUsername(),
    secretConfigured: Boolean(getWebhookSecret()),
    baseUrl: getAppBaseUrl(),
  });
}

/** POST /api/admin/integrations/telegram/webhook — Registers the webhook URL on Telegram Bot API. */
export async function POST() {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const secret = getWebhookSecret();
  if (!secret) {
    return NextResponse.json(
      { error: "TELEGRAM_WEBHOOK_SECRET is not configured." },
      { status: 400 }
    );
  }

  const baseUrl = getAppBaseUrl();
  if (!baseUrl || !baseUrl.startsWith("https://")) {
    return NextResponse.json(
      {
        error:
          "NEXT_PUBLIC_SITE_URL must be an HTTPS URL before registering a Telegram webhook.",
      },
      { status: 400 }
    );
  }

  const webhookUrl = `${baseUrl}/api/integrations/telegram/webhook`;
  const res = await setTelegramWebhook({ url: webhookUrl, secretToken: secret });
  if (!res.ok) {
    return NextResponse.json(
      { ok: false, error: res.error ?? "setWebhook failed." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, webhookUrl });
}
