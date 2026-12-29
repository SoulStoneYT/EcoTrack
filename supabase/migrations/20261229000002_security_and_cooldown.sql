-- Security & concurrency hardening:
-- 1. Prevent authenticated/anon callers from spoofing telegram_chat_id / username / linked_at
--    directly via PostgREST while still allowing self-unlink (setting all three to NULL).
-- 2. Add alerts.notified_at + atomic claim_alert_notification() RPC to eliminate
--    the mutual-suppression race condition during concurrent breach ingestion.

create or replace function private.guard_telegram_link_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role text := coalesce((select auth.role()), '');
begin
  if v_role = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.telegram_chat_id := null;
    new.telegram_username := null;
    new.telegram_linked_at := null;
    return new;
  end if;

  -- Allow self-unlink (clearing all three link columns to NULL)
  if new.telegram_chat_id is null
     and new.telegram_username is null
     and new.telegram_linked_at is null then
    return new;
  end if;

  if new.telegram_chat_id is distinct from old.telegram_chat_id
     or new.telegram_username is distinct from old.telegram_username
     or new.telegram_linked_at is distinct from old.telegram_linked_at then
    raise exception 'Telegram link fields can only be updated via verified bot linking'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_telegram_link_columns on public.notification_preferences;
create trigger trg_guard_telegram_link_columns
  before insert or update on public.notification_preferences
  for each row execute function private.guard_telegram_link_columns();

alter table public.alerts
  add column if not exists notified_at timestamptz;

create index if not exists idx_alerts_wb_notified_at
  on public.alerts(water_body_id, notified_at desc)
  where notified_at is not null;

create or replace function public.claim_alert_notification(
  p_alert_id text,
  p_water_body_id text,
  p_severity text,
  p_cooldown_minutes integer default 30
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_suppressed boolean := false;
begin
  -- Serialize concurrent notification decisions for the same water body
  perform pg_advisory_xact_lock(hashtext('alert-notify:' || p_water_body_id));

  if p_cooldown_minutes > 0 then
    select exists (
      select 1
      from public.alerts a
      where a.water_body_id = p_water_body_id
        and a.id <> p_alert_id
        and a.notified_at is not null
        and a.notified_at >= now() - make_interval(mins => p_cooldown_minutes)
        and (p_severity <> 'critical' or a.severity = 'critical')
    ) into v_suppressed;
  end if;

  if v_suppressed then
    return false;
  end if;

  update public.alerts
  set notified_at = now()
  where id = p_alert_id;

  return true;
end;
$$;

revoke all on function public.claim_alert_notification(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.claim_alert_notification(text, text, text, integer) to service_role;
