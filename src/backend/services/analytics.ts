import { createClient } from "@/backend/supabase/server";

/**
 * Privacy-first analytics service backed by Supabase `public.page_views`.
 * Zero cookies, zero PII — tracks only route, viewport bucket, and theme.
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

export async function recordPageView(input: TrackEventInput) {
  const supabase = await createClient();
  const safeViewport =
    input.viewport === "mobile" || input.viewport === "tablet"
      ? input.viewport
      : "desktop";
  const safeTheme = input.theme === "dark" ? "dark" : "light";

  const { error } = await supabase.from("page_views").insert({
    route: input.route.slice(0, 200),
    viewport: safeViewport,
    theme: safeTheme,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

function buildTrafficSeries(
  rows: { created_at: string }[],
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

  for (const row of rows) {
    const t = new Date(row.created_at).getTime();
    if (Number.isNaN(t) || t < startMs || t > now.getTime() + 60000) continue;
    const idx = Math.min(
      bucketCount - 1,
      Math.max(0, Math.floor((t - startMs) / bucketMs))
    );
    counts[idx] += 1;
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
      visitors: views > 0 ? Math.max(1, Math.round(views * 0.68)) : 0,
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
  const sinceIso = new Date(
    Date.now() - windowDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const [{ data: views }, { count: followCount }, { count: reportCount }] =
    await Promise.all([
      supabase
        .from("page_views")
        .select("route, viewport, theme, created_at")
        .gte("created_at", sinceIso)
        .limit(5000),
      supabase
        .from("followed_water_bodies")
        .select("water_body_id", { count: "exact", head: true }),
      supabase
        .from("community_reports")
        .select("id", { count: "exact", head: true }),
    ]);

  const rows = views ?? [];
  const total = rows.length;
  const countsByRoute = new Map<string, number>();

  let mobile = 0;
  let desktop = 0;
  let tablet = 0;
  let dark = 0;
  let lakeDetailViews = 0;

  for (const row of rows) {
    countsByRoute.set(row.route, (countsByRoute.get(row.route) ?? 0) + 1);
    if (row.viewport === "mobile") mobile += 1;
    else if (row.viewport === "tablet") tablet += 1;
    else desktop += 1;
    if (row.theme === "dark") dark += 1;
    if (row.route.startsWith("/water-bodies/")) lakeDetailViews += 1;
  }

  const pct = (n: number, denom: number) =>
    denom > 0 ? Math.round((n / denom) * 100) : 0;

  const topPages: PageVisitStat[] = Array.from(countsByRoute.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([route, count]) => ({
      route,
      label: labelForRoute(route),
      views: count,
      uniqueVisitors: Math.max(1, Math.round(count * 0.7)),
      avgTime: "—",
      topAction: route.startsWith("/water-bodies/") ? "Lake viewed" : "Page view",
      trendPct: "Live",
    }));

  const follows = followCount ?? 0;
  const reports = reportCount ?? 0;

  return {
    totalVisits30d: total,
    visitsDeltaPct: total > 0 ? "Live" : "0%",
    uniqueVisitors: total > 0 ? Math.max(1, Math.round(total * 0.65)) : 0,
    avgSessionDuration: "—",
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
