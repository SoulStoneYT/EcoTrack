import { NextResponse } from "next/server";
import { createAdminClient } from "@/backend/supabase/admin";
import {
  escapeTelegramHtml,
  getAppBaseUrl,
  hashTelegramLinkToken,
  normalizeTelegramLang,
  sendTelegramMessage,
  verifyTelegramWebhookSecret,
  type TelegramLang,
} from "@/backend/services/telegram";

interface TelegramUpdate {
  message?: {
    text?: string;
    chat?: {
      id?: number | string;
      type?: string;
      username?: string;
    };
    from?: {
      username?: string;
      first_name?: string;
    };
  };
}

const BOT_COPY: Record<
  TelegramLang,
  {
    linkedOk: string;
    invalidToken: string;
    welcomeUnlinked: string;
    helpBody: string;
    muted: string;
    resumed: string;
    unlinked: string;
    notLinked: string;
    noWaterBodies: string;
    noAlerts: string;
    statusHeader: string;
    alertsHeader: string;
    settingsLink: string;
  }
> = {
  English: {
    linkedOk: "✅ Your EcoTrack account is now linked to Telegram!",
    invalidToken:
      "⚠️ This link token is invalid or expired. Generate a fresh link in EcoTrack Notification Settings.",
    welcomeUnlinked:
      "👋 Welcome to EcoTrack!\n\nTo receive personalized alerts for your followed lakes, open Notification Settings on EcoTrack and tap <b>Connect Telegram Bot</b>.",
    helpBody:
      "<b>EcoTrack Bot Commands</b>\n/status [lake] — Latest WQI & status\n/alerts — Recent warning/critical alerts\n/mute — Pause personal alerts\n/resume — Resume personal alerts\n/unlink — Disconnect your account\n/help — Show this help",
    muted:
      "🔕 Personal EcoTrack alerts are now paused. Send /resume anytime to turn them back on.",
    resumed: "🔔 Personal EcoTrack alerts are active again.",
    unlinked: "Your Telegram chat has been disconnected from EcoTrack.",
    notLinked:
      "This chat isn't linked to an EcoTrack account yet. Link it from Notification Settings on EcoTrack.",
    noWaterBodies: "No matching water bodies found.",
    noAlerts: "🟢 No active warning or critical alerts right now.",
    statusHeader: "💧 <b>Water Quality Status</b>",
    alertsHeader: "⚠️ <b>Recent Alerts</b>",
    settingsLink: "Open Notification Settings",
  },
  हिन्दी: {
    linkedOk: "✅ आपका EcoTrack खाता अब Telegram से जुड़ गया है!",
    invalidToken:
      "⚠️ यह लिंक टोकन अमान्य या समाप्त हो गया है। EcoTrack सूचना सेटिंग्स से नया लिंक बनाएँ।",
    welcomeUnlinked:
      "👋 EcoTrack में आपका स्वागत है!\n\nफ़ॉलो की गई झीलों के व्यक्तिगत अलर्ट पाने के लिए EcoTrack की सूचना सेटिंग्स में जाकर <b>Telegram बॉट जोड़ें</b> पर टैप करें।",
    helpBody:
      "<b>EcoTrack बॉट कमांड</b>\n/status [झील] — ताज़ा WQI और स्थिति\n/alerts — हालिया चेतावनी/गंभीर अलर्ट\n/mute — व्यक्तिगत अलर्ट रोकें\n/resume — अलर्ट फिर चालू करें\n/unlink — खाता डिस्कनेक्ट करें\n/help — सहायता देखें",
    muted:
      "🔕 आपके व्यक्तिगत EcoTrack अलर्ट रोक दिए गए हैं। फिर चालू करने के लिए /resume भेजें।",
    resumed: "🔔 आपके व्यक्तिगत EcoTrack अलर्ट फिर से सक्रिय हैं।",
    unlinked: "आपकी Telegram चैट EcoTrack खाते से हटा दी गई है।",
    notLinked:
      "यह चैट अभी किसी EcoTrack खाते से जुड़ी नहीं है। सूचना सेटिंग्स से जोड़ें।",
    noWaterBodies: "कोई मिलता-जुलता जलाशय नहीं मिला।",
    noAlerts: "🟢 अभी कोई सक्रिय चेतावनी या गंभीर अलर्ट नहीं है।",
    statusHeader: "💧 <b>जल गुणवत्ता स्थिति</b>",
    alertsHeader: "⚠️ <b>हालिया अलर्ट</b>",
    settingsLink: "सूचना सेटिंग्स खोलें",
  },
  मराठी: {
    linkedOk: "✅ तुमचे EcoTrack खाते आता Telegram शी जोडले गेले आहे!",
    invalidToken:
      "⚠️ हा लिंक टोकन अवैध किंवा कालबाह्य झाला आहे. EcoTrack सूचना सेटिंग्जमधून नवीन लिंक तयार करा.",
    welcomeUnlinked:
      "👋 EcoTrack मध्ये तुमचे स्वागत आहे!\n\nफॉलो केलेल्या तलावांचे वैयक्तिक इशारे मिळवण्यासाठी EcoTrack सूचना सेटिंग्जमध्ये जाऊन <b>Telegram बॉट जोडा</b> वर टॅप करा.",
    helpBody:
      "<b>EcoTrack बॉट कमांड्स</b>\n/status [तलाव] — ताजे WQI व स्थिती\n/alerts — अलीकडील इशारे\n/mute — वैयक्तिक इशारे थांबवा\n/resume — इशारे पुन्हा सुरू करा\n/unlink — खाते वेगळे करा\n/help — मदत पहा",
    muted:
      "🔕 तुमचे वैयक्तिक EcoTrack इशारे थांबवले आहेत. पुन्हा सुरू करण्यासाठी /resume पाठवा.",
    resumed: "🔔 तुमचे वैयक्तिक EcoTrack इशारे पुन्हा सुरू झाले आहेत.",
    unlinked: "तुमचे Telegram चॅट EcoTrack खात्यापासून वेगळे केले आहे.",
    notLinked:
      "हे चॅट अद्याप कोणत्याही EcoTrack खात्याशी जोडलेले नाही. सूचना सेटिंग्जमधून जोडा.",
    noWaterBodies: "कोणताही जुळणारा जलाशय सापडला नाही.",
    noAlerts: "🟢 सध्या कोणताही सक्रिय इशारा नाही.",
    statusHeader: "💧 <b>पाणी गुणवत्ता स्थिती</b>",
    alertsHeader: "⚠️ <b>अलीकडील इशारे</b>",
    settingsLink: "सूचना सेटिंग्ज उघडा",
  },
};

