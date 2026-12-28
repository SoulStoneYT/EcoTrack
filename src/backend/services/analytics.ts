import { createClient } from "@/backend/supabase/server";

/**
 * Privacy-first analytics service backed by Supabase `public.page_views`.
 * Zero cookies, zero PII — tracks route, viewport bucket, theme, daily-rotated
 * anonymous session hash, and optional duration in seconds.
 */

export interface PageVisitStat {
  route: string;
  label: string;
  views: number;
  uniqueVisitors: number;
  avgTime: string;
  topAction: string;
  trendPct: string;
}

export interface TrafficPoint {
  label: string;
  iso: string;
  views: number;
  visitors: number;
}

export interface SiteAnalyticsSummary {
  totalVisits30d: number;
  visitsDeltaPct: string;
  uniqueVisitors: number;
  avgSessionDuration: string;
  citizenActions: number;
  deviceSplit: { mobilePct: number; desktopPct: number; tabletPct: number };
  themeSplit: { lightPct: number; darkPct: number };
  funnel: {
    visits: number;
    lakeDetailViews: number;
    followsSubscribed: number;
    communityReports: number;
  };
  topPages: PageVisitStat[];
  trafficSeries: TrafficPoint[];
  liveTrackedViews: number;
}

export interface TrackEventInput {
  route: string;
  viewport: "mobile" | "tablet" | "desktop";
  theme: "light" | "dark";
  sessionHash?: string | null;
  durationSec?: number | null;
}

const ROUTE_LABELS: Record<string, string> = {
  "/": "EcoTrack Home",
  "/explore": "GIS Explore Map",
  "/satellite": "Satellite Explorer (NDCI)",
  "/analytics": "Water Quality Analytics",
  "/directory": "Water Bodies Directory",
  "/sensors": "Public Sensor Status",
  "/alerts": "My Alerts",
  "/reports": "Reports Archive",
  "/report-issue": "Submit Community Report",
};

function labelForRoute(route: string): string {
  if (ROUTE_LABELS[route]) return ROUTE_LABELS[route];
  if (route.startsWith("/water-bodies/")) {
    const slug = route.replace("/water-bodies/", "").replace(/-/g, " ");
    return slug.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  if (route.startsWith("/reports/")) {
    return "Water Quality Report";
  }
  return route;
}

function formatDuration(sec: number | null): string {
  if (sec === null || !Number.isFinite(sec) || sec <= 0) return "—";
  const rounded = Math.round(sec);
  if (rounded < 60) return `${rounded}s`;
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}m ${s}s`;
}

function formatTrend(current: number, previous: number): string {
  if (previous <= 0) {
    return current > 0 ? "New" : "0%";
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}%`;
}

