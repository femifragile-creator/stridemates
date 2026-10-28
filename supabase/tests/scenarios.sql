-- End-to-end checks of the security rules. Run against a fresh database after
-- local_stub.sql, the migration and seed.sql. Any failure stops the script.
\set ON_ERROR_STOP on
\set QUIET on

-- expect_error(sql, fragment): runs sql as the current role, passes only if it fails with the fragment.
create or replace function public.expect_error(q text, frag text) returns void language plpgsql as $$
begin
  execute q;
  raise exception 'EXPECTED FAILURE DID NOT HAPPEN: %', q;
exception when others then
  if sqlerrm like 'EXPECTED FAILURE%' then raise; end if;
  if position(lower(frag) in lower(sqlerrm)) = 0 then
    raise exception 'Wrong error for %: got "%" wanted "%"', q, sqlerrm, frag;
  end if;
end $$;
grant execute on function public.expect_error(text, text) to authenticated;

insert into auth.users (id, email, phone, email_confirmed_at, phone_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'ada@example.com', '2348030000001', now(), now()),
  ('00000000-0000-0000-0000-00000000000b', 'bayo@example.com', '2348030000002', now(), now()),
  ('00000000-0000-0000-0000-00000000000c', 'chi@example.com', null, now(), null),
  ('00000000-0000-0000-0000-00000000000d', 'dele@example.com', '2348030000004', now(), now()),
  ('00000000-0000-0000-0000-00000000000e', 'mod@example.com', '2348030000005', now(), now());

