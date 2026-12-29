"use client";

import * as React from "react";
import { LOCALE_OPTIONS, useI18n, type Locale } from "@/i18n";

export interface LanguageSwitcherProps {
  variant?: "header" | "surface";
  className?: string;
}

/**
 * Compact 3-language switcher (EN / हि / मर) synced with the `ecotrack-locale`
 * cookie and, when signed in, `public.profiles.language`.
 */
export function LanguageSwitcher({
  variant = "header",
  className = "",
}: LanguageSwitcherProps) {
  const { locale, setLocale, isLoadingLocale, t } = useI18n();

  const handleSelect = (code: Locale) => {
    if (code === locale) return;
    void setLocale(code);
  };

  const containerClass =
    variant === "header"
      ? "inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5"
      : "inline-flex w-full items-center gap-1 rounded-lg border border-border-default bg-bg-page p-1";

  return (
    <div
      role="group"
      aria-label={t("common.switchLanguage")}
      className={[containerClass, className].filter(Boolean).join(" ")}
    >
      {LOCALE_OPTIONS.map((opt) => {
        const active = locale === opt.code;
        const btnClass =
          variant === "header"
            ? [
                "inline-flex min-h-[32px] min-w-[30px] items-center justify-center rounded-md px-1.5 text-[11px] font-medium transition-colors cursor-pointer",
                "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white",
                active
                  ? "bg-white/20 text-white shadow-xs ring-1 ring-white/25"
                  : "text-slate-300 hover:bg-white/10 hover:text-white",
              ].join(" ")
            : [
                "inline-flex min-h-[40px] flex-1 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors cursor-pointer",
                active
                  ? "bg-bg-brand text-text-on-brand"
                  : "text-text-secondary hover:bg-bg-subtle hover:text-text-primary",
              ].join(" ");

        return (
          <button
            key={opt.code}
            type="button"
            lang={opt.code}
            disabled={isLoadingLocale}
            aria-pressed={active}
            aria-label={opt.nativeLabel}
            title={opt.nativeLabel}
            onClick={() => handleSelect(opt.code)}
            className={btnClass}
          >
            {variant === "header" ? opt.shortLabel : opt.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
