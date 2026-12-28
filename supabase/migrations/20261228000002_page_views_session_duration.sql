-- Phase 5: Privacy-first anonymous session hash & duration tracking on page_views (zero cookies/PII).

alter table public.page_views
  add column if not exists session_hash text,
  add column if not exists duration_sec integer check (duration_sec is null or (duration_sec >= 0 and duration_sec <= 86400));

create index if not exists idx_page_views_created_session
  on public.page_views(created_at desc, session_hash);