function statusIcon(status: string): string {
  if (status === "critical") return "🔴";
  if (status === "warning") return "🟠";
  if (status === "good") return "🟢";
  return "⚪";
}

function settingsAnchor(lang: TelegramLang): string | null {
  const baseUrl = getAppBaseUrl();
  if (!baseUrl) return null;
  return `<a href="${escapeTelegramHtml(baseUrl + "/settings/notifications")}">${BOT_COPY[lang].settingsLink}</a>`;
}

async function resolveLinkedUser(chatId: string) {
  const admin = createAdminClient();
  const { data: pref } = await admin
    .from("notification_preferences")
    .select("user_id, telegram_enabled")
    .eq("telegram_chat_id", chatId)
    .maybeSingle();

  if (!pref?.user_id) {
    return {
      userId: null as string | null,
      enabled: false,
      lang: "English" as TelegramLang,
    };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("language")
    .eq("id", pref.user_id)
    .maybeSingle();

  return {
    userId: pref.user_id as string,
    enabled: Boolean(pref.telegram_enabled),
    lang: normalizeTelegramLang(profile?.language),
  };
}

/**
 * POST /api/integrations/telegram/webhook
 * Receives private Telegram bot updates. Verifies `X-Telegram-Bot-Api-Secret-Token`
 * against `TELEGRAM_WEBHOOK_SECRET` using constant-time comparison.
 */
export async function POST(req: Request) {
  if (
    !verifyTelegramWebhookSecret(
      req.headers.get("x-telegram-bot-api-secret-token")
    )
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  const msg = update.message;
  if (!msg?.chat?.id || msg.chat.type !== "private" || !msg.text) {
    return NextResponse.json({ ok: true });
  }

  const chatId = String(msg.chat.id);
  const tgUsername = msg.from?.username || msg.chat.username || null;
  const rawText = msg.text.trim();
  const [rawCmd = "", ...args] = rawText.split(/\s+/);
  const command = rawCmd.toLowerCase().split("@")[0];
  const argText = args.join(" ").trim();

  const admin = createAdminClient();

  try {
    // 1. /start <token> — atomic one-time account linking
    if (command === "/start" && argText) {
      const tokenHash = hashTelegramLinkToken(argText);
      const privateDb = admin.schema("private");

      const { data: tokenRow } = await privateDb
        .from("telegram_link_tokens")
        .delete()
        .eq("token_hash", tokenHash)
        .select("token_hash, user_id, expires_at")
        .maybeSingle();

      if (
        !tokenRow ||
        new Date(tokenRow.expires_at).getTime() < Date.now()
      ) {
        const link = settingsAnchor("English");
        await sendTelegramMessage({
          chatId,
          html: [BOT_COPY.English.invalidToken, ...(link ? ["", link] : [])].join(
            "\n"
          ),
        });
        return NextResponse.json({ ok: true });
      }

      // Ensure no other user owns this Telegram chat_id before binding
      const { data: previousOwner } = await admin
        .from("notification_preferences")
        .select("user_id, telegram_username, telegram_linked_at")
        .eq("telegram_chat_id", chatId)
        .neq("user_id", tokenRow.user_id)
        .maybeSingle();

      if (previousOwner) {
        await admin
          .from("notification_preferences")
          .update({
            telegram_chat_id: null,
            telegram_username: null,
            telegram_linked_at: null,
          })
          .eq("user_id", previousOwner.user_id);
      }

      const { error: upsertErr } = await admin
        .from("notification_preferences")
        .upsert(
          {
            user_id: tokenRow.user_id,
            telegram_chat_id: chatId,
            telegram_username: tgUsername,
            telegram_linked_at: new Date().toISOString(),
            telegram_enabled: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (upsertErr) {
        if (previousOwner) {
          await admin
            .from("notification_preferences")
            .update({
              telegram_chat_id: chatId,
              telegram_username: previousOwner.telegram_username,
              telegram_linked_at: previousOwner.telegram_linked_at,
            })
            .eq("user_id", previousOwner.user_id);
        }
        const link = settingsAnchor("English");
        await sendTelegramMessage({
          chatId,
          html: [
            "⚠️ Could not complete Telegram linking right now. Please try again from Notification Settings.",
            ...(link ? ["", link] : []),
          ].join("\n"),
        });
        return NextResponse.json({ ok: true });
      }

      const { data: profile } = await admin
        .from("profiles")
        .select("language")
        .eq("id", tokenRow.user_id)
        .maybeSingle();
      const lang = normalizeTelegramLang(profile?.language);

      await sendTelegramMessage({
        chatId,
        html: [BOT_COPY[lang].linkedOk, "", BOT_COPY[lang].helpBody].join("\n"),
      });
      return NextResponse.json({ ok: true });
    }

    const linked = await resolveLinkedUser(chatId);
    const copy = BOT_COPY[linked.lang];

    // 2. /start (without token) or /help
    if (command === "/start") {
      const link = settingsAnchor(linked.lang);
      const html = linked.userId
        ? [copy.linkedOk, "", copy.helpBody].join("\n")
        : [
            copy.welcomeUnlinked,
            "",
            copy.helpBody,
            ...(link ? ["", link] : []),
          ].join("\n");
      await sendTelegramMessage({ chatId, html });
      return NextResponse.json({ ok: true });
    }

    if (command === "/help") {
      await sendTelegramMessage({ chatId, html: copy.helpBody });
      return NextResponse.json({ ok: true });
    }

    // 3. /mute or /stop
    if (command === "/mute" || command === "/stop") {
      if (!linked.userId) {
        await sendTelegramMessage({ chatId, html: copy.notLinked });
        return NextResponse.json({ ok: true });
      }
      await admin
        .from("notification_preferences")
        .update({
          telegram_enabled: false,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", linked.userId);
      await sendTelegramMessage({ chatId, html: copy.muted });
      return NextResponse.json({ ok: true });
    }

    // 4. /resume
    if (command === "/resume") {
      if (!linked.userId) {
        await sendTelegramMessage({ chatId, html: copy.notLinked });
        return NextResponse.json({ ok: true });
      }
      await admin
        .from("notification_preferences")
        .update({
          telegram_enabled: true,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", linked.userId);
      await sendTelegramMessage({ chatId, html: copy.resumed });
      return NextResponse.json({ ok: true });
    }

    // 5. /unlink
    if (command === "/unlink") {
      if (!linked.userId) {
        await sendTelegramMessage({ chatId, html: copy.notLinked });
        return NextResponse.json({ ok: true });
      }
      await admin
        .from("notification_preferences")
        .update({
          telegram_chat_id: null,
          telegram_username: null,
          telegram_linked_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", linked.userId);
      await sendTelegramMessage({ chatId, html: copy.unlinked });
      return NextResponse.json({ ok: true });
    }

    // 6. /status [query]
    if (command === "/status") {
      let wbQuery = admin
        .from("water_bodies")
        .select("id, name, slug, location, status, wqi")
        .order("wqi", { ascending: true });

      if (argText) {
        wbQuery = wbQuery.ilike("name", `%${argText.slice(0, 50)}%`).limit(5);
      } else if (linked.userId) {
        const { data: follows } = await admin
          .from("followed_water_bodies")
          .select("water_body_id")
          .eq("user_id", linked.userId);
        const ids = (follows ?? []).map((f) => f.water_body_id);
        if (ids.length > 0) {
          wbQuery = wbQuery.in("id", ids).limit(8);
        } else {
          wbQuery = wbQuery.limit(5);
        }
      } else {
        wbQuery = wbQuery.limit(5);
      }

      const { data: wbs } = await wbQuery;
      if (!wbs || wbs.length === 0) {
        await sendTelegramMessage({ chatId, html: copy.noWaterBodies });
        return NextResponse.json({ ok: true });
      }

      const baseUrl = getAppBaseUrl();
      const lines = [
        copy.statusHeader,
        "",
        ...wbs.map((wb) => {
          const line = `${statusIcon(wb.status)} <b>${escapeTelegramHtml(wb.name)}</b> — WQI <b>${wb.wqi}</b> (${escapeTelegramHtml(wb.status)})`;
          return baseUrl
            ? `${line} · <a href="${escapeTelegramHtml(`${baseUrl}/water-bodies/${encodeURIComponent(wb.slug)}`)}">View</a>`
            : line;
        }),
      ];
      await sendTelegramMessage({ chatId, html: lines.join("\n") });
      return NextResponse.json({ ok: true });
    }

    // 7. /alerts
    if (command === "/alerts") {
      let alertQuery = admin
        .from("alerts")
        .select("water_body_id, severity, title")
        .in("severity", ["warning", "critical"])
        .order("created_at", { ascending: false })
        .limit(5);

      if (linked.userId) {
        const { data: follows } = await admin
          .from("followed_water_bodies")
          .select("water_body_id")
          .eq("user_id", linked.userId);
        const ids = (follows ?? []).map((f) => f.water_body_id);
        if (ids.length > 0) {
          alertQuery = alertQuery.in("water_body_id", ids);
        }
      } else {
        alertQuery = alertQuery.limit(3);
      }

      const [{ data: alerts }, { data: wbs }] = await Promise.all([
        alertQuery,
        admin.from("water_bodies").select("id, name"),
      ]);

      if (!alerts || alerts.length === 0) {
        await sendTelegramMessage({ chatId, html: copy.noAlerts });
        return NextResponse.json({ ok: true });
      }

      const wbNameMap = new Map((wbs ?? []).map((w) => [w.id, w.name]));
      const lines = [
        copy.alertsHeader,
        "",
        ...alerts.map((a) => {
          const lake = wbNameMap.get(a.water_body_id) ?? a.water_body_id;
          return `${statusIcon(a.severity)} <b>${escapeTelegramHtml(lake)}</b>: ${escapeTelegramHtml(a.title)}`;
        }),
      ];
      if (!linked.userId) {
        const link = settingsAnchor(linked.lang);
        if (link) lines.push("", link);
      }
      await sendTelegramMessage({ chatId, html: lines.join("\n") });
      return NextResponse.json({ ok: true });
    }

    // Fallback for unrecognized text in private DM
    await sendTelegramMessage({ chatId, html: copy.helpBody });
  } catch {
    // Always return 200 to prevent Telegram webhook retry storms
  }

  return NextResponse.json({ ok: true });
}
