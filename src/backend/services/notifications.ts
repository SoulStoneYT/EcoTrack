import { createAdminClient } from "@/backend/supabase/admin";
import {
  broadcastTelegramAlert,
  broadcastTelegramPlanApproval,
  broadcastTelegramRecovery,
} from "@/backend/services/telegram";

/**
 * Follower & channel notification dispatch powered by Supabase + Resend + Telegram Bot API.
 * Checks BOTH per-lake `followed_water_bodies` settings AND global
 * `notification_preferences.email_enabled` / `digest_frequency`.
 */

const DEFAULT_ALERT_COOLDOWN_MINUTES = 30;

function getAlertCooldownMinutes(): number {
  const raw = process.env.ALERT_NOTIFY_COOLDOWN_MINUTES?.trim();
  if (!raw) return DEFAULT_ALERT_COOLDOWN_MINUTES;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_ALERT_COOLDOWN_MINUTES;
  }
  return parsed;
}

/**
 * Serverless-safe alert cooldown backed by `public.alerts`.
 * Suppresses duplicate warning/critical notifications for the same water body within
 * the cooldown window, except when severity escalates from warning -> critical.
 */
async function shouldDispatchAlertNotification(params: {
  waterBodyId: string;
  currentAlertId: string;
  severity: "warning" | "critical";
}): Promise<boolean> {
  const cooldownMinutes = getAlertCooldownMinutes();
  if (cooldownMinutes === 0) return true;

  const supabase = createAdminClient();
  const sinceIso = new Date(Date.now() - cooldownMinutes * 60 * 1000).toISOString();

  const { data: recent, error } = await supabase
    .from("alerts")
    .select("severity")
    .eq("water_body_id", params.waterBodyId)
    .neq("id", params.currentAlertId)
    .in("severity", ["warning", "critical"])
    .gte("created_at", sinceIso)
    .limit(20);

  if (error || !recent || recent.length === 0) return true;

  if (params.severity === "critical") {
    const alreadySentCritical = recent.some((a) => a.severity === "critical");
    return !alreadySentCritical;
  }

  return false;
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) return false;

  const fromAddress =
    process.env.RESEND_FROM_EMAIL?.trim() || "EcoTrack <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.to],
        subject: params.subject,
        text: params.text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

interface ResolvedRecipient {
  userId: string;
  email: string;
  digestFrequency: "instant" | "daily";
}

async function resolveWaterBodyRecipients(
  waterBodyId: string,
  mode: "instant" | "all"
): Promise<{ totalFollowers: number; emailRecipients: ResolvedRecipient[] }> {
  const supabase = createAdminClient();

  const { data: follows } = await supabase
    .from("followed_water_bodies")
    .select("user_id, email_alerts, in_site_alerts, digest_frequency")
    .eq("water_body_id", waterBodyId);

  const rows = follows ?? [];
  if (rows.length === 0) {
    return { totalFollowers: 0, emailRecipients: [] };
  }

  const userIds = rows.map((f) => f.user_id);

  const [{ data: prefs }, { data: profiles }] = await Promise.all([
    supabase
      .from("notification_preferences")
      .select("user_id, email_enabled, digest_frequency")
      .in("user_id", userIds),
    supabase.from("profiles").select("id, email").in("id", userIds),
  ]);

  const prefMap = new Map(
    (prefs ?? []).map((p) => [
      p.user_id,
      {
        emailEnabled: Boolean(p.email_enabled),
        digestFrequency: (p.digest_frequency === "daily" ? "daily" : "instant") as
          | "instant"
          | "daily",
      },
    ])
  );
  const emailMap = new Map(
    (profiles ?? []).map((p) => [p.id, p.email?.trim() ?? ""])
  );

  const emailRecipients: ResolvedRecipient[] = [];

  for (const f of rows) {
    if (!f.email_alerts) continue;
    const globalPref = prefMap.get(f.user_id);
    // Respect global email opt-out when a preferences row exists
    if (globalPref && !globalPref.emailEnabled) continue;

    const effectiveDigest: "instant" | "daily" =
      f.digest_frequency === "daily" || globalPref?.digestFrequency === "daily"
        ? "daily"
        : "instant";

    if (mode === "instant" && effectiveDigest !== "instant") continue;

    const email = emailMap.get(f.user_id);
    if (!email || !email.includes("@")) continue;

    emailRecipients.push({
      userId: f.user_id,
      email,
      digestFrequency: effectiveDigest,
    });
  }

  return { totalFollowers: rows.length, emailRecipients };
}

