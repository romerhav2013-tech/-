-- =============================================================================
-- TT Coach: fixes from the December 2026 defect and security review.
--
--   1. Turning 16 ends the need for parental consent.
--   2. The AI coach daily limit can no longer be reset or raced.
--   3. Consent code guesses are counted atomically.
--   4. Sessions get a server-side updated_at (the app's pull cursor) and size limits.
--   5. Coach plans must be well formed.
--   6. Coach invite codes: wrong guesses are limited, codes come from a secure source.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Age gate. A request still pending (or a parent's "no") used to keep cloud
--    features off for good, even after the user turned 16. The app already treats
--    16+ as allowed; now the database agrees.
-- -----------------------------------------------------------------------------
create or replace function public.cloud_allowed(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid and p.birth_date is not null
      and (p.consent_status in ('not_required', 'granted')
           or p.birth_date <= (current_date - interval '16 years'))
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. AI coach usage. Users could delete their own ai_feedback rows, which is what the
--    daily limit counts. And the limit was checked before the model call but written
--    after it, so parallel calls all passed. Now a call reserves its row first.
-- -----------------------------------------------------------------------------
drop policy if exists "ai_feedback: delete own" on public.ai_feedback;

alter table public.ai_feedback drop constraint if exists ai_feedback_status_check;
alter table public.ai_feedback
  add constraint ai_feedback_status_check check (status in ('pending', 'ok', 'refused', 'error'));

create or replace function public.reserve_ai_slot(uid uuid, stroke text, daily_limit int) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  n int;
  rid uuid;
begin
  -- One reservation at a time per user, so count and insert cannot interleave.
  perform pg_advisory_xact_lock(hashtext('ai:' || uid::text));
  select count(*) into n from public.ai_feedback
    where user_id = uid and created_at > now() - interval '24 hours';
  if n >= daily_limit then
    return null;
  end if;
  insert into public.ai_feedback (user_id, stroke, status)
    values (uid, stroke, 'pending')
    returning id into rid;
  return rid;
end $$;
revoke execute on function public.reserve_ai_slot(uuid, text, int) from public, anon, authenticated;
grant execute on function public.reserve_ai_slot(uuid, text, int) to service_role;

-- -----------------------------------------------------------------------------
-- 3. Parental consent codes. The attempts counter was read, compared and written back
--    in separate steps, so parallel guesses were not all counted.
-- -----------------------------------------------------------------------------
create or replace function public.use_consent_attempt(req uuid, max_attempts int) returns int
language sql security definer set search_path = public as $$
  update public.parental_consents
     set attempts = attempts + 1
   where id = req and status = 'pending' and attempts < max_attempts
  returning attempts;
$$;
revoke execute on function public.use_consent_attempt(uuid, int) from public, anon, authenticated;
grant execute on function public.use_consent_attempt(uuid, int) to service_role;

-- -----------------------------------------------------------------------------
-- 4. Sessions. updated_at is set by the server on every write: the app pulls rows
--    changed since the newest updated_at it has seen, so a wrong phone clock cannot skip
--    rows, and edits made on another device (rating, notes) come through.
-- -----------------------------------------------------------------------------
alter table public.sessions add column if not exists updated_at timestamptz not null default now();
create index if not exists sessions_user_updated_idx on public.sessions (user_id, updated_at);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists sessions_touch on public.sessions;
create trigger sessions_touch before insert or update on public.sessions
  for each row execute function public.touch_updated_at();

-- The app keeps notes under 500 characters per field; these limits stop oversized rows.
alter table public.sessions
  add constraint sessions_notes_size check (notes is null or octet_length(notes::text) <= 6000) not valid;
alter table public.sessions
  add constraint sessions_results_shape check (
    jsonb_typeof(results) = 'array' and octet_length(results::text) <= 100000
  ) not valid;

-- -----------------------------------------------------------------------------
-- 5. Coach plans. The athlete's app checks every plan too; this keeps broken or huge
--    rows out in the first place.
-- -----------------------------------------------------------------------------
alter table public.assigned_plans
  add constraint assigned_plans_shape check (
    jsonb_typeof(plan) = 'object'
    and octet_length(plan::text) <= 20000
    and case when jsonb_typeof(plan -> 'items') = 'array'
             then jsonb_array_length(plan -> 'items') between 1 and 30
             else false end
  ) not valid;

-- -----------------------------------------------------------------------------
-- 6. Coach invites. A 6-character code has about a billion values, but join_coach()
--    could be called without limit. Wrong codes are now recorded, and more than 10 in an
--    hour blocks further tries. A wrong code returns null instead of raising an error,
--    because an error would roll back the recorded attempt.
-- -----------------------------------------------------------------------------
create table if not exists public.join_attempts (
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists join_attempts_user_idx on public.join_attempts (user_id, created_at desc);
alter table public.join_attempts enable row level security;
-- (no policies: only join_coach() writes here)

create or replace function public.join_coach(invite_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  inv public.coach_invites;
  n int;
begin
  if not public.cloud_allowed(auth.uid()) then
    raise exception 'parental consent required' using errcode = '42501';
  end if;
  select count(*) into n from public.join_attempts
    where user_id = auth.uid() and created_at > now() - interval '1 hour';
  if n >= 10 then
    raise exception 'too many attempts' using errcode = 'P0001';
  end if;
  select * into inv from public.coach_invites
    where code = upper(trim(invite_code)) and expires_at > now();
  if not found then
    insert into public.join_attempts (user_id) values (auth.uid());
    return null;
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

-- Codes from pgcrypto's secure generator instead of random(). 256 is a multiple of 32,
-- so taking a byte modulo 32 picks every letter equally often. pgcrypto lives in the
-- "extensions" schema on Supabase and in "public" elsewhere: both are on the path.
create or replace function public.create_coach_invite() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  c text;
begin
  if not public.has_entitlement(auth.uid(), 'coach') then
    raise exception 'coach subscription required' using errcode = '42501';
  end if;
  loop
    bytes := gen_random_bytes(6);
    c := '';
    for i in 0..5 loop
      c := c || substr(alphabet, 1 + (get_byte(bytes, i) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.coach_invites where code = c);
  end loop;
  insert into public.coach_invites (code, coach_id) values (c, auth.uid());
  return c;
end $$;
