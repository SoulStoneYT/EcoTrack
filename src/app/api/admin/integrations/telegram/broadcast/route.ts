import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";
import {
  broadcastTelegramCustomMessage,
  deleteTelegramMessage,
  getPublicChannelId,
  isTelegramChannelConfigured,
  isTelegramOpsConfigured,
  type TelegramBroadcastCategory,
  type TelegramBroadcastTarget,
} from "@/backend/services/telegram";

const VALID_CATEGORIES = new Set<TelegramBroadcastCategory>([
  "update",
  "advisory",
  "urgent",
  "recovery",
  "maintenance",
]);

const SEVERITY_FOR_CATEGORY: Record<
  TelegramBroadcastCategory,
  "good" | "warning" | "critical" | "info"
> = {
  update: "info",
  advisory: "warning",
  urgent: "critical",
  recovery: "good",
  maintenance: "info",
};

export interface BroadcastHistoryItem {
  id: string;
  title: string;
  category: string;
  target: TelegramBroadcastTarget;
  messageId: number | null;
  actor: string;
  severity: "good" | "warning" | "critical" | "info";
  createdAt: string;
  deleted: boolean;
  canDelete: boolean;
}

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

function parseHistoryRows(
  rows: Array<{
    id: number;
    event: string;
    target: string;
    actor: string;
    severity: string;
    created_at: string;
  }>
): BroadcastHistoryItem[] {
  const deletedKeys = new Set<string>();
  for (const row of rows) {
    const delMatch = row.target.match(/^telegram-deleted-(public|ops):(\d+)$/);
    if (delMatch) {
      deletedKeys.add(`${delMatch[1]}:${delMatch[2]}`);
    }
  }

  const now = Date.now();
  const items: BroadcastHistoryItem[] = [];

  for (const row of rows) {
    const sentMatch = row.target.match(/^telegram-(public|ops)(?::(\d+))?$/);
    if (!sentMatch) continue;
    if (!row.event.startsWith("Telegram broadcast sent")) continue;

    const target = sentMatch[1] as TelegramBroadcastTarget;
    const messageId = sentMatch[2] ? Number(sentMatch[2]) : null;
    const deleted = messageId !== null && deletedKeys.has(`${target}:${messageId}`);
    const createdMs = new Date(row.created_at).getTime();
    const canDelete =
      !deleted &&
      messageId !== null &&
      Number.isFinite(createdMs) &&
      now - createdMs < FORTY_EIGHT_HOURS_MS;

    // Event format: "Telegram broadcast sent [CATEGORY]: <title>"
    const evtMatch = row.event.match(
      /^Telegram broadcast sent(?:\s+\[([A-Z]+)\])?:\s*(.+)$/
    );
    const category = evtMatch?.[1]?.toLowerCase() ?? "update";
    const title = evtMatch?.[2] ?? row.event;

    const sev =
      row.severity === "critical" ||
      row.severity === "warning" ||
      row.severity === "good"
        ? row.severity
        : "info";

    items.push({
      id: String(row.id),
      title,
      category,
      target,
      messageId,
      actor: row.actor,
      severity: sev,
      createdAt: row.created_at,
      deleted,
      canDelete,
    });
  }

  return items;
}

/** GET /api/admin/integrations/telegram/broadcast — Returns channel readiness & recent manual broadcasts. */
export async function GET() {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_events")
    .select("id, event, target, actor, severity, created_at")
    .like("target", "telegram-%")
    .order("created_at", { ascending: false })
    .limit(60);

  return NextResponse.json({
    publicConfigured: isTelegramChannelConfigured(),
    opsConfigured: isTelegramOpsConfigured(),
    publicChannelLabel: getPublicChannelId() ?? null,
    items: parseHistoryRows(data ?? []),
  });
}

