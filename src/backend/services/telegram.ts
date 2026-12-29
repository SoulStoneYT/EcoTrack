/**
 * Telegram Bot API helper for Phase 1 public/ops channel broadcasts.
 * Uses native `fetch` with HTML parse mode — no extra npm dependency required.
 * Never logs or exposes `TELEGRAM_BOT_TOKEN`.
 */

export interface TelegramSendResult {
  ok: boolean;
  skipped?: boolean;
  messageId?: number;
  error?: string;
}

export function escapeTelegramHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getBotToken(): string | null {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  return token || null;
}

export function getPublicChannelId(): string | null {
  const id = process.env.TELEGRAM_CHANNEL_ID?.trim();
  return id || null;
}

export function getOpsChannelId(): string | null {
  const id = process.env.TELEGRAM_OPS_CHANNEL_ID?.trim();
  return id || null;
}

export function isTelegramChannelConfigured(): boolean {
  return Boolean(getBotToken() && getPublicChannelId());
}

export function isTelegramOpsConfigured(): boolean {
  return Boolean(getBotToken() && getOpsChannelId());
}

/** Resolves the deployed EcoTrack base URL for deep links inside Telegram messages. */
export function getAppBaseUrl(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.ECOTRACK_BASE_URL?.trim() ||
    (process.env.VERCEL_URL?.trim()
      ? `https://${process.env.VERCEL_URL.trim()}`
      : "");

  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export async function sendTelegramMessage(params: {
  chatId: string;
  html: string;
  disableNotification?: boolean;
}): Promise<TelegramSendResult> {
  const token = getBotToken();
  if (!token || !params.chatId.trim()) {
    return { ok: false, skipped: true, error: "Telegram not configured." };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: params.chatId.trim(),
        text: params.html,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        disable_notification: Boolean(params.disableNotification),
      }),
      signal: AbortSignal.timeout(8000),
    });

    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
      result?: { message_id?: number };
    } | null;

    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        error: json?.description ?? `Telegram API returned HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      messageId: json.result?.message_id,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Telegram request failed.",
    };
  }
}

function formatWaterBodyLink(slug?: string): string | null {
  const baseUrl = getAppBaseUrl();
  if (!baseUrl) return null;
  const path = slug ? `/water-bodies/${encodeURIComponent(slug)}` : "/alerts";
  return `<a href="${escapeTelegramHtml(baseUrl + path)}">View live readings on EcoTrack</a>`;
}

/** Broadcasts a warning/critical water-quality alert to the public Telegram channel. */
export async function broadcastTelegramAlert(params: {
  waterBodyName: string;
  waterBodySlug?: string;
  severity: "warning" | "critical";
  title: string;
  body: string;
  wqi?: number;
  breachedParameters?: string[];
}): Promise<TelegramSendResult> {
  const channelId = getPublicChannelId();
  if (!channelId) {
    return { ok: false, skipped: true };
  }

  const badge =
    params.severity === "critical" ? "CRITICAL ALERT" : "WARNING ALERT";
  const indicator = params.severity === "critical" ? "🔴" : "🟠";

  const lines: string[] = [
    `${indicator} <b>${badge}</b> — ${escapeTelegramHtml(params.waterBodyName)}`,
    `<b>${escapeTelegramHtml(params.title)}</b>`,
  ];

  if (typeof params.wqi === "number" && Number.isFinite(params.wqi)) {
    lines.push(`WQI: <b>${Math.round(params.wqi)}/100</b>`);
  }
  if (params.breachedParameters && params.breachedParameters.length > 0) {
    lines.push(
      `Breached: ${escapeTelegramHtml(params.breachedParameters.join(", "))}`
    );
  }

  lines.push("", escapeTelegramHtml(params.body));

  const link = formatWaterBodyLink(params.waterBodySlug);
  if (link) lines.push("", link);

  return sendTelegramMessage({
    chatId: channelId,
    html: lines.join("\n"),
  });
}

/** Silently broadcasts a water-body recovery update to the public Telegram channel. */
export async function broadcastTelegramRecovery(params: {
  waterBodyName: string;
  waterBodySlug?: string;
  title: string;
  body: string;
  wqi?: number;
}): Promise<TelegramSendResult> {
  const channelId = getPublicChannelId();
  if (!channelId) {
    return { ok: false, skipped: true };
  }

  const lines: string[] = [
    `🟢 <b>RECOVERY</b> — ${escapeTelegramHtml(params.waterBodyName)}`,
    `<b>${escapeTelegramHtml(params.title)}</b>`,
  ];
  if (typeof params.wqi === "number" && Number.isFinite(params.wqi)) {
    lines.push(`WQI: <b>${Math.round(params.wqi)}/100</b>`);
  }
  lines.push("", escapeTelegramHtml(params.body));

  const link = formatWaterBodyLink(params.waterBodySlug);
  if (link) lines.push("", link);

  return sendTelegramMessage({
    chatId: channelId,
    html: lines.join("\n"),
    disableNotification: true,
  });
}

/** Broadcasts an admin-approved remediation plan advisory to the public Telegram channel. */
export async function broadcastTelegramPlanApproval(params: {
  waterBodyName: string;
  waterBodySlug?: string;
  planId: string;
  summary: string;
}): Promise<TelegramSendResult> {
  const channelId = getPublicChannelId();
  if (!channelId) {
    return { ok: false, skipped: true };
  }

  const lines: string[] = [
    `📋 <b>REMEDIATION PLAN APPROVED</b> — ${escapeTelegramHtml(params.waterBodyName)}`,
    `Plan ID: <code>${escapeTelegramHtml(params.planId)}</code>`,
  ];

  if (params.summary.trim()) {
    lines.push("", escapeTelegramHtml(params.summary.trim()));
  }

  const link = formatWaterBodyLink(params.waterBodySlug);
  if (link) lines.push("", link);

  return sendTelegramMessage({
    chatId: channelId,
    html: lines.join("\n"),
  });
}

/** Sends internal infrastructure alerts (e.g., offline ESP32 nodes) to the Ops Telegram channel. */
export async function notifyTelegramOps(params: {
  title: string;
  lines: string[];
  disableNotification?: boolean;
}): Promise<TelegramSendResult> {
  const opsChannelId = getOpsChannelId();
  if (!opsChannelId) {
    return { ok: false, skipped: true };
  }

  const baseUrl = getAppBaseUrl();
  const bodyLines = [
    `🛠 <b>${escapeTelegramHtml(params.title)}</b>`,
    ...params.lines.map((line) => escapeTelegramHtml(line)),
  ];
  if (baseUrl) {
    bodyLines.push(
      "",
      `<a href="${escapeTelegramHtml(baseUrl + "/admin/devices")}">Open Admin Devices</a>`
    );
  }

  return sendTelegramMessage({
    chatId: opsChannelId,
    html: bodyLines.join("\n"),
    disableNotification: params.disableNotification,
  });
}

export type TelegramBroadcastCategory =
  | "update"
  | "advisory"
  | "urgent"
  | "recovery"
  | "maintenance";

export type TelegramBroadcastTarget = "public" | "ops";

const BROADCAST_META: Record<
  TelegramBroadcastCategory,
  { icon: string; badge: string }
> = {
  update: { icon: "ℹ️", badge: "UPDATE" },
  advisory: { icon: "🟠", badge: "ADVISORY" },
  urgent: { icon: "🔴", badge: "URGENT ADVISORY" },
  recovery: { icon: "🟢", badge: "ALL CLEAR" },
  maintenance: { icon: "🛠", badge: "MAINTENANCE" },
};

function sanitizeHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Sends a manual Admin broadcast to the public or ops Telegram channel. */
export async function broadcastTelegramCustomMessage(params: {
  target: TelegramBroadcastTarget;
  category: TelegramBroadcastCategory;
  title: string;
  body: string;
  waterBodyName?: string;
  waterBodySlug?: string;
  customUrl?: string;
  customUrlLabel?: string;
  disableNotification?: boolean;
}): Promise<TelegramSendResult> {
  const chatId =
    params.target === "ops" ? getOpsChannelId() : getPublicChannelId();
  if (!chatId) {
    return {
      ok: false,
      skipped: true,
      error:
        params.target === "ops"
          ? "TELEGRAM_OPS_CHANNEL_ID is not configured."
          : "TELEGRAM_CHANNEL_ID is not configured.",
    };
  }

  const meta = BROADCAST_META[params.category] ?? BROADCAST_META.update;
  const heading = params.waterBodyName
    ? `${meta.icon} <b>${meta.badge}</b> — ${escapeTelegramHtml(params.waterBodyName)}`
    : `${meta.icon} <b>${meta.badge}</b>`;

  const lines: string[] = [
    heading,
    `<b>${escapeTelegramHtml(params.title.trim())}</b>`,
    "",
    escapeTelegramHtml(params.body.trim()),
  ];

  const safeCustomUrl = sanitizeHttpUrl(params.customUrl);
  if (safeCustomUrl) {
    const label = params.customUrlLabel?.trim() || "Read more on EcoTrack";
    lines.push(
      "",
      `<a href="${escapeTelegramHtml(safeCustomUrl)}">${escapeTelegramHtml(label)}</a>`
    );
  } else if (params.waterBodySlug) {
    const wbLink = formatWaterBodyLink(params.waterBodySlug);
    if (wbLink) lines.push("", wbLink);
  } else {
    const baseUrl = getAppBaseUrl();
    if (baseUrl) {
      lines.push(
        "",
        `<a href="${escapeTelegramHtml(baseUrl + "/alerts")}">Open EcoTrack Alerts</a>`
      );
    }
  }

  return sendTelegramMessage({
    chatId,
    html: lines.join("\n"),
    disableNotification: params.disableNotification,
  });
}

/** Deletes a previously sent bot message from a Telegram channel (Telegram enforces a 48h window). */
export async function deleteTelegramMessage(params: {
  target: TelegramBroadcastTarget;
  messageId: number;
}): Promise<TelegramSendResult> {
  const token = getBotToken();
  const chatId =
    params.target === "ops" ? getOpsChannelId() : getPublicChannelId();
  if (!token || !chatId) {
    return { ok: false, skipped: true, error: "Telegram not configured." };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/deleteMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId.trim(),
          message_id: params.messageId,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );

    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
    } | null;

    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        error: json?.description ?? `Telegram API returned HTTP ${res.status}`,
      };
    }

    return { ok: true, messageId: params.messageId };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Telegram delete failed.",
    };
  }
}
