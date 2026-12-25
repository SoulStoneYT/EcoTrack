-- EcoTrack Initial Schema (Stage 1)
-- Covers water bodies, ESP32 nodes, time-series sensor readings, Sentinel-2 satellite passes,
-- ML/AI alerts, CPCB/WHO compliance checks, remediation plans, community & maintenance workflows,
-- user profiles/RBAC, analytics, and audit logs.

create schema if not exists private;

-- ============================================================================
-- 1. PROFILES & RBAC
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'Citizen' check (role in ('Citizen', 'Technician', 'Admin')),
  language text not null default 'English' check (language in ('English', 'हिन्दी', 'मराठी')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Non-exposed helper for RLS role checks (reads public.profiles so role changes take effect immediately)
create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
  limit 1;
$$;

revoke all on function private.current_user_role() from public;
grant usage on schema private to authenticated;
grant execute on function private.current_user_role() to authenticated;

-- Auto-create profile row on Supabase Auth signup (always defaults to 'Citizen')
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'Citizen'
  )
  on conflict (id) do nothing;

  insert into public.notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

-- ============================================================================
-- 2. CORE MONITORING TABLES
-- ============================================================================
create table if not exists public.water_bodies (
  id text primary key,
  slug text not null unique,
  name text not null,
  type text not null check (type in ('Lake', 'Reservoir', 'River', 'Pond')),
  location text not null,
  state text not null default 'Maharashtra',
  status text not null default 'nodata' check (status in ('good', 'warning', 'critical', 'nodata', 'offline', 'info')),
  source_type text not null check (source_type in ('IoT + Satellite', 'IoT sensor', 'Satellite only')),
  freshness text not null default 'Current' check (freshness in ('Current', 'Stale', 'Offline')),
  wqi integer not null default 0 check (wqi >= 0 and wqi <= 100),
  lat double precision not null,
  lng double precision not null,
  tds_max_ppm double precision not null default 500,
  turbidity_max_ntu double precision not null default 5.0,
  temp_max_c double precision not null default 35.0,
  primary_node_id text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.esp32_nodes (
  id text primary key,
  water_body_id text references public.water_bodies(id) on delete set null,
  status text not null default 'offline' check (status in ('good', 'warning', 'offline')),
  rssi_dbm integer not null default -99,
  battery_volts numeric(4,2) not null default 0.00,
  buffered_queue integer not null default 0,
  firmware_version text not null default 'v1.0.0',
  last_seen timestamptz,
  calibrated_at timestamptz,
  thresholds_label text not null default 'TDS < 500 ppm · Turb < 5 NTU',
  lat double precision not null,
  lng double precision not null,
  sampling_interval text not null default '5m' check (sampling_interval in ('30s', '1m', '5m', '15m', '30m')),
  active_probes jsonb not null default '{"temperature": true, "tds": true, "turbidity": true}'::jsonb,
  config_pending_sync boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_esp32_nodes_water_body on public.esp32_nodes(water_body_id);

-- Per-device HMAC secrets kept in private schema (never exposed via Data API)
create table if not exists private.device_secrets (
  node_id text primary key references public.esp32_nodes(id) on delete cascade,
  hmac_secret text not null,
  rotated_at timestamptz not null default now()
);

create table if not exists public.sensor_readings (
  id bigint generated always as identity primary key,
  node_id text not null references public.esp32_nodes(id) on delete cascade,
  water_body_id text not null references public.water_bodies(id) on delete cascade,
  tds_ppm numeric(8,2) not null,
  turbidity_ntu numeric(8,2) not null,
  temp_c numeric(5,2) not null,
  rssi_dbm integer,
  battery_v numeric(4,2),
  is_buffered boolean not null default false,
  calibration_status text not null default 'Calibrated' check (calibration_status in ('Calibrated', 'Calibration due')),
  is_valid boolean not null default true,
  recorded_at timestamptz not null,
  received_at timestamptz not null default now()
);

create index if not exists idx_sensor_readings_wb_time
  on public.sensor_readings(water_body_id, recorded_at desc);
create index if not exists idx_sensor_readings_node_time
  on public.sensor_readings(node_id, recorded_at desc);

create table if not exists public.satellite_observations (
  id bigint generated always as identity primary key,
  water_body_id text not null references public.water_bodies(id) on delete cascade,
  scene_id text not null,
  acquired_at date not null,
  water_extent_ha numeric(10,2) not null,
  cloud_cover_pct numeric(5,2) not null,
  ndwi_mean numeric(5,3),
  ndti_mean numeric(5,3),
  ndci_mean numeric(5,3),
  ndwi_layer_url text,
  ndti_layer_url text,
  ndci_layer_url text,
  true_color_url text,
  created_at timestamptz not null default now(),
  unique (water_body_id, acquired_at, scene_id)
);

create index if not exists idx_satellite_obs_wb_date
  on public.satellite_observations(water_body_id, acquired_at desc);

-- ============================================================================
-- 3. ALERTS, TIER-1 ML & TIER-2 GENAI
-- ============================================================================
create table if not exists public.alerts (
  id text primary key,
  water_body_id text not null references public.water_bodies(id) on delete cascade,
  node_id text references public.esp32_nodes(id) on delete set null,
  severity text not null check (severity in ('warning', 'critical', 'info')),
  category text not null default 'threshold' check (category in ('threshold', 'anomaly', 'offline', 'recovery')),
  title text not null,
  body text not null,
  unread boolean not null default true,
  review_status text not null default 'pending' check (review_status in ('pending', 'approved', 'flagged', 'dismissed')),
  ml_model text,
  ml_label text,
  ml_score numeric(4,3),
  ml_delta text,
  created_at timestamptz not null default now()
);

create index if not exists idx_alerts_wb_time on public.alerts(water_body_id, created_at desc);
create index if not exists idx_alerts_unread on public.alerts(unread) where unread = true;

create table if not exists public.compliance_checks (
  id bigint generated always as identity primary key,
  alert_id text references public.alerts(id) on delete cascade,
  water_body_id text not null references public.water_bodies(id) on delete cascade,
  parameter text not null,
  measured text not null,
  limit_label text not null,
  standard text not null check (standard in ('WHO', 'CPCB Class C')),
  status text not null check (status in ('Breached', 'Compliant')),
  created_at timestamptz not null default now()
);

create index if not exists idx_compliance_alert on public.compliance_checks(alert_id);
create index if not exists idx_compliance_wb on public.compliance_checks(water_body_id);

create table if not exists public.remediation_plans (
  id text primary key,
  alert_id text references public.alerts(id) on delete cascade,
  water_body_id text not null references public.water_bodies(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'approved', 'assigned', 'completed')),
  assigned_to uuid references public.profiles(id) on delete set null,
  generated_by text not null default 'Tier-2 AI · CPCB / WHO Mapped',
  steps jsonb not null default '[]'::jsonb,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_remediation_alert on public.remediation_plans(alert_id);
create index if not exists idx_remediation_wb on public.remediation_plans(water_body_id);

-- ============================================================================
-- 4. REPORTS, CITIZEN, TECHNICIAN & ADMIN WORKFLOWS
-- ============================================================================
create table if not exists public.reports (
  id text primary key,
  slug text not null unique,
  water_body_id text not null references public.water_bodies(id) on delete cascade,
  period_label text not null,
  title text not null,
  summary text not null,
  content_md text not null default '',
  verified_by_system boolean not null default false,
  review_status text not null default 'draft' check (review_status in ('draft', 'pending', 'published', 'rejected')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_wb on public.reports(water_body_id);

create table if not exists public.followed_water_bodies (
  user_id uuid not null references auth.users(id) on delete cascade,
  water_body_id text not null references public.water_bodies(id) on delete cascade,
  email_alerts boolean not null default true,
  in_site_alerts boolean not null default true,
  digest_frequency text not null default 'instant' check (digest_frequency in ('instant', 'daily')),
  created_at timestamptz not null default now(),
  primary key (user_id, water_body_id)
);

create index if not exists idx_follows_wb on public.followed_water_bodies(water_body_id);

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_enabled boolean not null default true,
  in_site_enabled boolean not null default true,
  digest_frequency text not null default 'instant' check (digest_frequency in ('instant', 'daily')),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_reports (
  id bigint generated always as identity primary key,
  water_body_id text references public.water_bodies(id) on delete set null,
  location_label text not null,
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('Algae / Odor', 'Foam / Discharge', 'Dead fish', 'Sensor damage')),
  description text not null,
  photo_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'flagged', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_reports_wb on public.community_reports(water_body_id);
create index if not exists idx_community_reports_user on public.community_reports(user_id);

create table if not exists public.maintenance_logs (
  id bigint generated always as identity primary key,
  node_id text not null references public.esp32_nodes(id) on delete cascade,
  technician_id uuid references public.profiles(id) on delete set null,
  checks jsonb not null default '[]'::jsonb,
  gps_lat double precision,
  gps_lng double precision,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_maintenance_node on public.maintenance_logs(node_id, created_at desc);

create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  event text not null,
  target text not null,
  actor text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  severity text not null default 'info' check (severity in ('good', 'warning', 'critical', 'nodata', 'offline', 'info')),
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_events_time on public.audit_events(created_at desc);

create table if not exists public.ingestion_logs (
  id bigint generated always as identity primary key,
  node_id text,
  status text not null check (status in ('valid', 'buffered', 'rejected')),
  hmac_verified boolean not null default false,
  error_reason text,
  payload jsonb not null,
  received_at timestamptz not null default now()
);

create index if not exists idx_ingestion_logs_time on public.ingestion_logs(received_at desc);
create index if not exists idx_ingestion_logs_node on public.ingestion_logs(node_id);

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  route text not null,
  viewport text not null check (viewport in ('mobile', 'tablet', 'desktop')),
  theme text not null check (theme in ('light', 'dark')),
  created_at timestamptz not null default now()
);

create index if not exists idx_page_views_route_time on public.page_views(route, created_at desc);

-- Signup trigger on auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ============================================================================
-- 5. ENABLE ROW LEVEL SECURITY ON EVERY PUBLIC TABLE
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.water_bodies enable row level security;
alter table public.esp32_nodes enable row level security;
alter table public.sensor_readings enable row level security;
alter table public.satellite_observations enable row level security;
alter table public.alerts enable row level security;
alter table public.compliance_checks enable row level security;
alter table public.remediation_plans enable row level security;
alter table public.reports enable row level security;
alter table public.followed_water_bodies enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.community_reports enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.audit_events enable row level security;
alter table public.ingestion_logs enable row level security;
alter table public.page_views enable row level security;

-- ============================================================================
-- 6. RLS POLICIES
-- ============================================================================
-- profiles
create policy "profiles_select_own_or_admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.current_user_role()) = 'Admin');

create policy "profiles_update_own_no_role_change"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and role = (select private.current_user_role())
  );

create policy "profiles_update_admin"
  on public.profiles for update to authenticated
  using ((select private.current_user_role()) = 'Admin')
  with check ((select private.current_user_role()) = 'Admin');

-- public transparency tables (water_bodies, esp32_nodes, sensor_readings, satellite_observations)
create policy "water_bodies_public_read" on public.water_bodies for select to anon, authenticated using (true);
create policy "water_bodies_admin_insert" on public.water_bodies for insert to authenticated with check ((select private.current_user_role()) = 'Admin');
create policy "water_bodies_admin_update" on public.water_bodies for update to authenticated using ((select private.current_user_role()) = 'Admin') with check ((select private.current_user_role()) = 'Admin');
create policy "water_bodies_admin_delete" on public.water_bodies for delete to authenticated using ((select private.current_user_role()) = 'Admin');

create policy "esp32_nodes_public_read" on public.esp32_nodes for select to anon, authenticated using (true);
create policy "esp32_nodes_admin_insert" on public.esp32_nodes for insert to authenticated with check ((select private.current_user_role()) = 'Admin');
create policy "esp32_nodes_admin_tech_update" on public.esp32_nodes for update to authenticated using ((select private.current_user_role()) in ('Admin', 'Technician')) with check ((select private.current_user_role()) in ('Admin', 'Technician'));

create policy "sensor_readings_public_read" on public.sensor_readings for select to anon, authenticated using (true);
create policy "sensor_readings_admin_insert" on public.sensor_readings for insert to authenticated with check ((select private.current_user_role()) = 'Admin');

create policy "satellite_obs_public_read" on public.satellite_observations for select to anon, authenticated using (true);
create policy "satellite_obs_admin_insert" on public.satellite_observations for insert to authenticated with check ((select private.current_user_role()) = 'Admin');
create policy "satellite_obs_admin_update" on public.satellite_observations for update to authenticated using ((select private.current_user_role()) = 'Admin') with check ((select private.current_user_role()) = 'Admin');

-- alerts, compliance_checks, remediation_plans
create policy "alerts_public_read" on public.alerts for select to anon, authenticated using (true);
create policy "alerts_admin_insert" on public.alerts for insert to authenticated with check ((select private.current_user_role()) = 'Admin');
create policy "alerts_admin_update" on public.alerts for update to authenticated using ((select private.current_user_role()) = 'Admin') with check ((select private.current_user_role()) = 'Admin');

create policy "compliance_public_read" on public.compliance_checks for select to anon, authenticated using (true);
create policy "compliance_admin_insert" on public.compliance_checks for insert to authenticated with check ((select private.current_user_role()) = 'Admin');

create policy "remediation_public_read" on public.remediation_plans for select to anon, authenticated using (true);
create policy "remediation_admin_tech_update" on public.remediation_plans for update to authenticated using ((select private.current_user_role()) in ('Admin', 'Technician')) with check ((select private.current_user_role()) in ('Admin', 'Technician'));
create policy "remediation_admin_insert" on public.remediation_plans for insert to authenticated with check ((select private.current_user_role()) = 'Admin');

-- reports (published public; drafts admin-only)
create policy "reports_read_published_or_admin"
  on public.reports for select to anon, authenticated
  using (review_status = 'published' or (select private.current_user_role()) = 'Admin');
create policy "reports_admin_insert" on public.reports for insert to authenticated with check ((select private.current_user_role()) = 'Admin');
create policy "reports_admin_update" on public.reports for update to authenticated using ((select private.current_user_role()) = 'Admin') with check ((select private.current_user_role()) = 'Admin');

-- followed_water_bodies
create policy "follows_select_own" on public.followed_water_bodies for select to authenticated using (user_id = (select auth.uid()));
create policy "follows_insert_own" on public.followed_water_bodies for insert to authenticated with check (user_id = (select auth.uid()));
create policy "follows_update_own" on public.followed_water_bodies for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "follows_delete_own" on public.followed_water_bodies for delete to authenticated using (user_id = (select auth.uid()));

-- notification_preferences
create policy "notif_prefs_select_own" on public.notification_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy "notif_prefs_insert_own" on public.notification_preferences for insert to authenticated with check (user_id = (select auth.uid()));
create policy "notif_prefs_update_own" on public.notification_preferences for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- community_reports
create policy "community_reports_select_own_or_staff"
  on public.community_reports for select to authenticated
  using (user_id = (select auth.uid()) or (select private.current_user_role()) in ('Admin', 'Technician'));
create policy "community_reports_insert_own"
  on public.community_reports for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "community_reports_update_admin"
  on public.community_reports for update to authenticated
  using ((select private.current_user_role()) = 'Admin')
  with check ((select private.current_user_role()) = 'Admin');

-- maintenance_logs
create policy "maintenance_select_staff" on public.maintenance_logs for select to authenticated using ((select private.current_user_role()) in ('Admin', 'Technician'));
create policy "maintenance_insert_staff" on public.maintenance_logs for insert to authenticated with check ((select private.current_user_role()) in ('Admin', 'Technician'));

-- audit_events (append-only for staff, read-only for Admin)
create policy "audit_select_admin" on public.audit_events for select to authenticated using ((select private.current_user_role()) = 'Admin');
create policy "audit_insert_staff" on public.audit_events for insert to authenticated with check ((select private.current_user_role()) in ('Admin', 'Technician'));

-- ingestion_logs (admin read only; inserts come from server service_role)
create policy "ingestion_select_admin" on public.ingestion_logs for select to authenticated using ((select private.current_user_role()) = 'Admin');

-- page_views (privacy-first anonymous insert; admin select)
create policy "page_views_insert_any" on public.page_views for insert to anon, authenticated with check (true);
create policy "page_views_select_admin" on public.page_views for select to authenticated using ((select private.current_user_role()) = 'Admin');

-- ============================================================================
-- 7. EXPLICIT DATA API GRANTS
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select on public.water_bodies, public.esp32_nodes, public.sensor_readings,
  public.satellite_observations, public.alerts, public.compliance_checks,
  public.remediation_plans, public.reports to anon, authenticated;

grant insert on public.page_views to anon, authenticated;
grant select on public.page_views to authenticated;

grant select, insert, update, delete on public.followed_water_bodies to authenticated;
grant select, insert, update on public.profiles, public.notification_preferences to authenticated;
grant select, insert, update on public.community_reports to authenticated;
grant select, insert on public.maintenance_logs, public.audit_events to authenticated;
grant select on public.ingestion_logs to authenticated;

grant insert, update, delete on public.water_bodies, public.reports to authenticated;
grant insert, update on public.esp32_nodes, public.satellite_observations, public.alerts, public.remediation_plans to authenticated;
grant insert on public.sensor_readings, public.compliance_checks to authenticated;

-- ============================================================================
-- 8. STORAGE BUCKETS (community photos & Sentinel-2 overlays)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('community-photos', 'community-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('satellite-overlays', 'satellite-overlays', true, 10485760, array['image/png', 'image/webp', 'image/tiff'])
on conflict (id) do nothing;

create policy "community_photos_public_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'community-photos');
create policy "community_photos_auth_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'community-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "community_photos_owner_update"
  on storage.objects for update to authenticated
  using (bucket_id = 'community-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'community-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "satellite_overlays_public_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'satellite-overlays');
create policy "satellite_overlays_admin_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'satellite-overlays' and (select private.current_user_role()) = 'Admin');
create policy "satellite_overlays_admin_update"
  on storage.objects for update to authenticated
  using (bucket_id = 'satellite-overlays' and (select private.current_user_role()) = 'Admin')
  with check (bucket_id = 'satellite-overlays' and (select private.current_user_role()) = 'Admin');
