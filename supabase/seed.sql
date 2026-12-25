-- EcoTrack Stage 1 Seed Data (idempotent)

-- Water bodies
insert into public.water_bodies (
  id, slug, name, type, location, state, status, source_type, freshness, wqi,
  lat, lng, tds_max_ppm, turbidity_max_ntu, temp_max_c, primary_node_id, updated_at
) values
  ('wb-powai', 'powai-lake', 'Powai Lake', 'Lake', 'Mumbai, Maharashtra', 'Maharashtra', 'good', 'IoT + Satellite', 'Current', 84, 19.1268, 72.9056, 500, 5.0, 35.0, 'esp32-powai-n02', now() - interval '12 minutes'),
  ('wb-vihar', 'vihar-lake', 'Vihar Lake', 'Lake', 'Mumbai, Maharashtra', 'Maharashtra', 'warning', 'IoT + Satellite', 'Current', 62, 19.1462, 72.9114, 500, 5.0, 35.0, 'esp32-vihar-n04', now() - interval '18 minutes'),
  ('wb-tulsi', 'tulsi-reservoir', 'Tulsi Reservoir', 'Reservoir', 'Mumbai, Maharashtra', 'Maharashtra', 'good', 'Satellite only', 'Current', 88, 19.1894, 72.9201, 500, 5.0, 35.0, null, now() - interval '1 day')
on conflict (id) do nothing;

-- ESP32 nodes
insert into public.esp32_nodes (
  id, water_body_id, status, rssi_dbm, battery_volts, buffered_queue, firmware_version,
  last_seen, calibrated_at, thresholds_label, lat, lng, sampling_interval, active_probes
) values
  ('esp32-powai-n02', 'wb-powai', 'good', -64, 3.92, 0, 'v1.4.2', now() - interval '2 minutes', now() - interval '11 days', 'TDS < 500 ppm · Turb < 5 NTU', 19.1268, 72.9056, '5m', '{"temperature": true, "tds": true, "turbidity": true}'::jsonb),
  ('esp32-vihar-n04', 'wb-vihar', 'offline', -91, 3.41, 14, 'v1.4.1', now() - interval '6 hours 18 minutes', now() - interval '25 days', 'TDS < 500 ppm · Turb < 5 NTU', 19.1462, 72.9114, '15m', '{"temperature": true, "tds": true, "turbidity": false}'::jsonb)
on conflict (id) do nothing;

-- Sentinel-2 observations (3 pass dates per water body)
insert into public.satellite_observations (
  water_body_id, scene_id, acquired_at, water_extent_ha, cloud_cover_pct, ndwi_mean, ndti_mean, ndci_mean
) values
  ('wb-powai', 'S2A_MSIL2A_20261212_POWAI', '2026-12-12', 210.0, 8.0, 0.342, 0.084, 0.128),
  ('wb-powai', 'S2B_MSIL2A_20261207_POWAI', '2026-12-07', 208.4, 14.0, 0.331, 0.091, 0.145),
  ('wb-powai', 'S2A_MSIL2A_20261202_POWAI', '2026-12-02', 211.2, 5.0, 0.348, 0.072, 0.112),
  ('wb-vihar', 'S2A_MSIL2A_20261212_VIHAR', '2026-12-12', 726.0, 11.0, 0.412, 0.142, 0.168),
  ('wb-vihar', 'S2B_MSIL2A_20261207_VIHAR', '2026-12-07', 721.8, 14.0, 0.401, 0.155, 0.181),
  ('wb-vihar', 'S2A_MSIL2A_20261202_VIHAR', '2026-12-02', 728.5, 5.0, 0.419, 0.129, 0.151),
  ('wb-tulsi', 'S2A_MSIL2A_20261212_TULSI', '2026-12-12', 142.0, 8.0, 0.458, 0.051, 0.074),
  ('wb-tulsi', 'S2B_MSIL2A_20261207_TULSI', '2026-12-07', 141.6, 14.0, 0.451, 0.058, 0.081),
  ('wb-tulsi', 'S2A_MSIL2A_20261202_TULSI', '2026-12-02', 142.8, 5.0, 0.464, 0.047, 0.068)
on conflict (water_body_id, acquired_at, scene_id) do nothing;

-- 30 days of synthetic readings (6-hour cadence = 120 rows per active node)
insert into public.sensor_readings (
  node_id, water_body_id, tds_ppm, turbidity_ntu, temp_c, rssi_dbm, battery_v,
  is_buffered, calibration_status, recorded_at
)
select
  'esp32-powai-n02',
  'wb-powai',
  round((310 + sin(i * 0.4) * 22 + (case when i = 3 then 180 else 0 end))::numeric, 2),
  round((4.0 + cos(i * 0.5) * 0.6 + (case when i = 3 then 2.8 else 0 end))::numeric, 2),
  round((26.2 + sin(i * 0.25) * 1.1)::numeric, 2),
  -64 - (i % 5),
  round((3.92 - (i % 10) * 0.01)::numeric, 2),
  false,
  'Calibrated',
  now() - (i * interval '6 hours')
from generate_series(0, 119) as s(i)
where not exists (select 1 from public.sensor_readings where node_id = 'esp32-powai-n02');

