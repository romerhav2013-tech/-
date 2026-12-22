-- Behaviour checks for 0003_hardening: the 16+ age gate, the AI coach daily limit, parental
-- consent attempts, server-set updated_at, size limits on sessions and coach plans, coach
-- invite codes and the limit on guessing them. Runs on a fresh database after the stub and
-- every migration (scripts/test-db.sh). Each check raises on failure and prints "OK ..." when it passes.
\set ON_ERROR_STOP 1
-- users
insert into auth.users (id) values
 ('00000000-0000-0000-0000-00000000000a'), -- adult
 ('00000000-0000-0000-0000-00000000000b'), -- minor, pending
 ('00000000-0000-0000-0000-00000000000c'), -- turned 16 while pending
 ('00000000-0000-0000-0000-00000000000d'), -- coach
 ('00000000-0000-0000-0000-00000000000e'); -- second athlete
select count(*) as profiles_created from public.profiles;

-- birth dates set by the users themselves (the guard decides consent)
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
update public.profiles set birth_date = '1990-05-15' where id = auth.uid();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
update public.profiles set birth_date = (current_date - interval '13 years')::date where id = auth.uid();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000d',false);
update public.profiles set birth_date = '1985-01-01' where id = auth.uid();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000e',false);
update public.profiles set birth_date = '2000-01-01' where id = auth.uid();
reset role;
-- the "turned 16" user: consent was requested when 15 and is still pending
select set_config('request.jwt.claim.role','service_role',false);
update public.profiles set birth_date = (current_date - interval '16 years' - interval '1 day')::date, consent_status = 'pending'
 where id = '00000000-0000-0000-0000-00000000000c';
select set_config('request.jwt.claim.role','',false);

do $$ begin
  assert (select consent_status from public.profiles where id = '00000000-0000-0000-0000-00000000000b') = 'pending', 'minor pending';
  assert public.cloud_allowed('00000000-0000-0000-0000-00000000000a'), 'adult allowed';
  assert not public.cloud_allowed('00000000-0000-0000-0000-00000000000b'), 'minor blocked';
  assert public.cloud_allowed('00000000-0000-0000-0000-00000000000c'), '16+ allowed although consent pending';
  raise notice 'OK 1 age gate';
end $$;

-- 2. AI slots: limit 2 -> two ids then null; and the user cannot delete rows any more
do $$ declare a uuid; b uuid; c uuid; begin
  a := public.reserve_ai_slot('00000000-0000-0000-0000-00000000000a', 'fh_drive', 2);
  b := public.reserve_ai_slot('00000000-0000-0000-0000-00000000000a', 'fh_drive', 2);
  c := public.reserve_ai_slot('00000000-0000-0000-0000-00000000000a', 'fh_drive', 2);
  assert a is not null and b is not null and c is null, 'ai slots';
  raise notice 'OK 2a ai daily limit';
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
delete from public.ai_feedback where user_id = auth.uid();
reset role;
do $$ begin
  assert (select count(*) from public.ai_feedback where user_id = '00000000-0000-0000-0000-00000000000a') = 2, 'rows survive delete';
  raise notice 'OK 2b user cannot reset the limit';
end $$;
-- reserve_ai_slot is not callable by app users
set role authenticated;
do $$ begin
  begin
    perform public.reserve_ai_slot('00000000-0000-0000-0000-00000000000a', 'fh_drive', 99);
    raise exception 'should not be callable';
  exception when insufficient_privilege then raise notice 'OK 2c reserve_ai_slot is service-only';
  end;
end $$;
reset role;

-- 3. consent attempts
insert into public.parental_consents (id, user_id, parent_email, token_hash, code_hash)
values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000b', 'p@example.com', 'x', 'y');
do $$ declare r int[] := '{}'; v int; begin
  for i in 1..6 loop
    v := public.use_consent_attempt('00000000-0000-0000-0000-0000000000f1', 5);
    r := r || coalesce(v, -1);
  end loop;
  assert r = '{1,2,3,4,5,-1}', 'attempts ' || r::text;
  raise notice 'OK 3 consent attempts %', r;
end $$;

-- 4. sessions: server sets updated_at, size limits
insert into public.sessions (id, user_id, started_at, duration_sec, plan_id, plan_name, source, updated_at)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', now(), 60, 'p', '{"he":"x","en":"x"}', 'free', '2000-01-01');
do $$ begin
  assert (select updated_at from public.sessions where id = '00000000-0000-0000-0000-0000000000a1') > now() - interval '1 minute', 'insert sets updated_at';
  raise notice 'OK 4a updated_at from the server on insert';