create or replace function pg_temp.as_user(uid text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', uid, false) $$;

-- ---------- Profiles ----------
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into profiles (id, alias, area_id, activities) values (auth.uid(), 'MorningMiles', 'ibadan-bodija', '{Walking}');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into profiles (id, alias, area_id, activities) values (auth.uid(), 'SundayStrider', 'ibadan-agodi', '{Walking,Running}');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
insert into profiles (id, alias, area_id) values (auth.uid(), 'QuietPacer', 'ibadan-bodija');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
insert into profiles (id, alias, area_id) values (auth.uid(), 'ModOne', 'ibadan-bodija');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select expect_error($q$insert into profiles (id, alias, area_id) values (auth.uid(), 'NoPhone', 'ibadan-bodija')$q$, 'row-level security');
\echo ok: unverified phone cannot create a profile
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select expect_error($q$insert into profiles (id, alias, area_id) values (auth.uid(), 'sundaystrider', 'ibadan-bodija')$q$, 'duplicate');
select expect_error($q$update profiles set suspended_until = null, is_moderator = true where id = auth.uid()$q$, 'permission denied');
\echo ok: aliases are unique and users cannot edit moderation fields
select expect_error($q$select 1 from auth.users$q$, 'permission denied');
\echo ok: users cannot read emails or phone numbers

-- ---------- Meetups ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into meetups (id, organiser_id, activity, area_id, landmark, starts_at, max_size, vibe, approval) values
  ('10000000-0000-0000-0000-000000000001', auth.uid(), 'Walking', 'ibadan-bodija', 'Bodija Market, main entrance', now() + interval '1 day', 3, 'Easy pace', 'manual'),
  ('10000000-0000-0000-0000-000000000002', auth.uid(), 'Running', 'ibadan-bodija', 'Secretariat road junction', now() + interval '2 days', 8, '', 'auto');
do $$ begin
  if not (select founded_area from meetups where id = '10000000-0000-0000-0000-000000000001') then raise exception 'first meetup should found the area'; end if;
  if (select founded_area from meetups where id = '10000000-0000-0000-0000-000000000002') then raise exception 'second meetup should not found'; end if;
  if (select count(*) from meetup_secrets) <> 2 then raise exception 'organiser should see both secrets'; end if;
end $$;
select expect_error($q$insert into meetups (organiser_id, activity, area_id, landmark, starts_at, max_size) values (auth.uid(), 'Walking', 'ibadan-bodija', 'Somewhere', now() - interval '1 hour', 4)$q$, 'future');
\echo ok: founding flag, session secrets, no meetups in the past

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
do $$ begin
  if (select count(*) from feed('ibadan-agodi')) <> 2 then raise exception 'Agodi user should see the Bodija meetups (about 2 km away)'; end if;
  if (select count(*) from feed('lagos-yaba')) <> 0 then raise exception 'Lagos user should not see Ibadan meetups'; end if;
  if (select count(*) from feed('ibadan-agodi', 'Running')) <> 1 then raise exception 'activity filter'; end if;
  if (select count(*) from meetup_secrets) <> 0 then raise exception 'browser must not see session secrets'; end if;
end $$;
\echo ok: feed respects distance and filters, secrets hidden from browsers

select expect_error($q$select request_to_join('10000000-0000-0000-0000-000000000001', '', '')$q$, 'little about');
do $$ begin
  if request_to_join('10000000-0000-0000-0000-000000000001', 'I walk alone most mornings', 'Chatty after the first km') <> 'pending' then raise exception 'manual meetup should be pending'; end if;
end $$;
select expect_error($q$select request_to_join('10000000-0000-0000-0000-000000000002', 'Want to run', 'Slow but steady')$q$, 'one meetup at a time');
\echo ok: join request needs a note, new users hold one meetup at a time
do $$ begin
  if (select count(*) from messages) <> 0 then raise exception 'pending user sees chat'; end if;
end $$;
select expect_error($q$insert into messages (meetup_id, user_id, body) values ('10000000-0000-0000-0000-000000000001', auth.uid(), 'hi')$q$, 'row-level security');
select expect_error($q$select check_in('10000000-0000-0000-0000-000000000001')$q$, 'confirmed members');
\echo ok: chat and check-in locked until confirmed

select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select expect_error($q$select decide_request('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', true)$q$, 'only the organiser');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select decide_request('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', true);
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into messages (meetup_id, user_id, body) values ('10000000-0000-0000-0000-000000000001', auth.uid(), 'Count me in');
do $$ begin
  if (select count(*) from meetup_secrets) <> 1 then raise exception 'confirmed member should see the secret'; end if;
  if (select count(*) from meetup_members where meetup_id = '10000000-0000-0000-0000-000000000001') <> 2 then raise exception 'board should list 2 confirmed'; end if;
end $$;
\echo ok: approval unlocks chat, secret and board

-- Meetup day: move the start time to just now.
reset role;
update meetups set starts_at = now() - interval '10 minutes' where id = '10000000-0000-0000-0000-000000000001';
set role authenticated;
select check_in('10000000-0000-0000-0000-000000000001');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select check_in('10000000-0000-0000-0000-000000000001');
select rate_meetup('10000000-0000-0000-0000-000000000001', 4, 'heat');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select rate_meetup('10000000-0000-0000-0000-000000000001', 4, 'rain');
select expect_error($q$select rate_meetup('10000000-0000-0000-0000-000000000001', 3, null)$q$, 'duplicate');
do $$ begin
  if meetups_completed(auth.uid()) <> 1 then raise exception 'B should have 1 completed'; end if;
  if not (select 'all_weather' = any(badges) from public_profiles where id = auth.uid()) then raise exception 'B saw rain and heat'; end if;
  if not (select 'founding_strider' = any(badges) from public_profiles where id = '00000000-0000-0000-0000-00000000000a') then raise exception 'A founded Bodija'; end if;
  if (select count(*) from ratings) <> 1 then raise exception 'ratings are private to the rater'; end if;
end $$;
\echo ok: check-in, one rating each, completed count, badges

-- Now B has completed a meetup, the one-at-a-time limit lifts.
select request_to_join('10000000-0000-0000-0000-000000000002', 'Want to run', 'Slow but steady');
\echo ok: limit lifts after first stride

-- ---------- Groups ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select expect_error($q$select create_group('Dawn Walkers', 'Walking', 'ibadan-bodija', 'daily', 'Every day, 6:00 AM')$q$, 'after your first meetup');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select create_group('Dawn Walkers', 'Walking', 'ibadan-bodija', 'daily', 'Every day, 6:00 AM');
select group_check_in((select id from stride_groups limit 1), 'striding');
reset role;
update stride_groups set last_activity_at = now() - interval '95 days';
select refresh_group_states();
do $$ begin
  if (select nudged_at from stride_groups) is null then raise exception 'should nudge at 90 days'; end if;
end $$;
update stride_groups set last_activity_at = now() - interval '125 days';
select refresh_group_states();
do $$ begin
  if (select state from stride_groups) <> 'archived' then raise exception 'should archive at 120 days'; end if;
end $$;
set role authenticated;
select group_check_in((select id from stride_groups limit 1), 'maybe');
do $$ begin
  if (select state from stride_groups) <> 'active' then raise exception 'check-in should reactivate'; end if;
end $$;
\echo ok: groups need a completed meetup, nudge, archive and reactivate

-- ---------- Reports and the blacklist ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select expect_error($q$select file_report('00000000-0000-0000-0000-00000000000a', null, null, 'theft', '')$q$, 'only report people');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select file_report('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', null, 'physical_threat', 'test');
reset role;
do $$ begin
  if (select suspended_until from profiles where id = '00000000-0000-0000-0000-00000000000a') <> 'infinity' then raise exception 'urgent report should suspend immediately'; end if;
end $$;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select expect_error($q$insert into messages (meetup_id, user_id, body) values ('10000000-0000-0000-0000-000000000001', auth.uid(), 'hello?')$q$, 'row-level security');
\echo ok: urgent report suspends at once, suspended users cannot post
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select expect_error($q$select resolve_report((select id from reports limit 1), true)$q$, 'moderators only');
select expect_error($q$select delete_account_and_ban('00000000-0000-0000-0000-00000000000a')$q$, 'permission denied');
reset role;
update profiles set is_moderator = true where id = '00000000-0000-0000-0000-00000000000e';
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
do $$ begin
  if resolve_report((select id from reports limit 1), true) <> 'deletion' then raise exception 'upheld urgent report should delete'; end if;
end $$;
reset role;
do $$ begin
  if exists (select 1 from auth.users where email = 'ada@example.com') then raise exception 'account should be gone'; end if;
  if (select count(*) from banned_identities) <> 2 then raise exception 'email and phone should be blacklisted'; end if;
  if exists (select 1 from banned_identities where hash like '%ada%') then raise exception 'stored in plain text'; end if;
end $$;
select expect_error($q$insert into auth.users (email, phone) values ('ADA@example.com ', null)$q$, 'can''t be used');
select expect_error($q$insert into auth.users (email, phone) values ('new@example.com', '+234 803 000 0001')$q$, 'can''t be used');
\echo ok: deletion blacklists hashed email and phone, sign-up with them is blocked

-- Minor offence ladder on B: warning, suspension, deletion.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
reset role;
-- Ada's meetups were removed with her account, so B organises a new one that D joins.
insert into meetups (id, organiser_id, activity, area_id, landmark, starts_at, max_size)
  values ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000b', 'Walking', 'ibadan-bodija', 'Bodija Market, main entrance', now() + interval '1 day', 6);
insert into meetup_members (meetup_id, user_id, status) values ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000d', 'confirmed');
set role authenticated;
do $$
declare i int; got text; want text[] := array['warning', 'suspension', 'deletion'];
begin
  for i in 1..3 loop
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
    perform file_report('00000000-0000-0000-0000-00000000000b', null, null, 'disrespect', '');
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000e', false);
    got := resolve_report((select id from reports where status = 'open' limit 1), true);
    if got <> want[i] then raise exception 'offence % gave %, wanted %', i, got, want[i]; end if;
  end loop;
end $$;
\echo ok: minor offences go warning, suspension, deletion
\echo ALL DATABASE CHECKS PASSED