export async function notifyFollowersOnPlanApproval(params: {
  waterBodyId: string;
  waterBodyName: string;
  waterBodySlug?: string;
  planId: string;
  summary: string;
}): Promise<{ notifiedCount: number; emailsSent: number; telegramSent: boolean }> {
  const supabase = createAdminClient();
  const [{ totalFollowers, emailRecipients }, tgResult] = await Promise.all([
    resolveWaterBodyRecipients(params.waterBodyId, "all"),
    broadcastTelegramPlanApproval({
      waterBodyName: params.waterBodyName,
      waterBodySlug: params.waterBodySlug,
      planId: params.planId,
      summary: params.summary,
    }),
  ]);

  let emailsSent = 0;
  for (const rec of emailRecipients.slice(0, 25)) {
    const ok = await sendResendEmail({
      to: rec.email,
      subject: `EcoTrack Advisory: Remediation Plan Approved for ${params.waterBodyName}`,
      text: [
        `An authorized EcoTrack Administrator has approved a remediation action plan (${params.planId}) for ${params.waterBodyName}.`,
        "",
        params.summary,
        "",
        "View live readings and updates in your EcoTrack dashboard.",
      ].join("\n"),
    });
    if (ok) emailsSent += 1;
  }

  if (totalFollowers > 0 || tgResult.ok) {
    await supabase.from("audit_events").insert({
      event: `Notified ${totalFollowers} follower(s) (${emailsSent} email(s)${tgResult.ok ? ", Telegram posted" : ""})`,
      target: params.planId,
      actor: "Notification Dispatch",
      severity: "info",
    });
  } else if (!tgResult.skipped && tgResult.error) {
    await supabase.from("audit_events").insert({
      event: `Telegram plan broadcast failed: ${tgResult.error}`,
      target: params.planId,
      actor: "Notification Dispatch",
      severity: "warning",
    });
  }

  return { notifiedCount: totalFollowers, emailsSent, telegramSent: tgResult.ok };
}

/**
 * Sends instant emails and a public Telegram channel alert when ingestion creates a
 * warning/critical alert (guarded by a per-water-body cooldown window).
 */
export async function notifyFollowersOnAlert(params: {
  alertId: string;
  waterBodyId: string;
  waterBodyName: string;
  waterBodySlug?: string;
  severity: "warning" | "critical";
  title: string;
  body: string;
  wqi?: number;
  breachedParameters?: string[];
}): Promise<{
  notifiedCount: number;
  emailsSent: number;
  telegramSent: boolean;
  suppressedByCooldown?: boolean;
}> {
  const shouldSend = await shouldDispatchAlertNotification({
    waterBodyId: params.waterBodyId,
    currentAlertId: params.alertId,
    severity: params.severity,
  });

  if (!shouldSend) {
    return {
      notifiedCount: 0,
      emailsSent: 0,
      telegramSent: false,
      suppressedByCooldown: true,
    };
  }

  const supabase = createAdminClient();
  const [{ totalFollowers, emailRecipients }, tgResult] = await Promise.all([
    resolveWaterBodyRecipients(params.waterBodyId, "instant"),
    broadcastTelegramAlert({
      waterBodyName: params.waterBodyName,
      waterBodySlug: params.waterBodySlug,
      severity: params.severity,
      title: params.title,
      body: params.body,
      wqi: params.wqi,
      breachedParameters: params.breachedParameters,
    }),
  ]);

  let emailsSent = 0;
  const tag = params.severity === "critical" ? "CRITICAL" : "WARNING";
  for (const rec of emailRecipients.slice(0, 25)) {
    const ok = await sendResendEmail({
      to: rec.email,
      subject: `EcoTrack ${tag} Alert: ${params.waterBodyName} — ${params.title}`,
      text: [
        `Water Body: ${params.waterBodyName}`,
        `Severity: ${tag}`,
        `Alert: ${params.title}`,
        "",
        params.body,
        "",
        "Open EcoTrack Alerts to inspect readings, compliance status, and remediation steps.",
      ].join("\n"),
    });
    if (ok) emailsSent += 1;
  }

  if (emailsSent > 0 || tgResult.ok) {
    await supabase.from("audit_events").insert({
      event: `Instant alert sent (${emailsSent} email(s)${tgResult.ok ? ", Telegram posted" : ""})`,
      target: params.alertId,
      actor: "Notification Dispatch",
      severity: params.severity,
    });
  } else if (!tgResult.skipped && tgResult.error) {
    await supabase.from("audit_events").insert({
      event: `Telegram alert broadcast failed: ${tgResult.error}`,
      target: params.alertId,
      actor: "Notification Dispatch",
      severity: "warning",
    });
  }

  return { notifiedCount: totalFollowers, emailsSent, telegramSent: tgResult.ok };
}

