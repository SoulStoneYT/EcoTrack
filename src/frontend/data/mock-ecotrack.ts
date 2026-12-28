/**
 * Domain types and mock dataset for EcoTrack.
 * Covers water bodies, ESP32 sensor nodes, Sentinel-2 satellite summaries,
 * compliance checks (WHO / CPCB Class C), alerts, and audit events.
 */

export type WaterStatus =
  | "good"
  | "warning"
  | "critical"
  | "nodata"
  | "offline"
  | "info";

export type SourceType = "IoT + Satellite" | "IoT sensor" | "Satellite only";

export interface WaterReading {
  parameter: "TDS" | "Turbidity" | "Temperature";
  value: string;
  unit: string;
  updatedAt: string;
  calibrationStatus: "Calibrated" | "Calibration due";
}

export interface WaterBody {
  id: string;
  slug: string;
  name: string;
  type: "Lake" | "Reservoir" | "River" | "Pond";
  location: string;
  status: WaterStatus;
  sourceType: SourceType;
  dataMode?: "hardware" | "simulated" | "satellite";
  freshness: "Current" | "Stale" | "Offline";
  wqi: number;
  updatedAt: string;
  nodeId?: string;
  readings: WaterReading[];
  satellite: {
    acquiredAt: string;
    waterExtentHa: string;
    cloudCoverPct: number;
    previewImageUrl?: string | null;
  };
  coordinates: {
    lat: number;
    lng: number;
  };
}

export interface AlertItem {
  id: string;
  severity: "warning" | "critical";
  title: string;
  body: string;
  timestamp: string;
  waterBodyName: string;
  waterBodySlug: string;
  unread: boolean;
  mlAnomaly?: {
    model: string;
    label: string;
    score: number;
    delta: string;
  };
}

export interface ReportSummary {
  id: string;
  slug: string;
  periodLabel: string;
  title: string;
  summary: string;
  waterBodyName: string;
  verifiedBySystem: boolean;
  publishedAt: string;
}

export interface Esp32Node {
  id: string;
  waterBodyName: string;
  status: "good" | "warning" | "offline";
  rssiDbm: number;
  batteryVolts: number;
  bufferedQueue: number;
  firmwareVersion: string;
  lastSeen: string;
  calibratedAt: string;
  thresholds: string;
  coordinates: { lat: number; lng: number };
  samplingInterval: "30s" | "1m" | "5m" | "15m" | "30m";
  activeProbes: { temperature: boolean; tds: boolean; turbidity: boolean };
}

export interface ComplianceCheck {
  parameter: string;
  measured: string;
  limit: string;
  standard: "WHO" | "CPCB Class C";
  status: "Breached" | "Compliant";
}

export interface RemediationStep {
  step: number;
  action: string;
  priority: "Immediate" | "24h" | "Field Verification";
  assignee: "Field Tech" | "Admin";
}

export interface AuditEvent {
  id: string;
  event: string;
  target: string;
  actor: string;
  severity: WaterStatus;
  timestamp: string;
}

export const WATER_BODIES: WaterBody[] = [
  {
    id: "wb-powai",
    slug: "powai-lake",
    name: "Powai Lake",
    type: "Lake",
    location: "Mumbai, Maharashtra",
    status: "good",
    sourceType: "IoT + Satellite",
    freshness: "Current",
    wqi: 84,
    updatedAt: "12 min ago",
    nodeId: "esp32-powai-n02",
    readings: [
      {
        parameter: "TDS",
        value: "320",
        unit: "ppm",
        updatedAt: "12 min ago",
        calibrationStatus: "Calibrated",
      },
      {
        parameter: "Turbidity",
        value: "4.2",
        unit: "NTU",
        updatedAt: "12 min ago",
        calibrationStatus: "Calibrated",
      },
      {
        parameter: "Temperature",
        value: "26.4",
        unit: "°C",
        updatedAt: "12 min ago",
        calibrationStatus: "Calibrated",
      },
    ],
    satellite: {
      acquiredAt: "12 Dec",
      waterExtentHa: "210 ha",
      cloudCoverPct: 8,
    },
    coordinates: { lat: 19.1268, lng: 72.9056 },
  },
  {
    id: "wb-vihar",
    slug: "vihar-lake",
    name: "Vihar Lake",
    type: "Lake",
    location: "Mumbai, Maharashtra",
    status: "warning",
    sourceType: "IoT + Satellite",
    freshness: "Current",
    wqi: 62,
    updatedAt: "18 min ago",
    nodeId: "esp32-vihar-n04",
    readings: [
      {
        parameter: "TDS",
        value: "410",
        unit: "ppm",
        updatedAt: "18 min ago",
        calibrationStatus: "Calibrated",
      },
      {
        parameter: "Turbidity",
        value: "6.8",
        unit: "NTU",
        updatedAt: "18 min ago",
        calibrationStatus: "Calibration due",
      },
      {
        parameter: "Temperature",
        value: "27.1",
        unit: "°C",
        updatedAt: "18 min ago",
        calibrationStatus: "Calibrated",
      },
    ],
    satellite: {
      acquiredAt: "12 Dec",
      waterExtentHa: "726 ha",
      cloudCoverPct: 11,
    },
    coordinates: { lat: 19.1462, lng: 72.9114 },
  },
  {
    id: "wb-tulsi",
    slug: "tulsi-reservoir",
    name: "Tulsi Reservoir",
    type: "Reservoir",
    location: "Mumbai, Maharashtra",
    status: "good",
    sourceType: "Satellite only",
    freshness: "Current",
    wqi: 88,
    updatedAt: "12 Dec",
    readings: [],
    satellite: {
      acquiredAt: "12 Dec",
      waterExtentHa: "142 ha",
      cloudCoverPct: 8,
    },
    coordinates: { lat: 19.1894, lng: 72.9201 },
  },
];