export async function recordPageView(input: TrackEventInput) {
  const supabase = await createClient();
  const safeViewport =
    input.viewport === "mobile" || input.viewport === "tablet"
      ? input.viewport
      : "desktop";
  const safeTheme = input.theme === "dark" ? "dark" : "light";
  const safeSession =
    typeof input.sessionHash === "string" && input.sessionHash.trim()
      ? input.sessionHash.trim().slice(0, 64)
      : null;
  const safeDuration =
    typeof input.durationSec === "number" &&
    Number.isFinite(input.durationSec) &&
    input.durationSec >= 0 &&
    input.durationSec <= 86400
      ? Math.round(input.durationSec)
      : null;

  const { error } = await supabase.from("page_views").insert({
    route: input.route.slice(0, 200),
    viewport: safeViewport,
    theme: safeTheme,
    session_hash: safeSession,
    duration_sec: safeDuration,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

function buildTrafficSeries(
  rows: { created_at: string; session_hash: string | null }[],
  range: string
): TrafficPoint[] {
  const now = new Date();
  const isHourly = range === "24 h" || range === "24h";
  const bucketCount = isHourly
    ? 12
    : range === "7 d" || range === "7d"
      ? 7
      : range === "90 d" || range === "90d"
        ? 12
        : 14;
  const totalWindowMs = isHourly
    ? 24 * 60 * 60 * 1000
    : range === "7 d" || range === "7d"
      ? 7 * 24 * 60 * 60 * 1000
      : range === "90 d" || range === "90d"
        ? 90 * 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;

  const bucketMs = totalWindowMs / bucketCount;
  const startMs = now.getTime() - totalWindowMs;
  const counts = new Array<number>(bucketCount).fill(0);
  const sessions = Array.from({ length: bucketCount }, () => new Set<string>());

  for (const row of rows) {
    const t = new Date(row.created_at).getTime();
    if (Number.isNaN(t) || t < startMs || t > now.getTime() + 60000) continue;
    const idx = Math.min(
      bucketCount - 1,
      Math.max(0, Math.floor((t - startMs) / bucketMs))
    );
    counts[idx] += 1;
    if (row.session_hash) sessions[idx].add(row.session_hash);
  }

  return counts.map((views, i) => {
    const bucketDate = new Date(startMs + (i + 1) * bucketMs);
    const label = isHourly
      ? bucketDate.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      : bucketDate.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        });
    return {
      label,
      iso: bucketDate.toISOString(),
      views,
      visitors: sessions[i].size,
    };
  });
}

export async function getSiteAnalyticsSummary(
  range = "30 d"
): Promise<SiteAnalyticsSummary> {
  const supabase = await createClient();
  const windowDays =
    range === "24 h" || range === "24h"
      ? 1
      : range === "7 d" || range === "7d"
        ? 7
        : range === "90 d" || range === "90d"
          ? 90
          : 30;
  const windowMs = windowDays * 24 * 60 * 60 * 1000;
  const sinceIso = new Date(Date.now() - windowMs).toISOString();
  const prevSinceIso = new Date(Date.now() - windowMs * 2).toISOString();

  const [
    { data: views },
    { data: prevViews },
    { count: followCount },
    { count: reportCount },
  ] = await Promise.all([
    supabase
      .from("page_views")
      .select("route, viewport, theme, session_hash, duration_sec, created_at")
      .gte("created_at", sinceIso)
      .limit(5000),
    supabase
      .from("page_views")
      .select("route")
      .gte("created_at", prevSinceIso)
      .lt("created_at", sinceIso)
      .limit(5000),
    supabase
      .from("followed_water_bodies")
      .select("water_body_id", { count: "exact", head: true }),
    supabase
      .from("community_reports")
      .select("id", { count: "exact", head: true }),
  ]);

  const rows = views ?? [];
  const prevRows = prevViews ?? [];
  const total = rows.length;

  const countsByRoute = new Map<string, number>();
  const prevCountsByRoute = new Map<string, number>();
  const sessionsByRoute = new Map<string, Set<string>>();
  const durationByRoute = new Map<string, number[]>();
  const allSessions = new Set<string>();
  const allDurations: number[] = [];

  for (const r of prevRows) {
    prevCountsByRoute.set(r.route, (prevCountsByRoute.get(r.route) ?? 0) + 1);
  }

  let mobile = 0;
  let desktop = 0;
  let tablet = 0;
  let dark = 0;
  let lakeDetailViews = 0;

  for (const row of rows) {
    countsByRoute.set(row.route, (countsByRoute.get(row.route) ?? 0) + 1);
    if (row.session_hash) {
      allSessions.add(row.session_hash);
      if (!sessionsByRoute.has(row.route)) sessionsByRoute.set(row.route, new Set());
      sessionsByRoute.get(row.route)!.add(row.session_hash);
    }
    if (typeof row.duration_sec === "number" && row.duration_sec > 0) {
      allDurations.push(row.duration_sec);
      if (!durationByRoute.has(row.route)) durationByRoute.set(row.route, []);
      durationByRoute.get(row.route)!.push(row.duration_sec);
    }

    if (row.viewport === "mobile") mobile += 1;
    else if (row.viewport === "tablet") tablet += 1;
    else desktop += 1;
    if (row.theme === "dark") dark += 1;
    if (row.route.startsWith("/water-bodies/")) lakeDetailViews += 1;
  }

  const pct = (n: number, denom: number) =>
    denom > 0 ? Math.round((n / denom) * 100) : 0;
  const mean = (arr: number[]) =>
    arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : null;

  const topPages: PageVisitStat[] = Array.from(countsByRoute.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([route, count]) => ({
      route,
      label: labelForRoute(route),
      views: count,
      uniqueVisitors: sessionsByRoute.get(route)?.size ?? 0,
      avgTime: formatDuration(mean(durationByRoute.get(route) ?? [])),
      topAction: route.startsWith("/water-bodies/") ? "Lake viewed" : "Page view",
      trendPct: formatTrend(count, prevCountsByRoute.get(route) ?? 0),
    }));

  const follows = followCount ?? 0;
  const reports = reportCount ?? 0;

  return {
    totalVisits30d: total,
    visitsDeltaPct: formatTrend(total, prevRows.length),
    uniqueVisitors: allSessions.size,
    avgSessionDuration: formatDuration(mean(allDurations)),
    citizenActions: follows + reports,
    deviceSplit: {
      mobilePct: total > 0 ? pct(mobile, total) : 0,
      desktopPct: total > 0 ? pct(desktop, total) : 0,
      tabletPct: total > 0 ? pct(tablet, total) : 0,
    },
    themeSplit: {
      lightPct: total > 0 ? 100 - pct(dark, total) : 100,
      darkPct: total > 0 ? pct(dark, total) : 0,
    },
    funnel: {
      visits: total,
      lakeDetailViews,
      followsSubscribed: follows,
      communityReports: reports,
    },
    topPages,
    trafficSeries: buildTrafficSeries(rows, range),
    liveTrackedViews: total,
  };
}
