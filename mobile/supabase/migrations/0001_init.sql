-- =============================================================================
-- TT Coach — initial schema
--
-- Security model (Row Level Security everywhere):
--   * Users read/write only their own rows.
--   * Premium content (full drill rows, demo videos) is readable only with an
--     active entitlement, mirrored from RevenueCat by the revenuecat-webhook function.
--   * Cloud sync is allowed for premium users and for athletes linked to a coach,
--     and only when the age gate allows it (16+, or verified parental consent).
--   * Coaches can read the sessions of their linked athletes and assign plans.
--   * Tables written only by Edge Functions (entitlements, ai_feedback,
--     parental_consents) have no client write policies at all.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Profiles
-- -----------------------------------------------------------------------------
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text check (char_length(display_name) <= 60),
  locale         text not null default 'he' check (locale in ('he', 'en')),
  birth_date     date,
  -- not_required (16+) | pending (under 16, waiting) | granted | denied
  consent_status text not null default 'not_required'
                 check (consent_status in ('not_required', 'pending', 'granted', 'denied')),
  parent_email   text,
  consent_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select using (id = auth.uid());
create policy "profiles: update own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Clients may only change these columns; consent fields are written by the
-- parental-consent Edge Function with the service role.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, locale, birth_date, parent_email) on public.profiles to authenticated;

-- Create a profile row for every new auth user.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, locale)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'locale', 'he'));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Birth date can be set once by the user (support can fix mistakes). Setting it
-- decides whether parental consent is required.
create function public.profiles_guard() returns trigger
language plpgsql set search_path = public as $$
declare
  age int;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if old.birth_date is not null and new.birth_date is distinct from old.birth_date then
      raise exception 'birth_date can only be set once';
    end if;
    if new.birth_date is not null and old.birth_date is null then
      age := date_part('year', age(current_date, new.birth_date));
      if age < 12 then
        raise exception 'minimum age is 12';
      end if;
      new.consent_status := case when age < 16 then 'pending' else 'not_required' end;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

-- -----------------------------------------------------------------------------
-- Entitlements (mirror of RevenueCat; written only by the webhook function)
-- -----------------------------------------------------------------------------
create table public.entitlements (
  user_id     uuid not null references auth.users (id) on delete cascade,
  entitlement text not null check (entitlement in ('premium', 'coach')),
  product_id  text,
  store       text,
  expires_at  timestamptz,            -- null = lifetime / non-expiring
  updated_at  timestamptz not null default now(),
  primary key (user_id, entitlement)
);

alter table public.entitlements enable row level security;
create policy "entitlements: read own" on public.entitlements
  for select using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Helper functions (security definer so they can be used inside policies)
-- -----------------------------------------------------------------------------
create function public.has_entitlement(uid uuid, ent text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.entitlements e
    where e.user_id = uid
      and (e.entitlement = ent or (ent = 'premium' and e.entitlement = 'coach'))
      and (e.expires_at is null or e.expires_at > now())
  );
$$;

