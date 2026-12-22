-- Row Level Security tests. Run by scripts/test-db.sh on a throwaway database after the
-- stub, every migration and the seed.
-- Every check raises an exception on failure; success prints "ALL RLS TESTS PASSED".
\set ON_ERROR_STOP 1

-- Users: free adult, premium adult, coach, 14-year-old without consent.
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-00000000000c'), ('00000000-0000-0000-0000-00000000000d');
insert into public.entitlements (user_id, entitlement, expires_at) values
  ('00000000-0000-0000-0000-00000000000b', 'premium', now() + interval '30 days'),
  ('00000000-0000-0000-0000-00000000000c', 'coach', now() + interval '30 days');

create function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.check(ok boolean, msg text) returns text language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAILED: %', msg; end if; return 'ok: ' || msg; end $$;

-- 1. Birth date sets the consent status; consent cannot be self-granted.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
update profiles set birth_date = current_date - interval '14 years' where id = auth.uid();
select pg_temp.check((select consent_status from profiles where id = auth.uid()) = 'pending', 'under-16 becomes pending');
commit;
do $$ begin
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', true);
    set local role authenticated;
    update profiles set consent_status = 'granted' where id = auth.uid();
    raise exception 'FAILED: user could grant own consent';
  exception when insufficient_privilege then null; end;
end $$;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
update profiles set birth_date = '1990-01-01' where id = auth.uid();
commit;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
update profiles set birth_date = '1995-05-05' where id = auth.uid();
commit;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
update profiles set birth_date = '1980-03-03' where id = auth.uid();
commit;
do $$ begin
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
    set local role authenticated;
    update profiles set birth_date = '2000-01-01' where id = auth.uid();
    raise exception 'FAILED: birth date changed twice';
  exception when raise_exception then
    if sqlerrm like 'FAILED%' then raise; end if;
  end;
end $$;

insert into storage.objects (bucket_id, name) values ('drill-videos', 'fh/fh_line.mp4');

-- 2. Premium drills: hidden from free users, visible to premium and coach; teasers for all.
select count(*) as n_drills from public.drills \gset
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from drills) = 0, 'free user sees no premium drills');
select pg_temp.check((select count(*) from drill_teasers) = :n_drills, 'free user sees teasers');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'drill-videos') = 0, 'free user cannot read videos');
rollback;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from drills) = :n_drills, 'premium user sees premium drills');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'drill-videos') = 1, 'premium user reads videos');
rollback;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from drills) = :n_drills, 'coach includes premium');
rollback;

-- 3. Session sync: allowed for premium, refused for free users.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into sessions (id, user_id, started_at, duration_sec, plan_id, plan_name, source)
  values (gen_random_uuid(), auth.uid(), now(), 1200, 'p', '{"he":"p","en":"p"}', 'free');
commit;
do $$ begin
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
    set local role authenticated;
    insert into sessions (id, user_id, started_at, duration_sec, plan_id, plan_name, source)
      values (gen_random_uuid(), auth.uid(), now(), 600, 'p', '{"he":"p","en":"p"}', 'free');
    raise exception 'FAILED: free user synced a session';
  exception when insufficient_privilege then null; end;
end $$;

-- 4. Entitlements cannot be self-granted.
do $$ begin
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
    set local role authenticated;
    insert into entitlements (user_id, entitlement) values (auth.uid(), 'premium');
    raise exception 'FAILED: user granted own entitlement';
  exception when insufficient_privilege then null; end;
end $$;

-- 5. Coach flow: invite → join → coach reads athlete sessions → assigns a plan.
create temp table t_code (code text);
grant all on t_code to authenticated;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into t_code select create_coach_invite();
commit;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select join_coach((select lower(code) from t_code));
commit;
do $$ begin  -- under-16 without consent cannot join
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', true);
    set local role authenticated;
    perform join_coach((select code from t_code));
    raise exception 'FAILED: minor joined coach without consent';
  exception when insufficient_privilege then null; end;
end $$;
do $$ begin  -- premium user cannot create invites
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
    set local role authenticated;
    perform create_coach_invite();
    raise exception 'FAILED: non-coach created invite';
  exception when insufficient_privilege then null; end;
end $$;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from sessions) = 1, 'coach sees athlete session');
select pg_temp.check((select count(*) from profiles) = 2, 'coach sees own + athlete profile');
insert into assigned_plans (coach_id, athlete_id, plan, note)
  values (auth.uid(), '00000000-0000-0000-0000-00000000000b', '{"id":"coach","name":{"he":"הגשות","en":"Serves"},"source":"coach","items":[{"drillId":"sv_short","sec":300,"reps":0,"restSec":0}]}', 'Focus on serves');
commit;
do $$ begin  -- coach cannot assign to someone who is not their athlete
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', true);
    set local role authenticated;
    insert into assigned_plans (coach_id, athlete_id, plan)
      values (auth.uid(), '00000000-0000-0000-0000-00000000000a', '{"id":"coach","name":{"he":"הגשות","en":"Serves"},"source":"coach","items":[{"drillId":"sv_short","sec":300,"reps":0,"restSec":0}]}');
    raise exception 'FAILED: coach assigned to a stranger';
  exception when insufficient_privilege then null; end;
end $$;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from sessions) = 0, 'stranger sees no sessions');
select pg_temp.check((select count(*) from assigned_plans) = 0, 'stranger sees no plans');
rollback;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from assigned_plans) = 1, 'athlete sees assigned plan');
update assigned_plans set completed_at = now();
commit;

-- 6. 30-athlete limit.
insert into auth.users (id) select gen_random_uuid() from generate_series(1, 30);
update profiles set birth_date = '1990-01-01' where birth_date is null and id <> '00000000-0000-0000-0000-00000000000d';
insert into coach_links (coach_id, athlete_id)
  select '00000000-0000-0000-0000-00000000000c', id from auth.users
  where id not in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b',
                   '00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000d')
  limit 29;
do $$ begin
  begin
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
    set local role authenticated;
    perform join_coach((select code from t_code));
    raise exception 'FAILED: 31st athlete joined';
  exception when sqlstate 'P0001' then null; end;
end $$;

-- 7. Account deletion cascades.
delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select count(*) from sessions) = 0, 'sessions deleted with user');
select pg_temp.check((select count(*) from assigned_plans) = 0, 'plans deleted with user');
select pg_temp.check((select count(*) from entitlements where user_id = '00000000-0000-0000-0000-00000000000b') = 0, 'entitlements deleted');

select 'ALL RLS TESTS PASSED' as result;