end $$;
select pg_sleep(0.05);
create temp table t0 as select updated_at from public.sessions where id = '00000000-0000-0000-0000-0000000000a1';
update public.sessions set feeling = 4 where id = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  assert (select s.updated_at > t.updated_at from public.sessions s, t0 t where s.id = '00000000-0000-0000-0000-0000000000a1'), 'update moves updated_at';
  raise notice 'OK 4b updated_at moves on update';
end $$;
do $$ begin
  begin
    update public.sessions set notes = jsonb_build_object('good', repeat('א', 4000)) where id = '00000000-0000-0000-0000-0000000000a1';
    raise exception 'oversized notes accepted';
  exception when check_violation then raise notice 'OK 4c oversized notes refused';
  end;
  update public.sessions set notes = jsonb_build_object('good', repeat('א', 500), 'improve', repeat('ב', 500)) where id = '00000000-0000-0000-0000-0000000000a1';
  raise notice 'OK 4d 2 x 500 Hebrew characters accepted';
end $$;

-- 5. coach plan shape
do $$ declare good jsonb := '{"name":{"he":"א","en":"a"},"items":[{"drillId":"fh_cross","sec":60,"reps":0,"restSec":30}]}'; begin
  insert into public.assigned_plans (coach_id, athlete_id, plan) values ('00000000-0000-0000-0000-00000000000d','00000000-0000-0000-0000-00000000000a', good);
  begin
    insert into public.assigned_plans (coach_id, athlete_id, plan) values ('00000000-0000-0000-0000-00000000000d','00000000-0000-0000-0000-00000000000a', '{"name":"x","items":[]}');
    raise exception 'empty plan accepted';
  exception when check_violation then null; end;
  begin
    insert into public.assigned_plans (coach_id, athlete_id, plan) values ('00000000-0000-0000-0000-00000000000d','00000000-0000-0000-0000-00000000000a', '{"name":"x","items":"nope"}');
    raise exception 'non-array items accepted';
  exception when check_violation then null; end;
  begin
    insert into public.assigned_plans (coach_id, athlete_id, plan)
      select '00000000-0000-0000-0000-00000000000d','00000000-0000-0000-0000-00000000000a',
             jsonb_build_object('name','x','items', (select jsonb_agg(jsonb_build_object('drillId','fh_cross','sec',60)) from generate_series(1,31)));
    raise exception '31 items accepted';
  exception when check_violation then null; end;
  raise notice 'OK 5 coach plan shape';
end $$;

-- 6. invites: coach creates a code, guesses are limited
insert into public.entitlements (user_id, entitlement) values ('00000000-0000-0000-0000-00000000000d', 'coach');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
do $$ begin
  begin
    perform public.create_coach_invite();
    raise exception 'non-coach made a code';
  exception when insufficient_privilege then raise notice 'OK 6a only coaches make codes';
  end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000d',false);
create temp table codes as select public.create_coach_invite() as code;
do $$ begin assert (select code from codes) ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$', 'code format'; raise notice 'OK 6b code %', (select code from codes); end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
do $$ declare r uuid; begin
  for i in 1..10 loop
    r := public.join_coach('ZZZZZZ');
    assert r is null, 'wrong code returns null';
  end loop;
  begin
    perform public.join_coach('ZZZZZZ');
    raise exception '11th guess allowed';
  exception when raise_exception then
    if sqlerrm <> 'too many attempts' then raise; end if;
    raise notice 'OK 6c 11th wrong guess in an hour is blocked';
  end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000e',false);
create temp table joined as select public.join_coach(lower((select code from codes))) as coach;
reset role;
do $$ begin
  assert (select coach from joined) = '00000000-0000-0000-0000-00000000000d', 'valid code joins';
  assert exists (select 1 from public.coach_links where athlete_id = '00000000-0000-0000-0000-00000000000e'), 'link made';
  raise notice 'OK 6d a valid code still joins';
end $$;
-- the minor without consent cannot join
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
do $$ begin
  begin
    perform public.join_coach('ZZZZZZ');
    raise exception 'minor joined';
  exception when insufficient_privilege then raise notice 'OK 6e minor needs consent';
  end;
end $$;
reset role;
select 'ALL BEHAVIOUR TESTS PASSED' as result;