insert into public.sensor_readings (
  node_id, water_body_id, tds_ppm, turbidity_ntu, temp_c, rssi_dbm, battery_v,
  is_buffered, calibration_status, recorded_at
)
select
  'esp32-vihar-n04',
  'wb-vihar',
  round((405 + sin(i * 0.35) * 28)::numeric, 2),
  round((6.6 + cos(i * 0.45) * 0.8)::numeric, 2),
  round((27.0 + sin(i * 0.2) * 1.0)::numeric, 2),
  -88 - (i % 6),
  round((3.41 + (i % 8) * 0.02)::numeric, 2),
  (i < 5),
  'Calibration due',
  now() - interval '6 hours 18 minutes' - (i * interval '6 hours')
from generate_series(0, 119) as s(i)
where not exists (select 1 from public.sensor_readings where node_id = 'esp32-vihar-n04');

-- Alerts
insert into public.alerts (
  id, water_body_id, node_id, severity, category, title, body, unread, review_status,
  ml_model, ml_label, ml_score, ml_delta, created_at
) values
  ('alt-1', 'wb-powai', 'esp32-powai-n02', 'warning', 'threshold', 'Turbidity above normal range', 'Possible anomaly in the latest readings. This is not yet a confirmed incident.', true, 'pending', null, null, null, null, now() - interval '3 hours'),
  ('alt-2', 'wb-powai', 'esp32-powai-n02', 'critical', 'anomaly', 'TDS above critical threshold', 'Possible anomaly in the latest readings. This is not yet a confirmed incident.', true, 'pending', 'Isolation Forest', 'Chemical Dumping Anomaly', 0.910, 'TDS +180 ppm in 15m', now() - interval '2 hours'),
  ('alt-3', 'wb-vihar', 'esp32-vihar-n04', 'warning', 'offline', 'esp32-vihar-n04 offline > 6h', 'Last RSSI -91 dBm, battery 3.41V, 14 readings buffered locally.', false, 'pending', null, null, null, null, now() - interval '6 hours')
on conflict (id) do nothing;

-- Compliance checks (CPCB / WHO)
insert into public.compliance_checks (alert_id, water_body_id, parameter, measured, limit_label, standard, status)
select 'alt-2', 'wb-powai', 'Turbidity', '6.8 NTU', '≤ 5.0 NTU', 'WHO', 'Breached'
where not exists (select 1 from public.compliance_checks where alert_id = 'alt-2' and parameter = 'Turbidity');

insert into public.compliance_checks (alert_id, water_body_id, parameter, measured, limit_label, standard, status)
select 'alt-2', 'wb-powai', 'TDS', '320 ppm', '≤ 500 ppm', 'CPCB Class C', 'Compliant'
where not exists (select 1 from public.compliance_checks where alert_id = 'alt-2' and parameter = 'TDS');

-- Remediation plan
insert into public.remediation_plans (id, alert_id, water_body_id, status, generated_by, steps)
values (
  'rem-alt-2',
  'alt-2',
  'wb-powai',
  'draft',
  'Tier-2 AI · CPCB / WHO Mapped',
  '[
    {"step": 1, "action": "Isolate stormwater inlet and collect grab sample for lab confirmation.", "priority": "Immediate", "assignee": "Field Tech"},
    {"step": 2, "action": "Cross-check optical turbidity probe against 0 NTU calibration standard.", "priority": "24h", "assignee": "Field Tech"},
    {"step": 3, "action": "Issue public water advisory if repeat reading remains above 5.0 NTU.", "priority": "Field Verification", "assignee": "Admin"}
  ]'::jsonb
)
on conflict (id) do nothing;

-- Reports (1 published, 1 draft for admin review queue)
insert into public.reports (
  id, slug, water_body_id, period_label, title, summary, content_md, verified_by_system, review_status, published_at
) values
  ('rep-nov-2026', 'november-summary-powai-lake', 'wb-powai', 'Monthly report', 'November summary – Powai Lake', 'Trends, alerts and satellite changes for the period, in plain language.', 'Powai Lake remained within Good water quality thresholds for 94% of November 2026. Mean TDS held steady at 320 ppm and turbidity averaged 4.2 NTU, with one brief post-rain spike on 18 Nov that resolved within 6 hours.', true, 'published', '2026-12-01T09:00:00Z'),
  ('rep-dec-draft-vihar', 'december-draft-vihar-lake', 'wb-vihar', 'Monthly report', 'December draft – Vihar Lake', 'AI-assisted draft verified against 30d sensor and Sentinel-2 logs.', 'Pending admin review before publication.', true, 'pending', null)
on conflict (id) do nothing;

-- Audit events
insert into public.audit_events (event, target, actor, severity, created_at)
select 'TDS & Turbidity calibration logged', 'esp32-powai-n02', 'Field Tech #02', 'good', now() - interval '11 days'
where not exists (select 1 from public.audit_events where target = 'esp32-powai-n02');

insert into public.audit_events (event, target, actor, severity, created_at)
select 'November summary report published', 'Powai Lake', 'Admin Reviewer', 'info', now() - interval '2 hours'
where not exists (select 1 from public.audit_events where target = 'Powai Lake');
