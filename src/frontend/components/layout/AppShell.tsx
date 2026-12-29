"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Home,
  MapPin,
  LayoutDashboard,
  Bell,
  Menu,
  Satellite,
  BarChart3,
  List,
  FileText,
  Cpu,
  MessageSquareWarning,
  BookOpen,
  Settings,
  User,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { useUserRole } from "@/frontend/context/RoleContext";
import { LanguageSwitcher } from "@/frontend/components/ui/LanguageSwitcher";
import { TelegramJoinButton } from "@/frontend/components/ui/TelegramJoinButton";
import { useI18n, type TranslationKey } from "@/i18n";

const DESKTOP_NAV_LINKS: { href: string; labelKey: TranslationKey }[] = [
  { href: "/", labelKey: "nav.home" },
  { href: "/explore", labelKey: "nav.explore" },
  { href: "/dashboard", labelKey: "nav.dashboard" },
  { href: "/alerts", labelKey: "nav.alerts" },
  { href: "/analytics", labelKey: "nav.analytics" },
  { href: "/directory", labelKey: "nav.directory" },
];

const MOBILE_PRIMARY_TABS: {
  href: string;
  labelKey: TranslationKey;
  Icon: typeof Home;
}[] = [
  { href: "/", labelKey: "nav.home", Icon: Home },
  { href: "/explore", labelKey: "nav.explore", Icon: MapPin },
  { href: "/dashboard", labelKey: "nav.dashboard", Icon: LayoutDashboard },
  { href: "/alerts", labelKey: "nav.alerts", Icon: Bell },
];

const MORE_MENU_LINKS: {
  href: string;
  labelKey: TranslationKey;
  Icon: typeof Satellite;
}[] = [
  { href: "/satellite", labelKey: "nav.satellite", Icon: Satellite },
  { href: "/analytics", labelKey: "nav.analytics", Icon: BarChart3 },
  { href: "/directory", labelKey: "nav.directory", Icon: List },
  { href: "/reports", labelKey: "nav.reports", Icon: FileText },
  { href: "/sensors", labelKey: "nav.sensors", Icon: Cpu },
  { href: "/report-issue", labelKey: "nav.reportIssue", Icon: MessageSquareWarning },
  { href: "/methods", labelKey: "nav.methods", Icon: BookOpen },
  { href: "/settings/notifications", labelKey: "nav.notificationSettings", Icon: Settings },
  { href: "/account", labelKey: "nav.account", Icon: User },
];

const FOOTER_EXPLORE_LINKS: { href: string; labelKey: TranslationKey }[] = [
  { href: "/explore", labelKey: "footer.exploreMap" },
  { href: "/directory", labelKey: "footer.waterBodies" },
  { href: "/satellite", labelKey: "footer.satelliteData" },
  { href: "/analytics", labelKey: "footer.analytics" },
  { href: "/reports", labelKey: "footer.reports" },
];

const FOOTER_RESOURCE_LINKS: { href: string; labelKey: TranslationKey }[] = [
  { href: "/sensors", labelKey: "footer.sensorStatus" },
  { href: "/report-issue", labelKey: "footer.reportAnIssue" },
  { href: "/methods", labelKey: "footer.methodsGlossary" },
  { href: "/settings/notifications", labelKey: "footer.notificationSettings" },
  { href: "/privacy", labelKey: "footer.privacyCookies" },
];

