-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query)
-- Order matters: tables with FK dependencies come after their parents.

-- 1. Mirror of auth.users — populated on first sign-in via your API.
--    Keeps user lookup (for invites) within the public schema.
create table if not exists public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text unique not null,
  created_at  timestamptz not null default now()
);

-- 2. Calendars
create table if not exists public.calendars (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  owner_id    uuid not null references public.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- 3. Calendar membership (owner is NOT duplicated here)
create table if not exists public.calendar_members (
  calendar_id  uuid not null references public.calendars (id) on delete cascade,
  user_id      uuid not null references public.users (id) on delete cascade,
  invited_by   uuid not null references public.users (id),
  joined_at    timestamptz not null default now(),
  primary key (calendar_id, user_id)
);

-- 4. Events
create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  calendar_id  uuid not null references public.calendars (id) on delete cascade,
  created_by   uuid not null references public.users (id) on delete cascade,
  title        text not null,
  description  text,
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  created_at   timestamptz not null default now(),
  constraint ends_after_starts check (ends_at > starts_at)
);

-- Indexes for common query patterns
create index if not exists idx_calendars_owner on public.calendars (owner_id);
create index if not exists idx_calendar_members_user on public.calendar_members (user_id);
create index if not exists idx_events_calendar on public.events (calendar_id);
create index if not exists idx_events_created_by on public.events (created_by);
