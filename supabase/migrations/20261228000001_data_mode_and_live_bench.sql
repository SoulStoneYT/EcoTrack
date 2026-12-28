-- Phase 2: Add explicit transparency data_mode column + dedicated ESP32 Live Demo Station bench entry.

alter table public.water_bodies
  add column if not exists data_mode text not null default 'satellite'
  check (data_mode in ('hardware', 'simulated', 'satellite'));

-- Backfill existing rows cleanly
update public.water_bodies
  set data_mode = 'simulated'
  where source_type in ('IoT + Satellite', 'IoT sensor')
    and id <> 'wb-live-demo';

update public.water_bodies
  set data_mode = 'satellite'
  where source_type = 'Satellite only';

-- Seed dedicated Live Demo Station (physical ESP32 water-cup bench testbed)
insert into public.water_bodies (
  id, slug, name, type, location, state, status, source_type, data_mode, freshness, wqi,
  lat, lng, tds_max_ppm, turbidity_max_ntu, temp_max_c, primary_node_id, updated_at
) values (
  'wb-live-demo',
  'live-demo-station',
  'Live Demo Station (ESP32 Testbed)',
  'Pond',
  'College Lab Bench, Maharashtra',
  'Maharashtra',
  'nodata',
  'IoT sensor',
  'hardware',
  'Offline',
  0,
  19.1190,
  72.9050,
  500,
  5.0,
  35.0,
  'esp32-demo-01',
  now()
) on conflict (id) do nothing;

insert into public.esp32_nodes (
  id, water_body_id, status, rssi_dbm, battery_volts, buffered_queue, firmware_version,
  last_seen, calibrated_at, thresholds_label, lat, lng, sampling_interval, active_probes
) values (
  'esp32-demo-01',
  'wb-live-demo',
  'offline',
  -55,
  4.10,
  0,
  'v2.0.0-bench',
  null,
  now(),
  'TDS < 500 ppm · Turb < 5 NTU (1s Live)',
  19.1190,
  72.9050,
  '30s',
  '{"temperature": true, "tds": true, "turbidity": true}'::jsonb
) on conflict (id) do nothing;