const DARK_FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-sm";

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/explore") {
    return pathname === "/explore" || pathname.startsWith("/water-bodies/");
  }
  if (href === "/alerts") {
    return pathname === "/alerts" || pathname.startsWith("/settings/notifications");
  }
  if (href === "/reports") {
    return pathname === "/reports" || pathname.startsWith("/reports/");
  }
  if (href === "/account") {
    return (
      pathname === "/account" ||
      pathname === "/login" ||
      pathname.startsWith("/forgot-password") ||
      pathname.startsWith("/reset-password")
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function getThemeSnapshot() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

function getServerThemeSnapshot() {
  return false;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role, profile, loading } = useUserRole();
  const { t, tEnum } = useI18n();
  const [morePath, setMorePath] = React.useState<string | null>(null);
  const moreOpen = morePath === pathname;
  const setMoreOpen = React.useCallback(
    (open: boolean) => setMorePath(open ? pathname : null),
    [pathname]
  );
  const dark = React.useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  React.useEffect(() => {
    const width = window.innerWidth;
    const viewport = width < 768 ? "mobile" : width < 1280 ? "tablet" : "desktop";
    const theme =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "dark"
        : "light";

    // Daily-rotated anonymous session hash (sessionStorage only — zero cookies/PII)
    const today = new Date().toISOString().slice(0, 10);
    const storageKey = "ecotrack-anon-sid";
    let sessionHash: string | null = null;
    try {
      const existing = window.sessionStorage.getItem(storageKey);
      if (existing && existing.startsWith(`${today}:`)) {
        sessionHash = existing;
      } else {
        const rand =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
            : Math.random().toString(36).slice(2, 12);
        sessionHash = `${today}:${rand}`;
        window.sessionStorage.setItem(storageKey, sessionHash);
      }
    } catch {
      sessionHash = null;
    }

    const startedAt = Date.now();
    let durationSent = false;
    const sendDuration = () => {
      if (durationSent) return;
      const durationSec = Math.round((Date.now() - startedAt) / 1000);
      if (durationSec < 2) return;
      durationSent = true;
      const payload = JSON.stringify({
        route: pathname,
        viewport,
        theme,
        sessionHash,
        durationSec,
      });
      if (typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon(
          "/api/analytics/track",
          new Blob([payload], { type: "application/json" })
        );
      }
    };

    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ route: pathname, viewport, theme, sessionHash }),
      keepalive: true,
    }).catch(() => {
      // Ignore analytics network errors
    });

    const onVisibility = () => {
      if (document.visibilityState === "hidden") sendDuration();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      sendDuration();
    };
  }, [pathname]);

  const toggleTheme = () => {
    const nextTheme = dark ? "light" : "dark";
    if (nextTheme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `ecotrack-theme=${nextTheme}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  };

  const isMoreActive = MORE_MENU_LINKS.some((item) => {
    if (item.href === "/settings/notifications") {
      return pathname.startsWith("/settings/notifications");
    }
    return isNavActive(pathname, item.href);
  });

  const accountLabel =
    !loading && !profile ? t("common.signIn") : t("nav.account");
  const roleLabel = tEnum("role", role);

  return (
    <div className="flex min-h-screen flex-col bg-bg-page text-text-primary">
      {/* Top App Bar (Mobile 56px / Tablet+Desktop 64px) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-bg-chrome text-text-on-chrome">
        <div className="mx-auto flex min-h-14 max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-2 md:min-h-16 md:flex-nowrap md:gap-4 md:px-6 md:py-0 xl:px-20">
          <Link
            href="/"
            className={`flex min-h-[44px] min-w-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight text-text-on-chrome ${DARK_FOCUS}`}
          >
            <span
              className="h-6 w-6 shrink-0 rounded-full bg-brand-accent"
              aria-hidden
            />
            <span className="truncate">{t("common.brandName")}</span>
          </Link>

          {/* Tablet + Desktop Navigation */}
          <nav
            aria-label={t("nav.primaryAria")}
            className="hidden md:flex items-center gap-3 text-sm font-medium lg:gap-5"
          >
            {DESKTOP_NAV_LINKS.map((link) => {
              const active = isNavActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "shrink-0 whitespace-nowrap transition-colors",
                    DARK_FOCUS,
                    active
                      ? "text-white underline decoration-brand-accent decoration-2 underline-offset-8"
                      : "text-slate-300 hover:text-white",
                  ].join(" ")}
                >
                  {t(link.labelKey)}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5">
            <div className="hidden lg:block">
              <LanguageSwitcher variant="header" />
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? t("nav.switchToLight") : t("nav.switchToDark")}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer ${DARK_FOCUS}`}
            >
              {dark ? (
                <Sun className="h-4 w-4" aria-hidden />
              ) : (
                <Moon className="h-4 w-4" aria-hidden />
              )}
            </button>
            <span
              className="hidden lg:inline-flex rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.5px] text-white whitespace-nowrap"
              aria-label={t("nav.currentRole", { role: roleLabel })}
            >
              {roleLabel}
            </span>
            <Link
              href="/account"
              aria-current={isNavActive(pathname, "/account") ? "page" : undefined}
              className={`inline-flex min-h-[40px] items-center whitespace-nowrap text-sm font-medium text-slate-200 hover:text-white transition-colors ${DARK_FOCUS}`}
            >
              {accountLabel}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="flex-1 min-w-0 overflow-x-hidden [&_a]:scroll-mb-24 [&_button]:scroll-mb-24"
      >
        {children}
      </main>

      {/* Site-Wide Footer (Mobile + Tablet + Desktop) */}
      <footer className="border-t border-white/10 bg-bg-chrome pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-text-on-chrome md:pb-8">
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[1.5fr_1fr_1fr] md:gap-8">
            <div className="col-span-2 space-y-3 md:col-span-1">
              <p className="font-display text-base font-bold text-white">
                {t("common.brandName")}
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-slate-300">
                {t("footer.description")}
              </p>
              <div className="pt-1 lg:hidden">
                <LanguageSwitcher variant="header" />
              </div>
            </div>

            <nav aria-label={t("footer.exploreAria")} className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.5px] text-slate-300">
                {t("footer.exploreHeading")}
              </h2>
              <ul className="space-y-0 text-sm md:space-y-1">
                {FOOTER_EXPLORE_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`inline-flex min-h-[40px] items-center py-1 text-slate-200 hover:text-white hover:underline md:min-h-0 ${DARK_FOCUS}`}
                    >
                      {t(link.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label={t("footer.resourcesAria")} className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.5px] text-slate-300">
                {t("footer.resourcesHeading")}
              </h2>
              <ul className="space-y-0 text-sm md:space-y-1">
                {FOOTER_RESOURCE_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`inline-flex min-h-[40px] items-center py-1 text-slate-200 hover:text-white hover:underline md:min-h-0 ${DARK_FOCUS}`}
                    >
                      {t(link.labelKey)}
                    </Link>
                  </li>
                ))}
                <li>
                  <TelegramJoinButton variant="footer" className={DARK_FOCUS} />
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (64px + safe-area fixed) */}
      <nav
        aria-label={t("nav.mobileBottomAria")}
        className="fixed inset-x-0 bottom-0 z-40 grid min-h-16 grid-cols-5 border-t border-border-default bg-bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {MOBILE_PRIMARY_TABS.map(({ href, labelKey, Icon }) => {
          const active = isNavActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={[
                "flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                active ? "text-text-link" : "text-text-secondary hover:text-text-primary",
              ].join(" ")}
            >
              <Icon className="h-5 w-5" aria-hidden />
              <span className="truncate max-w-full px-1">{t(labelKey)}</span>
            </Link>
          );
        })}

        <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label={t("nav.moreNavLabel")}
              aria-expanded={moreOpen}
              className={[
                "flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer",
                isMoreActive || moreOpen
                  ? "text-text-link"
                  : "text-text-secondary hover:text-text-primary",
              ].join(" ")}
            >
              <Menu className="h-5 w-5" aria-hidden />
              <span>{t("nav.more")}</span>
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] backdrop-blur-[1px] md:hidden" />
            <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-border-default bg-bg-surface p-4 pb-[calc(2rem+env(safe-area-inset-bottom))] shadow-lg md:hidden">
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <Dialog.Title className="font-display text-lg font-semibold text-text-primary">
                  {t("nav.morePages")}
                </Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label={t("nav.closeNavMenu")}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                </Dialog.Close>
              </div>
              <div className="mb-3 space-y-1.5 px-1">
                <div className="text-xs font-medium text-text-secondary">
                  {t("common.language")}
                </div>
                <LanguageSwitcher variant="surface" />
              </div>
              <nav aria-label={t("nav.moreNavAria")}>
                <ul className="divide-y divide-border-default">
                  {MORE_MENU_LINKS.map(({ href, labelKey, Icon }) => {
                    const active =
                      href === "/settings/notifications"
                        ? pathname.startsWith("/settings/notifications")
                        : isNavActive(pathname, href);
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMoreOpen(false)}
                          className={[
                            "flex min-h-[48px] items-center gap-3 rounded-lg px-2 text-sm font-medium transition-colors",
                            active
                              ? "text-text-link bg-bg-accent-tint"
                              : "text-text-primary hover:bg-bg-subtle",
                          ].join(" ")}
                        >
                          <Icon className="h-5 w-5 shrink-0" aria-hidden />
                          <span>{t(labelKey)}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </nav>
    </div>
  );
}
