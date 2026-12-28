"use client";

import * as React from "react";
import { createClient } from "@/backend/supabase/client";
import { refreshUserRole, useUserRole } from "@/frontend/context/RoleContext";
import enDict from "@/i18n/dictionaries/en.json";
import {
  DEFAULT_LOCALE,
  applyDocumentLang,
  getIntlLocale,
  localeToProfileLanguage,
  profileLanguageToLocale,
  readLocaleCookie,
  writeLocaleCookie,
  type Locale,
} from "@/i18n/config";

type Dictionary = typeof enDict;

type DotPaths<T, Prefix extends string = ""> = T extends string
  ? Prefix
  : {
      [K in keyof T & string]: DotPaths<
        T[K],
        Prefix extends "" ? K : `${Prefix}.${K}`
      >;
    }[keyof T & string];

export type TranslationKey = DotPaths<Dictionary>;

type Vars = Record<string, string | number>;

const dictionaryCache: Partial<Record<Locale, Dictionary>> = {
  en: enDict,
};

async function loadDictionary(locale: Locale): Promise<Dictionary> {
  const cached = dictionaryCache[locale];
  if (cached) return cached;

  let loaded: Dictionary;
  if (locale === "hi") {
    loaded = (await import("@/i18n/dictionaries/hi.json")).default as Dictionary;
  } else if (locale === "mr") {
    loaded = (await import("@/i18n/dictionaries/mr.json")).default as Dictionary;
  } else {
    loaded = enDict;
  }

  dictionaryCache[locale] = loaded;
  return loaded;
}