create function public.has_premium(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_entitlement(uid, 'premium');
$$;

create function public.cloud_allowed(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid and p.birth_date is not null
      and p.consent_status in ('not_required', 'granted')
  );
$$;

-- -----------------------------------------------------------------------------
-- Drills
-- -----------------------------------------------------------------------------
create table public.drills (
  id           text primary key,
  category     text not null check (category in ('fh', 'bh', 'sv', 'rc', 'fw', 'ts', 'ch', 'bl')),
  level        smallint not null check (level between 1 and 3),
  duration_sec int not null check (duration_sec > 0),
  reps         int,
  modes        text[] not null default '{}',
  rhythm       boolean not null default false,
  premium      boolean not null default true,
  name         jsonb not null,  -- {"he": "...", "en": "..."}
  description  jsonb not null,
  tips         jsonb not null,  -- {"he": [...], "en": [...]}
  mistakes     jsonb not null,
  video_path   text,            -- object path in the drill-videos bucket
  easier_id    text references public.drills (id) deferrable initially deferred,
  harder_id    text references public.drills (id) deferrable initially deferred,
  sort         int not null default 0,
  updated_at   timestamptz not null default now()
);

alter table public.drills enable row level security;
create policy "drills: free for all, premium for subscribers" on public.drills
  for select using (not premium or public.has_premium(auth.uid()));

-- Teaser view so free users can browse locked drills (no descriptions, no video).
create view public.drill_teasers as
  select id, category, level, name, premium, sort from public.drills;
grant select on public.drill_teasers to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Coach ↔ athlete links
-- -----------------------------------------------------------------------------
create table public.coach_links (
  coach_id   uuid not null references auth.users (id) on delete cascade,
  athlete_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (coach_id, athlete_id),
  check (coach_id <> athlete_id)
);
create index on public.coach_links (athlete_id);

alter table public.coach_links enable row level security;
create policy "coach_links: read own" on public.coach_links
  for select using (coach_id = auth.uid() or athlete_id = auth.uid());
-- Either side can end the link. Links are created only through join_coach().
create policy "coach_links: delete own" on public.coach_links
  for delete using (coach_id = auth.uid() or athlete_id = auth.uid());

create function public.is_coach_of(coach uuid, athlete uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coach_links where coach_id = coach and athlete_id = athlete)
     and public.has_entitlement(coach, 'coach');
$$;

create function public.can_sync(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.cloud_allowed(uid)
     and (public.has_premium(uid) or exists (select 1 from public.coach_links where athlete_id = uid));
$$;

create table public.coach_invites (
  code       text primary key,
  coach_id   uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days'
);
alter table public.coach_invites enable row level security;
create policy "coach_invites: coach reads own" on public.coach_invites
  for select using (coach_id = auth.uid());
create policy "coach_invites: coach deletes own" on public.coach_invites
  for delete using (coach_id = auth.uid());

-- Coach creates a 6-character invite code (requires the coach entitlement).
create function public.create_coach_invite() returns text
language plpgsql security definer set search_path = public as $$
declare
  c text;
begin
  if not public.has_entitlement(auth.uid(), 'coach') then
    raise exception 'coach subscription required' using errcode = '42501';
  end if;
  loop
    -- No 0/O/1/I to avoid confusion when the code is read aloud.
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
          from generate_series(1, 6));
    exit when not exists (select 1 from public.coach_invites where code = c);
  end loop;
  insert into public.coach_invites (code, coach_id) values (c, auth.uid());
  return c;
end $$;

-- Athlete joins a coach with a code. Enforces the 30-athlete limit and the age gate.
create function public.join_coach(invite_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  inv public.coach_invites;
  n int;
begin
  if not public.cloud_allowed(auth.uid()) then
    raise exception 'parental consent required' using errcode = '42501';
  end if;
  select * into inv from public.coach_invites
    where code = upper(trim(invite_code)) and expires_at > now();
  if not found then
    raise exception 'invalid or expired code' using errcode = 'P0002';
  end if;
  if inv.coach_id = auth.uid() then
    raise exception 'cannot join yourself';
  end if;
  if not public.has_entitlement(inv.coach_id, 'coach') then
    raise exception 'coach subscription inactive';
  end if;
  -- Lock the coach's links while counting so two joins cannot exceed the limit.
  perform pg_advisory_xact_lock(hashtext(inv.coach_id::text));
  select count(*) into n from public.coach_links where coach_id = inv.coach_id;
  if n >= 30 then
    raise exception 'coach has reached the 30 athlete limit' using errcode = 'P0001';
  end if;
  insert into public.coach_links (coach_id, athlete_id) values (inv.coach_id, auth.uid())
    on conflict do nothing;
  return inv.coach_id;
end $$;

-- Coaches may see their athletes' display names.
create policy "profiles: coach reads athletes" on public.profiles
  for select using (public.is_coach_of(auth.uid(), id));

-- -----------------------------------------------------------------------------
-- Training data
-- -----------------------------------------------------------------------------
create table public.sessions (
  id           uuid primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  started_at   timestamptz not null,
  duration_sec int not null check (duration_sec >= 0),
  plan_id      text not null,
  plan_name    jsonb not null,
  source       text not null,
  program_id   text,
  week         smallint,
  day          smallint,
  feeling      smallint not null default 0 check (feeling between 0 and 5),
  notes        jsonb,
  results      jsonb not null default '[]',  -- DrillResult[]
  created_at   timestamptz not null default now()
);
create index on public.sessions (user_id, started_at desc);

alter table public.sessions enable row level security;
create policy "sessions: read own" on public.sessions
  for select using (user_id = auth.uid());
create policy "sessions: coach reads athletes" on public.sessions
  for select using (public.is_coach_of(auth.uid(), user_id));
create policy "sessions: insert own when sync allowed" on public.sessions
  for insert with check (user_id = auth.uid() and public.can_sync(auth.uid()));
create policy "sessions: update own" on public.sessions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_sync(auth.uid()));
create policy "sessions: delete own" on public.sessions
  for delete using (user_id = auth.uid());

create table public.program_progress (
  user_id    uuid not null references auth.users (id) on delete cascade,
  program_id text not null,
  started_at timestamptz not null default now(),
  completed  text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, program_id)
);
alter table public.program_progress enable row level security;
create policy "program_progress: own" on public.program_progress
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.can_sync(auth.uid()));

