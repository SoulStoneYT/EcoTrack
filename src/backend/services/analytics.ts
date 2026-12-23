/**
 * Analytics service for EcoTrack.
 * Tracks per-session page views in memory and merges them with baseline
 * 30-day metrics for the admin analytics dashboard.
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
  liveTrackedViews: number;
}

export interface TrackEventInput {
  route: string;
  viewport: "mobile" | "tablet" | "desktop";
  theme: "light" | "dark";
}

// In-memory counters for the current server session (ready to swap for DB)
let sessionTrackedViews = 0;
const routeCounts = new Map<string, number>();

export function recordPageView(input: TrackEventInput) {
  sessionTrackedViews += 1;
  routeCounts.set(input.route, (routeCounts.get(input.route) ?? 0) + 1);
  return { ok: true, sessionTrackedViews };
}

export function getSiteAnalyticsSummary(): SiteAnalyticsSummary {
  const basePages: PageVisitStat[] = [
    {
      route: "/water-bodies/powai-lake",
      label: "Powai Lake Detail",
      views: 6140 + (routeCounts.get("/water-bodies/powai-lake") ?? 0),
      uniqueVisitors: 2840,
      avgTime: "4m 18s",
      topAction: "312 Follows",
      trendPct: "+18.4%",
    },
    {
      route: "/explore",
      label: "GIS Explore Map",
      views: 4820 + (routeCounts.get("/explore") ?? 0),
      uniqueVisitors: 2310,
      avgTime: "3m 54s",
      topAction: "2,910 Map clicks",
      trendPct: "+11.2%",
    },
    {
      route: "/reports/november-summary-powai-lake",
      label: "November Summary Report",
      views: 2190 + (routeCounts.get("/reports/november-summary-powai-lake") ?? 0),
      uniqueVisitors: 1420,
      avgTime: "5m 10s",
      topAction: "640 PDF downloads",
      trendPct: "+9.6%",
    },
    {
      route: "/satellite",
      label: "Satellite Explorer (NDCI)",
      views: 1540 + (routeCounts.get("/satellite") ?? 0),
      uniqueVisitors: 910,
      avgTime: "3m 12s",
      topAction: "890 NDCI views",
      trendPct: "+24.1%",
    },
    {
      route: "/",
      label: "EcoTrack Home",
      views: 3730 + (routeCounts.get("/") ?? 0),
      uniqueVisitors: 1980,
      avgTime: "2m 05s",
      topAction: "1,420 Searches",
      trendPct: "+12.8%",
    },
  ];

  return {
    totalVisits30d: 18420 + sessionTrackedViews,
    visitsDeltaPct: "+14.2%",
    uniqueVisitors: 6890,
    avgSessionDuration: "3m 42s",
    citizenActions: 1240,
    deviceSplit: { mobilePct: 64, desktopPct: 29, tabletPct: 7 },
    themeSplit: { lightPct: 82, darkPct: 18 },
    funnel: {
      visits: 18420 + sessionTrackedViews,
      lakeDetailViews: 9410,
      followsSubscribed: 828,
      communityReports: 412,
    },
    topPages: basePages,
    liveTrackedViews: sessionTrackedViews,
  };
}