function lookupPath(dict: unknown, path: string): string | undefined {
  const segments = path.split(".");
  let current: unknown = dict;
  for (const segment of segments) {
    if (!current || typeof current !== "object" || !(segment in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === "string" ? current : undefined;
}

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`
  );
}

export interface SetLocaleResult {
  ok: boolean;
  error?: string;
}

export interface I18nContextValue {
  locale: Locale;
  intlLocale: string;
  isLoadingLocale: boolean;
  setLocale: (
    next: Locale,
    options?: { persistProfile?: boolean }
  ) => Promise<SetLocaleResult>;
  t: (key: TranslationKey, vars?: Vars) => string;
  /** Translates known enum values (e.g. "Lake", "Good", "IoT + Satellite") with safe fallback. */
  tEnum: (
    group: keyof Dictionary["enums"],
    value: string | null | undefined
  ) => string;
  /** Localizes pre-formatted server relative labels (e.g. "5 min ago", "Just now", "Yesterday, 18:10"). */
  tTimeLabel: (raw: string | null | undefined) => string;
  /** Formats an ISO date using Intl with Western Arabic digits (0-9). */
  formatShortDate: (iso: string | null | undefined) => string;
  /** Formats an ISO time using Intl with Western Arabic digits (0-9). */
  formatTime24h: (iso: string | null | undefined) => string;
  /** Formats an ISO date+time using Intl with Western Arabic digits (0-9). */
  formatDateTime: (iso: string | null | undefined) => string;
}

const I18nContext = React.createContext<I18nContextValue | null>(null);

function createTranslator(dict: Dictionary) {
  return (key: TranslationKey, vars?: Vars): string => {
    const val = lookupPath(dict, key) ?? lookupPath(enDict, key) ?? key;
    return interpolate(val, vars);
  };
}

const DEFAULT_CONTEXT: I18nContextValue = {
  locale: DEFAULT_LOCALE,
  intlLocale: getIntlLocale(DEFAULT_LOCALE),
  isLoadingLocale: false,
  setLocale: async () => ({ ok: true }),
  t: createTranslator(enDict),
  tEnum: (group, value) => {
    if (!value) return "";
    const groupObj = enDict.enums[group] as Record<string, string>;
    return groupObj?.[value] ?? value;
  },
  tTimeLabel: (raw) => raw ?? "",
  formatShortDate: (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      numberingSystem: "latn",
    }).format(d);
  },
  formatTime24h: (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      numberingSystem: "latn",
    }).format(d);
  },
  formatDateTime: (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      numberingSystem: "latn",
    }).format(d);
  },
};

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { profile, loading: authLoading } = useUserRole();
  const [locale, setLocaleState] = React.useState<Locale>(DEFAULT_LOCALE);
  const [dict, setDict] = React.useState<Dictionary>(enDict);
  const [isLoadingLocale, setIsLoadingLocale] = React.useState(false);
  const initializedRef = React.useRef(false);
  const syncedProfileIdRef = React.useRef<string | null>(null);

  const activateLocale = React.useCallback(async (next: Locale) => {
    applyDocumentLang(next);
    if (dictionaryCache[next]) {
      setDict(dictionaryCache[next]!);
      setLocaleState(next);
      return;
    }
    setIsLoadingLocale(true);
    try {
      const nextDict = await loadDictionary(next);
      setDict(nextDict);
      setLocaleState(next);
    } finally {
      setIsLoadingLocale(false);
    }
  }, []);

  // Initialize from cookie on mount (keeps SSR/hydration match with default "en")
  React.useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const cookieLocale = readLocaleCookie();
    if (!cookieLocale) return;

    applyDocumentLang(cookieLocale);
    if (cookieLocale === DEFAULT_LOCALE) return;

    let cancelled = false;
    void loadDictionary(cookieLocale).then((nextDict) => {
      if (cancelled) return;
      setDict(nextDict);
      setLocaleState(cookieLocale);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // If no explicit cookie is set, adopt the signed-in user's saved profile language
  React.useEffect(() => {
    if (authLoading || !profile) return;
    if (syncedProfileIdRef.current === profile.id) return;
    syncedProfileIdRef.current = profile.id;

    const cookieLocale = readLocaleCookie();
    if (cookieLocale) return;

    const profileLocale = profileLanguageToLocale(profile.language);
    if (profileLocale === locale) return;

    writeLocaleCookie(profileLocale);
    applyDocumentLang(profileLocale);

    let cancelled = false;
    void loadDictionary(profileLocale).then((nextDict) => {
      if (cancelled) return;
      setDict(nextDict);
      setLocaleState(profileLocale);
    });
    return () => {
      cancelled = true;
    };
  }, [authLoading, profile, locale]);

  const setLocale = React.useCallback(
    async (
      next: Locale,
      options?: { persistProfile?: boolean }
    ): Promise<SetLocaleResult> => {
      writeLocaleCookie(next);
      await activateLocale(next);

      const shouldPersist = options?.persistProfile !== false && Boolean(profile);
      if (!shouldPersist || !profile) {
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const dbLang = localeToProfileLanguage(next);
        const { error } = await supabase
          .from("profiles")
          .update({ language: dbLang, updated_at: new Date().toISOString() })
          .eq("id", profile.id);
        if (error) {
          return { ok: false, error: error.message };
        }
        await refreshUserRole();
        return { ok: true };
      } catch {
        return { ok: false, error: "Could not save language preference." };
      }
    },
    [activateLocale, profile]
  );

  const value = React.useMemo<I18nContextValue>(() => {
    const intlLocale = getIntlLocale(locale);
    const t = createTranslator(dict);

    const tEnum: I18nContextValue["tEnum"] = (group, raw) => {
      if (!raw) return "";
      const activeGroup = dict.enums[group] as Record<string, string>;
      const fallbackGroup = enDict.enums[group] as Record<string, string>;
      return activeGroup?.[raw] ?? fallbackGroup?.[raw] ?? raw;
    };

    const formatShortDate = (iso: string | null | undefined) => {
      if (!iso) return "—";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return new Intl.DateTimeFormat(intlLocale, {
        day: "numeric",
        month: "short",
        numberingSystem: "latn",
      }).format(d);
    };

    const formatTime24h = (iso: string | null | undefined) => {
      if (!iso) return "—";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return new Intl.DateTimeFormat(intlLocale, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        numberingSystem: "latn",
      }).format(d);
    };

    const formatDateTime = (iso: string | null | undefined) => {
      if (!iso) return "—";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return new Intl.DateTimeFormat(intlLocale, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        numberingSystem: "latn",
      }).format(d);
    };

    const tTimeLabel: I18nContextValue["tTimeLabel"] = (raw) => {
      if (!raw) return "";
      if (locale === "en") return raw;
      const trimmed = raw.trim();
      if (trimmed === "Just now") return t("common.justNow");
      if (trimmed === "Unknown") return t("common.unknown");
      if (trimmed === "Draft") return t("common.draft");
      if (trimmed === "Yesterday") return t("common.yesterday");

      const minMatch = trimmed.match(/^(\d+)\s+min\s+ago$/i);
      if (minMatch) return t("common.minutesAgo", { count: minMatch[1] });

      const hrMinMatch = trimmed.match(/^(\d+)h\s+(\d+)m\s+ago$/i);
      if (hrMinMatch) {
        return t("common.hoursMinutesAgo", {
          hours: hrMinMatch[1],
          minutes: hrMinMatch[2],
        });
      }

      const hrMatch = trimmed.match(/^(\d+)h\s+ago$/i);
      if (hrMatch) return t("common.hoursAgo", { count: hrMatch[1] });

      const dayMatch = trimmed.match(/^(\d+)d\s+ago$/i);
      if (dayMatch) return t("common.daysAgo", { count: dayMatch[1] });

      const todayMatch = trimmed.match(/^Today,\s*(.+)$/i);
      if (todayMatch) return t("common.todayAt", { time: todayMatch[1] });

      const yestMatch = trimmed.match(/^Yesterday,\s*(.+)$/i);
      if (yestMatch) return t("common.yesterdayAt", { time: yestMatch[1] });

      // Handle "25 Dec, 17:46" style alert/event timestamps
      const dateTimeMatch = trimmed.match(/^(\d{1,2}\s+[A-Za-z]{3,}),\s*(\d{1,2}:\d{2})$/);
      if (dateTimeMatch) {
        const dtParsed = new Date(`${dateTimeMatch[1]} ${new Date().getFullYear()}`);
        if (!Number.isNaN(dtParsed.getTime())) {
          const localizedDate = new Intl.DateTimeFormat(intlLocale, {
            day: "numeric",
            month: "short",
            numberingSystem: "latn",
          }).format(dtParsed);
          return `${localizedDate}, ${dateTimeMatch[2]}`;
        }
      }

      // Attempt to localize "18 Dec" / "December 2026" style English dates
      const parsed = new Date(
        /^\d{1,2}\s+[A-Za-z]{3,}$/.test(trimmed)
          ? `${trimmed} ${new Date().getFullYear()}`
          : trimmed
      );
      if (!Number.isNaN(parsed.getTime())) {
        if (/^[A-Za-z]+\s+\d{4}$/.test(trimmed)) {
          return new Intl.DateTimeFormat(intlLocale, {
            month: "long",
            year: "numeric",
            numberingSystem: "latn",
          }).format(parsed);
        }
        if (/^\d{1,2}\s+[A-Za-z]{3,}\s+\d{4}$/.test(trimmed)) {
          return new Intl.DateTimeFormat(intlLocale, {
            day: "numeric",
            month: "short",
            year: "numeric",
            numberingSystem: "latn",
          }).format(parsed);
        }
        if (/^\d{1,2}\s+[A-Za-z]{3,}$/.test(trimmed)) {
          return new Intl.DateTimeFormat(intlLocale, {
            day: "numeric",
            month: "short",
            numberingSystem: "latn",
          }).format(parsed);
        }
      }

      return raw;
    };

    return {
      locale,
      intlLocale,
      isLoadingLocale,
      setLocale,
      t,
      tEnum,
      tTimeLabel,
      formatShortDate,
      formatTime24h,
      formatDateTime,
    };
  }, [locale, dict, isLoadingLocale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = React.useContext(I18nContext);
  return ctx ?? DEFAULT_CONTEXT;
}
