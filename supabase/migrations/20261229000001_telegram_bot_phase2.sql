-- Phase 2: Per-user Telegram Bot linking, preferences, and one-time link tokens.

alter table public.notification_preferences
  add column if not exists telegram_enabled boolean not null default true,
  add column if not exists telegram_chat_id text,
  add column if not exists telegram_username text,
  add column if not exists telegram_linked_at timestamptz;

create unique index if not exists idx_notif_prefs_telegram_chat_id
  on public.notification_preferences(telegram_chat_id)
  where telegram_chat_id is not null;

alter table public.followed_water_bodies
  add column if not exists telegram_alerts boolean not null default true;

-- One-time SHA-256 hashed Telegram deep-link tokens kept strictly in private schema
-- (never exposed via PostgREST Data API; accessed only by server routes via service role).
create table if not exists private.telegram_link_tokens (
  token_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_telegram_link_tokens_user
  on private.telegram_link_tokens(user_id);

create index if not exists idx_telegram_link_tokens_expires
  on private.telegram_link_tokens(expires_at);
