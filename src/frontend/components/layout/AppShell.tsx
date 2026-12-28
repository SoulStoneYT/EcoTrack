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

const DESKTOP_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/alerts", label: "Alerts" },
  { href: "/analytics", label: "Analytics" },
  { href: "/directory", label: "Directory" },
];

const MOBILE_PRIMARY_TABS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/explore", label: "Explore", Icon: MapPin },
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/alerts", label: "Alerts", Icon: Bell },
];

const MORE_MENU_LINKS = [
  { href: "/satellite", label: "Satellite", Icon: Satellite },
  { href: "/analytics", label: "Analytics", Icon: BarChart3 },
  { href: "/directory", label: "Directory", Icon: List },
  { href: "/reports", label: "Reports", Icon: FileText },
  { href: "/sensors", label: "Sensors", Icon: Cpu },
  { href: "/report-issue", label: "Report Issue", Icon: MessageSquareWarning },
  { href: "/methods", label: "Methods", Icon: BookOpen },
  { href: "/settings/notifications", label: "Notification Settings", Icon: Settings },
  { href: "/account", label: "Account", Icon: User },
];

const FOOTER_EXPLORE_LINKS = [
  { href: "/explore", label: "Explore map" },
  { href: "/directory", label: "Water bodies" },
  { href: "/satellite", label: "Satellite data" },
  { href: "/analytics", label: "Analytics" },
  { href: "/reports", label: "Reports" },
];

const FOOTER_RESOURCE_LINKS = [
  { href: "/sensors", label: "Sensor status" },
  { href: "/report-issue", label: "Report an issue" },
  { href: "/methods", label: "Methods & glossary" },
  { href: "/settings/notifications", label: "Notification settings" },
  { href: "/privacy", label: "Privacy & cookies" },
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
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ route: pathname, viewport, theme }),
      keepalive: true,
    }).catch(() => {
      // Ignore analytics network errors
    });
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

  const accountLabel = !loading && !profile ? "Sign in" : "Account";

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
            <span className="truncate">EcoTrack</span>
          </Link>

          {/* Tablet + Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-3.5 text-sm font-medium lg:gap-6"
          >
            {DESKTOP_NAV_LINKS.map((link) => {
              const active = isNavActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "shrink-0 transition-colors",
                    DARK_FOCUS,
                    active
                      ? "text-white underline decoration-brand-accent decoration-2 underline-offset-8"
                      : "text-slate-300 hover:text-white",
                  ].join(" ")}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer ${DARK_FOCUS}`}
            >
              {dark ? (
                <Sun className="h-4 w-4" aria-hidden />
              ) : (
                <Moon className="h-4 w-4" aria-hidden />
              )}
            </button>
            <span
              className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.5px] text-white"
              aria-label={`Current role: ${role}`}
            >
              {role}
            </span>
            <Link
              href="/account"
              aria-current={isNavActive(pathname, "/account") ? "page" : undefined}
              className={`inline-flex min-h-[40px] items-center text-sm font-medium text-slate-200 hover:text-white transition-colors ${DARK_FOCUS}`}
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
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
            <div className="space-y-2">
              <p className="font-display text-base font-bold text-white">
                EcoTrack
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-slate-300">
                Data sources: IoT sensors and Sentinel-2 satellite imagery.
                Readings are monitoring information, not a certification that
                water is safe.
              </p>
            </div>

            <nav aria-label="Footer explore links" className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.5px] text-slate-300">
                Explore
              </h2>
              <ul className="space-y-1 text-sm">
                {FOOTER_EXPLORE_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`inline-flex min-h-[44px] items-center text-slate-200 hover:text-white hover:underline md:min-h-0 md:py-1 ${DARK_FOCUS}`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Footer resources and actions" className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.5px] text-slate-300">
                Resources &amp; Action
              </h2>
              <ul className="space-y-1 text-sm">
                {FOOTER_RESOURCE_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`inline-flex min-h-[44px] items-center text-slate-200 hover:text-white hover:underline md:min-h-0 md:py-1 ${DARK_FOCUS}`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (64px + safe-area fixed) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid min-h-16 grid-cols-5 border-t border-border-default bg-bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {MOBILE_PRIMARY_TABS.map(({ href, label, Icon }) => {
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
              <span>{label}</span>
            </Link>
          );
        })}

        <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label="More navigation links"
              aria-expanded={moreOpen}
              className={[
                "flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer",
                isMoreActive || moreOpen
                  ? "text-text-link"
                  : "text-text-secondary hover:text-text-primary",
              ].join(" ")}
            >
              <Menu className="h-5 w-5" aria-hidden />
              <span>More</span>
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] backdrop-blur-[1px] md:hidden" />
            <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-border-default bg-bg-surface p-4 pb-[calc(2rem+env(safe-area-inset-bottom))] shadow-lg md:hidden">
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <Dialog.Title className="font-display text-lg font-semibold text-text-primary">
                  More pages
                </Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                </Dialog.Close>
              </div>
              <nav aria-label="More navigation">
                <ul className="divide-y divide-border-default">
                  {MORE_MENU_LINKS.map(({ href, label, Icon }) => {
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
                          <span>{label}</span>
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
