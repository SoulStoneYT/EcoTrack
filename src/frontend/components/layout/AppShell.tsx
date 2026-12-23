"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  MapPin,
  Star,
  Bell,
  User,
  Moon,
  Sun,
} from "lucide-react";
import { useUserRole } from "@/frontend/context/RoleContext";

const DESKTOP_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/satellite", label: "Satellite" },
  { href: "/analytics", label: "Analytics" },
  { href: "/directory", label: "Directory" },
];

const MOBILE_TABS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/explore", label: "Explore", Icon: MapPin },
  { href: "/dashboard", label: "Following", Icon: Star },
  { href: "/alerts", label: "Alerts", Icon: Bell },
  { href: "/account", label: "Account", Icon: User },
];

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
  const { role } = useUserRole();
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
    if (dark) {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg-page text-text-primary">
      {/* Top App Bar (Mobile 56px / Tablet+Desktop 64px) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-bg-brand text-text-on-brand">
        <div className="mx-auto flex min-h-14 max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-2 md:min-h-16 md:flex-nowrap md:px-6 md:py-0 xl:px-20">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight text-text-on-brand"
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
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {DESKTOP_NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "text-white underline decoration-brand-accent decoration-2 underline-offset-8"
                      : "text-slate-300 hover:text-white transition-colors"
                  }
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              {dark ? (
                <Sun className="h-4 w-4" aria-hidden />
              ) : (
                <Moon className="h-4 w-4" aria-hidden />
              )}
            </button>
            <Link
              href="/account"
              className="flex items-center gap-2 text-sm font-medium text-slate-200 hover:text-white"
            >
              <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.5px] text-white">
                {role}
              </span>
              <span>Account</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="flex-1 min-w-0 overflow-x-hidden pb-24 md:pb-0 [&_a]:scroll-mb-20 [&_button]:scroll-mb-20"
      >
        {children}
      </main>

      {/* Desktop / Tablet Footer */}
      <footer className="hidden md:block bg-bg-brand text-text-on-brand">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-6 py-8 md:flex-row md:items-center md:justify-between xl:px-20">
          <p className="font-display text-base font-bold">EcoTrack</p>
          <p className="max-w-xl text-xs text-slate-300">
            Data sources: IoT sensors and Sentinel-2 satellite imagery. Readings
            are monitoring information, not a certification that water is safe.
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (64px fixed) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-border-default bg-bg-surface md:hidden"
      >
        {MOBILE_TABS.map(({ href, label, Icon }) => {
          const active = pathname === href;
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
      </nav>
    </div>
  );
}