create table public.achievements (
  user_id   uuid not null references auth.users (id) on delete cascade,
  badge_id  text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);
alter table public.achievements enable row level security;
create policy "achievements: own" on public.achievements
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.can_sync(auth.uid()));

-- Plans a coach sends to an athlete.
create table public.assigned_plans (
  id           uuid primary key default gen_random_uuid(),
  coach_id     uuid not null references auth.users (id) on delete cascade,
  athlete_id   uuid not null references auth.users (id) on delete cascade,
  plan         jsonb not null,   -- Plan
  note         text check (char_length(note) <= 500),
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index on public.assigned_plans (athlete_id, created_at desc);

alter table public.assigned_plans enable row level security;
create policy "assigned_plans: read" on public.assigned_plans
  for select using (athlete_id = auth.uid() or coach_id = auth.uid());
create policy "assigned_plans: coach creates" on public.assigned_plans
  for insert with check (coach_id = auth.uid() and public.is_coach_of(auth.uid(), athlete_id));
create policy "assigned_plans: coach deletes" on public.assigned_plans
  for delete using (coach_id = auth.uid());
create policy "assigned_plans: athlete marks done" on public.assigned_plans
  for update using (athlete_id = auth.uid()) with check (athlete_id = auth.uid());
revoke update on public.assigned_plans from authenticated, anon;
grant update (completed_at) on public.assigned_plans to authenticated;

-- -----------------------------------------------------------------------------
-- AI coach results (written by the ai-coach function; the video never leaves the phone)
-- -----------------------------------------------------------------------------
create table public.ai_feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  stroke     text not null,
  result     jsonb,
  status     text not null default 'ok' check (status in ('ok', 'refused', 'error')),
  created_at timestamptz not null default now()
);
create index on public.ai_feedback (user_id, created_at desc);
alter table public.ai_feedback enable row level security;
create policy "ai_feedback: read own" on public.ai_feedback
  for select using (user_id = auth.uid());
create policy "ai_feedback: delete own" on public.ai_feedback
  for delete using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Parental consent requests (service role only)
-- -----------------------------------------------------------------------------
create table public.parental_consents (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  parent_email text not null,
  token_hash   text not null unique,  -- sha256 of the emailed token
  status       text not null default 'pending' check (status in ('pending', 'granted', 'denied', 'expired')),
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '7 days',
  decided_at   timestamptz
);
alter table public.parental_consents enable row level security;
-- (no policies: only Edge Functions using the service role can touch this table)

-- -----------------------------------------------------------------------------
-- Storage: private bucket for drill demo videos
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('drill-videos', 'drill-videos', false)
on conflict (id) do nothing;

create policy "drill-videos: subscribers can read" on storage.objects
  for select using (bucket_id = 'drill-videos' and public.has_premium(auth.uid()));