export const ALERTS: AlertItem[] = [
  {
    id: "alt-1",
    severity: "warning",
    title: "Turbidity above normal range",
    body: "Possible anomaly in the latest readings. This is not yet a confirmed incident.",
    timestamp: "Today, 09:42",
    waterBodyName: "Powai Lake",
    waterBodySlug: "powai-lake",
    unread: true,
  },
  {
    id: "alt-2",
    severity: "critical",
    title: "TDS above critical threshold",
    body: "Possible anomaly in the latest readings. This is not yet a confirmed incident.",
    timestamp: "Today, 09:42",
    waterBodyName: "Powai Lake",
    waterBodySlug: "powai-lake",
    unread: true,
    mlAnomaly: {
      model: "Isolation Forest",
      label: "Chemical Dumping Anomaly",
      score: 0.91,
      delta: "TDS +180 ppm in 15m",
    },
  },
];

export const REPORTS: ReportSummary[] = [
  {
    id: "rep-nov-2026",
    slug: "november-summary-powai-lake",
    periodLabel: "Monthly report",
    title: "November summary – Powai Lake",
    summary:
      "Trends, alerts and satellite changes for the period, in plain language.",
    waterBodyName: "Powai Lake",
    verifiedBySystem: true,
    publishedAt: "December 2026",
  },
];

export const ESP32_NODES: Esp32Node[] = [
  {
    id: "esp32-powai-n02",
    waterBodyName: "Powai Lake",
    status: "good",
    rssiDbm: -64,
    batteryVolts: 3.92,
    bufferedQueue: 0,
    firmwareVersion: "v1.4.2",
    lastSeen: "2 min ago",
    calibratedAt: "12 Dec",
    thresholds: "TDS < 500 ppm · Turb < 5 NTU",
    coordinates: { lat: 19.1268, lng: 72.9056 },
    samplingInterval: "5m",
    activeProbes: { temperature: true, tds: true, turbidity: true },
  },
  {
    id: "esp32-vihar-n04",
    waterBodyName: "Vihar Lake",
    status: "offline",
    rssiDbm: -91,
    batteryVolts: 3.41,
    bufferedQueue: 14,
    firmwareVersion: "v1.4.1",
    lastSeen: "6h 18m ago",
    calibratedAt: "28 Nov",
    thresholds: "TDS < 500 ppm · Turb < 5 NTU",
    coordinates: { lat: 19.1462, lng: 72.9114 },
    samplingInterval: "15m",
    activeProbes: { temperature: true, tds: true, turbidity: false },
  },
];

export const COMPLIANCE_CHECKS: ComplianceCheck[] = [
  {
    parameter: "Turbidity",
    measured: "6.8 NTU",
    limit: "≤ 5.0 NTU",
    standard: "WHO",
    status: "Breached",
  },
  {
    parameter: "TDS",
    measured: "320 ppm",
    limit: "≤ 500 ppm",
    standard: "CPCB Class C",
    status: "Compliant",
  },
];

export const REMEDIATION_PLAN: RemediationStep[] = [
  {
    step: 1,
    action: "Isolate stormwater inlet and collect grab sample for lab confirmation.",
    priority: "Immediate",
    assignee: "Field Tech",
  },
  {
    step: 2,
    action: "Cross-check optical turbidity probe against 0 NTU calibration standard.",
    priority: "24h",
    assignee: "Field Tech",
  },
  {
    step: 3,
    action: "Issue public water advisory if repeat reading remains above 5.0 NTU.",
    priority: "Field Verification",
    assignee: "Admin",
  },
];

export const AUDIT_EVENTS: AuditEvent[] = [
  {
    id: "aud-1",
    event: "TDS & Turbidity calibration logged",
    target: "esp32-powai-n02",
    actor: "Field Tech #02",
    severity: "good",
    timestamp: "12 Dec, 10:15",
  },
  {
    id: "aud-2",
    event: "November summary report published",
    target: "Powai Lake",
    actor: "Admin Reviewer",
    severity: "info",
    timestamp: "Today, 09:45",
  },
];