/** Silently broadcasts a water-body recovery update to the public Telegram channel. */
export async function notifyChannelOnRecovery(params: {
  waterBodyName: string;
  waterBodySlug?: string;
  title: string;
  body: string;
  wqi?: number;
}): Promise<{ telegramSent: boolean }> {
  const tgResult = await broadcastTelegramRecovery(params);
  return { telegramSent: tgResult.ok };
}

/** Sends a single 24-hour alert digest email to each subscriber with `digest_frequency = 'daily'`. */
export async function sendDailyDigestEmails(actorLabel = "Daily Digest Cron") {
  const supabase = createAdminClient();
  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [{ data: follows }, { data: recentAlerts }, { data: waterBodies }] =
    await Promise.all([
      supabase
        .from("followed_water_bodies")
        .select("user_id, water_body_id, email_alerts, digest_frequency")
        .eq("email_alerts", true),
      supabase
        .from("alerts")
        .select("water_body_id, severity, category, title, created_at")
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false }),
      supabase.from("water_bodies").select("id, name"),
    ]);

  const followRows = follows ?? [];
  const alertRows = recentAlerts ?? [];

  if (followRows.length === 0 || alertRows.length === 0) {
    return { ok: true as const, status: 200, emailsSent: 0, recipientsChecked: 0 };
  }

  const userIds = Array.from(new Set(followRows.map((f) => f.user_id)));
  const [{ data: prefs }, { data: profiles }] = await Promise.all([
    supabase
      .from("notification_preferences")
      .select("user_id, email_enabled, digest_frequency")
      .in("user_id", userIds),
    supabase.from("profiles").select("id, email").in("id", userIds),
  ]);

  const prefMap = new Map((prefs ?? []).map((p) => [p.user_id, p]));
  const emailMap = new Map(
    (profiles ?? []).map((p) => [p.id, p.email?.trim() ?? ""])
  );
  const wbNameMap = new Map((waterBodies ?? []).map((w) => [w.id, w.name]));

  // Group daily-digest follows by user
  const lakesByUser = new Map<string, Set<string>>();
  for (const f of followRows) {
    const globalPref = prefMap.get(f.user_id);
    if (globalPref && !globalPref.email_enabled) continue;
    const isDaily =
      f.digest_frequency === "daily" || globalPref?.digest_frequency === "daily";
    if (!isDaily) continue;

    if (!lakesByUser.has(f.user_id)) lakesByUser.set(f.user_id, new Set());
    lakesByUser.get(f.user_id)!.add(f.water_body_id);
  }

  let emailsSent = 0;
  for (const [userId, wbSet] of lakesByUser.entries()) {
    const to = emailMap.get(userId);
    if (!to || !to.includes("@")) continue;

    const matching = alertRows.filter((a) => wbSet.has(a.water_body_id));
    if (matching.length === 0) continue;

    const lines = matching.slice(0, 15).map((a) => {
      const lake = wbNameMap.get(a.water_body_id) ?? a.water_body_id;
      const badge = a.category === "recovery" ? "RECOVERY" : a.severity.toUpperCase();
      return `- [${badge}] ${lake}: ${a.title}`;
    });

    const ok = await sendResendEmail({
      to,
      subject: `EcoTrack Daily Digest — ${matching.length} update(s) in the last 24h`,
      text: [
        "Here is your daily summary for your followed EcoTrack water bodies:",
        "",
        ...lines,
        "",
        "Open your EcoTrack dashboard to view live trends and reports.",
      ].join("\n"),
    });
    if (ok) emailsSent += 1;
  }

  await supabase.from("audit_events").insert({
    event: `Daily digest completed (${emailsSent} email(s) sent)`,
    target: "daily-digest",
    actor: actorLabel,
    severity: "info",
  });

  return {
    ok: true as const,
    status: 200,
    emailsSent,
    recipientsChecked: lakesByUser.size,
  };
}
