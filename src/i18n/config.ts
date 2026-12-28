export type Locale = "en" | "hi" | "mr";
export type ProfileLanguage = "English" | "हिन्दी" | "मराठी";

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "ecotrack-locale";

export interface LocaleOption {
  code: Locale;
  shortLabel: string;
  nativeLabel: ProfileLanguage;
  intlTag: string;
  englishName: string;
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  {
    code: "en",
    shortLabel: "EN",
    nativeLabel: "English",
    intlTag: "en-IN",
    englishName: "English",
  },
  {
    code: "hi",
    shortLabel: "हि",
    nativeLabel: "हिन्दी",
    intlTag: "hi-IN",
    englishName: "Hindi",
  },
  {
    code: "mr",
    shortLabel: "मर",
    nativeLabel: "मराठी",
    intlTag: "mr-IN",
    englishName: "Marathi",
  },
] as const;

const PROFILE_TO_LOCALE: Record<ProfileLanguage, Locale> = {
  English: "en",
  हिन्दी: "hi",
  मराठी: "mr",
};

const LOCALE_TO_PROFILE: Record<Locale, ProfileLanguage> = {
  en: "English",
  hi: "हिन्दी",
  mr: "मराठी",
};

const LOCALE_TO_INTL: Record<Locale, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
};

export function isValidLocale(raw: string | null | undefined): raw is Locale {
  return raw === "en" || raw === "hi" || raw === "mr";
}

export function profileLanguageToLocale(
  language: string | null | undefined
): Locale {
  if (language && language in PROFILE_TO_LOCALE) {
    return PROFILE_TO_LOCALE[language as ProfileLanguage];
  }
  return DEFAULT_LOCALE;
}

export function localeToProfileLanguage(locale: Locale): ProfileLanguage {
  return LOCALE_TO_PROFILE[locale];
}

export function getIntlLocale(locale: Locale): string {
  return LOCALE_TO_INTL[locale];
}

export function readLocaleCookie(): Locale | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    /(?:^|; )ecotrack-locale=(en|hi|mr)(?:;|$)/
  );
  return match && isValidLocale(match[1]) ? match[1] : null;
}

export function writeLocaleCookie(locale: Locale): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

export function applyDocumentLang(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
}