/** POST /api/admin/integrations/telegram/broadcast — Sends a manual Admin broadcast to Telegram. */
export async function POST(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      target?: TelegramBroadcastTarget;
      category?: TelegramBroadcastCategory;
      title?: string;
      body?: string;
      waterBodyId?: string | null;
      customUrl?: string | null;
      disableNotification?: boolean;
    };

    const target: TelegramBroadcastTarget =
      body.target === "ops" ? "ops" : "public";
    const category: TelegramBroadcastCategory =
      body.category && VALID_CATEGORIES.has(body.category)
        ? body.category
        : "update";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const messageBody = typeof body.body === "string" ? body.body.trim() : "";
    const customUrl =
      typeof body.customUrl === "string" ? body.customUrl.trim() : "";

    if (!title || title.length > 120) {
      return NextResponse.json(
        { error: "Title is required and must be 120 characters or fewer." },
        { status: 400 }
      );
    }
    if (!messageBody || messageBody.length > 2000) {
      return NextResponse.json(
        { error: "Message is required and must be 2,000 characters or fewer." },
        { status: 400 }
      );
    }
    if (customUrl) {
      try {
        const parsed = new URL(customUrl);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          return NextResponse.json(
            { error: "Link URL must start with https:// or http://." },
            { status: 400 }
          );
        }
      } catch {
        return NextResponse.json(
          { error: "Please enter a valid URL starting with https:// or http://." },
          { status: 400 }
        );
      }
    }

    const supabase = await createClient();

    // Anti-double-click guard: prevent identical broadcast within 60 seconds
    const sinceIso = new Date(Date.now() - 60 * 1000).toISOString();
    const expectedEvent = `Telegram broadcast sent [${category.toUpperCase()}]: ${title}`;
    const { data: recentDup } = await supabase
      .from("audit_events")
      .select("id")
      .eq("event", expectedEvent)
      .like("target", `telegram-${target}%`)
      .gte("created_at", sinceIso)
      .limit(1);

    if (recentDup && recentDup.length > 0) {
      return NextResponse.json(
        { error: "This exact broadcast was just sent less than a minute ago." },
        { status: 429 }
      );
    }

    let waterBodyName: string | undefined;
    let waterBodySlug: string | undefined;
    if (body.waterBodyId && typeof body.waterBodyId === "string") {
      const { data: wb } = await supabase
        .from("water_bodies")
        .select("name, slug")
        .eq("id", body.waterBodyId)
        .maybeSingle();
      if (wb) {
        waterBodyName = wb.name;
        waterBodySlug = wb.slug;
      }
    }

    const sendRes = await broadcastTelegramCustomMessage({
      target,
      category,
      title,
      body: messageBody,
      waterBodyName,
      waterBodySlug,
      customUrl: customUrl || undefined,
      disableNotification: Boolean(body.disableNotification),
    });

    if (!sendRes.ok) {
      return NextResponse.json(
        { ok: false, error: sendRes.error ?? "Failed to send Telegram broadcast." },
        { status: sendRes.skipped ? 400 : 502 }
      );
    }

    const auditTarget = sendRes.messageId
      ? `telegram-${target}:${sendRes.messageId}`
      : `telegram-${target}`;

    await supabase.from("audit_events").insert({
      event: expectedEvent,
      target: auditTarget,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: SEVERITY_FOR_CATEGORY[category],
    });

    return NextResponse.json({
      ok: true,
      target,
      messageId: sendRes.messageId ?? null,
      sentAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

/** DELETE /api/admin/integrations/telegram/broadcast — Retracts a recent broadcast from Telegram (48h Bot API limit). */
export async function DELETE(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      target?: TelegramBroadcastTarget;
      messageId?: number;
      title?: string;
    };
    const target: TelegramBroadcastTarget =
      body.target === "ops" ? "ops" : "public";
    const messageId = Number(body.messageId);

    if (!Number.isInteger(messageId) || messageId <= 0) {
      return NextResponse.json(
        { error: "Valid messageId is required." },
        { status: 400 }
      );
    }

    const delRes = await deleteTelegramMessage({ target, messageId });
    if (!delRes.ok) {
      return NextResponse.json(
        { ok: false, error: delRes.error ?? "Could not delete Telegram message." },
        { status: 502 }
      );
    }

    const supabase = await createClient();
    await supabase.from("audit_events").insert({
      event: `Telegram broadcast deleted: ${body.title?.trim() || `#${messageId}`}`,
      target: `telegram-deleted-${target}:${messageId}`,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: "info",
    });

    return NextResponse.json({ ok: true, target, messageId });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
