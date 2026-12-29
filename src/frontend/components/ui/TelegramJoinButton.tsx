"use client";

import { Send } from "lucide-react";
import { useI18n } from "@/i18n";

const DEFAULT_TELEGRAM_CHANNEL_URL = "https://t.me/EcoTrackk";

export function getTelegramChannelUrl(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_TELEGRAM_CHANNEL_URL?.trim() ||
    DEFAULT_TELEGRAM_CHANNEL_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface TelegramJoinButtonProps {
  variant?: "primary" | "secondary" | "footer";
  label?: string;
  className?: string;
}

export function TelegramJoinButton({
  variant = "primary",
  label,
  className = "",
}: TelegramJoinButtonProps) {
  const { t } = useI18n();
  const href = getTelegramChannelUrl();
  if (!href) return null;

  const text =
    label ??
    (variant === "footer" ? t("footer.telegramAlerts") : t("alerts.joinTelegram"));

  if (variant === "footer") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={[
          "inline-flex min-h-[44px] items-center gap-1.5 text-slate-200 hover:text-white hover:underline md:min-h-0 md:py-1",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Send className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span>{text}</span>
      </a>
    );
  }

  const variantClasses =
    variant === "primary"
      ? "bg-bg-brand text-text-on-brand border border-transparent hover:bg-bg-brand-strong"
      : "bg-transparent text-text-primary border border-text-primary hover:bg-text-primary/5";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={[
        "inline-flex h-[42px] items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium whitespace-nowrap transition-colors",
        variantClasses,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Send className="h-4 w-4 shrink-0" aria-hidden />
      <span>{text}</span>
    </a>
  );
}
