# EcoTrack

**Water Quality Monitoring & Satellite Insights**

EcoTrack is a Next.js web application for monitoring local lakes, rivers, and reservoirs by combining live **ESP32 IoT sensor readings**, **Sentinel-2 satellite observations**, **Water Quality Index (WQI)** scoring, and plain-language environmental reports.

---

## Features

- **Interactive GIS Water Map (`/explore`)**: Leaflet-powered map with status-coded water body pins (`Good`, `Warning`, `Critical`), a WQI-weighted heatmap overlay (`leaflet.heat`), and Esri satellite imagery layer switching.
- **Water Body Detail & Compliance (`/water-bodies/[slug]`)**: Live TDS, turbidity, and temperature readings, calibration status, Sentinel-2 water extent & cloud cover metadata, WHO / CPCB Class C standards compliance checks, and remediation plans.
- **Satellite & Sensor Views (`/satellite`, `/sensors`)**: Dedicated views for satellite observation indices (e.g., NDCI) and ESP32 node telemetry (RSSI, battery voltage, buffered queue, firmware version, and sampling intervals).
- **Alerts & Plain-Language Reports (`/alerts`, `/reports`, `/reports/[slug]`)**: Severity-tagged alerts with anomaly metadata and structured periodic water quality summaries.
- **Multi-Role Workspace (`/technician`, `/admin/*`)**:
  - **Citizen**: Explore water bodies, view alerts/reports, and submit community issue reports (`/report-issue`).
  - **Technician**: Field node calibration, probe status, and remediation tracking (`/technician`).
  - **Admin Console**: Role-gated workspace (`/admin`) with fleet management (`/admin/devices`), ingestion monitoring (`/admin/ingestion`), review queues (`/admin/queues`), water body management (`/admin/water-bodies`), analytics (`/admin/analytics`), and audit logs (`/admin/audit-log`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | [Next.js 16](https://nextjs.org/) (App Router, Turbopack) |
| **UI & Styling** | [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide Icons](https://lucide.dev/) |
| **Mapping** | [Leaflet](https://leafletjs.com/) & `leaflet.heat` |
| **Language** | TypeScript 5 |
| **Linting** | ESLint 10 (`eslint-config-next`) |

---

## Project Structure

```text
EcoTrack/
├── public/                     # Static SVG and media assets
├── src/
│   ├── app/                    # Next.js App Router pages and API route handlers
│   │   ├── admin/              # Role-gated Admin Console routes
│   │   ├── api/                # REST endpoints (/api/health, /api/analytics/*)
│   │   ├── explore/            # GIS Explore Map
│   │   ├── water-bodies/       # Water body detail pages ([slug])
│   │   ├── reports/            # Environmental reports & summaries
│   │   └── ...                 # Dashboard, alerts, sensors, satellite, technician, etc.
│   ├── backend/
│   │   ├── services/           # Business logic (analytics, health)
│   │   └── README.md           # Backend architecture notes
│   ├── frontend/
│   │   ├── components/
│   │   │   ├── domain/         # Domain widgets (LeafletWaterMap, WQIBadge, AlertCard, etc.)
│   │   │   ├── layout/         # AppShell & AdminNav
│   │   │   └── ui/             # Reusable UI primitives (Button, Tabs, DataTable, etc.)
│   │   ├── context/            # Client role context (RoleContext)
│   │   └── data/               # Typed domain models and mock dataset
│   └── types/                  # Custom TypeScript declarations (leaflet-heat.d.ts)
├── next.config.ts              # Next.js configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies and npm scripts
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **npm** (bundled with Node.js)

### Installation

```bash
git clone https://github.com/SoulStoneYT/EcoTrack.git
cd EcoTrack
npm install
```

### Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Lint

```bash
# Run ESLint
npm run lint

# Build for production
npm run build

# Start production server
npm run start
```

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns backend liveness status and current UTC timestamp. |
| `GET` | `/api/analytics/summary` | Returns aggregated 30-day metrics and live session page-view counts. |
| `POST` | `/api/analytics/track` | Records a page view (`route`, `viewport`, `theme`). |

---

## License

This project is private by default (`"private": true` in `package.json`). Add a `LICENSE` file if you plan to open-source it.
