-- Stridemates database: schema, security rules and server-side logic.
-- Run this once in a new Supabase project (SQL editor, or `supabase db push`).
-- Then run supabase/seed.sql for the launch neighbourhoods.
--
-- Principles enforced here, not just in the app:
--   * Email and phone live only in Supabase Auth. No table here stores them.
--   * Deleted accounts have their email and phone hashed into a blacklist.
--   * Session codes and colour pairs are visible only to confirmed members.
--   * Chat is visible only to confirmed members.
--   * New users hold one meetup at a time until their first completed meetup.
--   * Only people with a completed meetup can create a Stride Group.

create extension if not exists pgcrypto with schema extensions;

-- ===================================================================
-- Tables
-- ===================================================================

create table public.areas (
  id   text primary key,
  city text not null check (city in ('Ibadan', 'Lagos', 'Abuja')),
  name text not null,
  lat  double precision not null,  -- approximate neighbourhood centre
  lng  double precision not null
);

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  alias          text not null check (alias ~ '^[A-Za-z0-9_]{3,20}$'),
  avatar         int  not null default 0 check (avatar between 0 and 11),
  personality    text not null default '' check (char_length(personality) <= 280),
  activities     text[] not null default '{}',
  preferred_time text not null default 'Flexible'
                 check (preferred_time in ('Early morning', 'Morning', 'Afternoon', 'Evening', 'Flexible')),
  area_id        text not null references public.areas (id),
  -- moderation (never exposed through public_profiles)
  is_moderator          boolean not null default false,
  suspended_until       timestamptz,
  upheld_minor_offences int not null default 0,
  created_at     timestamptz not null default now()
);
create unique index profiles_alias_lower on public.profiles (lower(alias));

create table public.banned_identities (
  hash       text primary key,   -- sha256 of normalised email or phone
  kind       text not null check (kind in ('email', 'phone')),
  created_at timestamptz not null default now()
);

create table public.meetups (
  id           uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references public.profiles (id) on delete cascade,
  activity     text not null check (activity in ('Walking','Running','Hiking','Gym','Cycling','Picnic','Adventure')),
  area_id      text not null references public.areas (id),
  landmark     text not null check (char_length(landmark) between 3 and 140),
  starts_at    timestamptz not null,
  max_size     int  not null check (max_size between 2 and 50),
  vibe         text not null default '' check (char_length(vibe) <= 160),
  approval     text not null default 'manual' check (approval in ('auto', 'manual')),
  founded_area boolean not null default false,  -- first meetup ever in this area
  cancelled    boolean not null default false,
  created_at   timestamptz not null default now()
);
create index meetups_area_time on public.meetups (area_id, starts_at);

create table public.meetup_secrets (
  meetup_id   uuid primary key references public.meetups (id) on delete cascade,
  code        text not null,
  pair_colour text not null,
  pair_symbol text not null
);

create table public.meetup_members (
  meetup_id     uuid not null references public.meetups (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  status        text not null check (status in ('pending', 'confirmed', 'declined', 'left')),
  why           text not null default '' check (char_length(why) <= 400),
  note          text not null default '' check (char_length(note) <= 400),
  requested_at  timestamptz not null default now(),
  decided_at    timestamptz,
  checked_in_at timestamptz,
  primary key (meetup_id, user_id)
);
create index meetup_members_user on public.meetup_members (user_id);

create table public.messages (
  id        uuid primary key default gen_random_uuid(),
  meetup_id uuid not null references public.meetups (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  body      text not null check (char_length(body) between 1 and 1000),
  sent_at   timestamptz not null default now()
);
create index messages_meetup on public.messages (meetup_id, sent_at);

create table public.ratings (
  meetup_id  uuid not null references public.meetups (id) on delete cascade,
  rater_id   uuid not null references public.profiles (id) on delete cascade,
  score      int  not null check (score between 1 and 4),  -- 4 great, 3 good, 2 okay, 1 not great
  weather    text check (weather in ('clear', 'rain', 'heat')),
  created_at timestamptz not null default now(),
  primary key (meetup_id, rater_id)
);

create table public.stride_groups (
  id               uuid primary key default gen_random_uuid(),
  organiser_id     uuid not null references public.profiles (id) on delete cascade,
  name             text not null check (char_length(name) between 3 and 60),
  activity         text not null check (activity in ('Walking','Running','Hiking','Gym','Cycling','Picnic','Adventure')),
  area_id          text not null references public.areas (id),
  frequency        text not null check (frequency in ('daily', 'weekly', 'monthly')),
  schedule_text    text not null default '' check (char_length(schedule_text) <= 80),
  state            text not null default 'active' check (state in ('active', 'archived')),
  last_activity_at timestamptz not null default now(),
  nudged_at        timestamptz,
  created_at       timestamptz not null default now()
);

create table public.group_members (
  group_id     uuid not null references public.stride_groups (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  status       text not null check (status in ('pending', 'confirmed', 'declined', 'left')),
  why          text not null default '' check (char_length(why) <= 400),
  note         text not null default '' check (char_length(note) <= 400),
  requested_at timestamptz not null default now(),
  decided_at   timestamptz,
  primary key (group_id, user_id)
);

create table public.group_messages (
  id       uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.stride_groups (id) on delete cascade,
  user_id  uuid not null references public.profiles (id) on delete cascade,
  body     text not null check (char_length(body) between 1 and 1000),
  sent_at  timestamptz not null default now()
);

create table public.group_checkins (
  group_id uuid not null references public.stride_groups (id) on delete cascade,
  user_id  uuid not null references public.profiles (id) on delete cascade,
  day      date not null,  -- Nigerian local date
  answer   text not null check (answer in ('striding', 'sitting_out', 'maybe')),
  primary key (group_id, user_id, day)
);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  reported_id uuid references public.profiles (id) on delete set null,
  meetup_id   uuid references public.meetups (id) on delete set null,
  group_id    uuid references public.stride_groups (id) on delete set null,
  category    text not null check (category in ('disrespect','bullying','sexual_harassment','physical_threat','theft')),
  details     text not null default '' check (char_length(details) <= 2000),
  status      text not null default 'open' check (status in ('open', 'upheld', 'dismissed')),
  outcome     text,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz not null default now()
);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null,
  payload    jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at    timestamptz
);

-- ===================================================================
-- Helpers
-- ===================================================================

create or replace function public.identity_hash(kind text, value text)
returns text language sql immutable as $$
  select encode(extensions.digest(
    case when kind = 'email' then lower(trim(value))
         else regexp_replace(value, '\D', '', 'g') end, 'sha256'), 'hex')
$$;

-- Block sign-up (or a change of email/phone) with blacklisted credentials.
create or replace function public.block_banned_identities()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and exists (
       select 1 from public.banned_identities where hash = public.identity_hash('email', new.email)) then
    raise exception 'This email address can''t be used on Stridemates.';
  end if;
  if new.phone is not null and new.phone <> '' and exists (
       select 1 from public.banned_identities where hash = public.identity_hash('phone', new.phone)) then
    raise exception 'This phone number can''t be used on Stridemates.';
  end if;
  return new;
end $$;

create trigger block_banned_identities
  before insert or update of email, phone on auth.users
  for each row execute function public.block_banned_identities();

create or replace function public.is_verified(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from auth.users u
                 where u.id = uid and u.email_confirmed_at is not null and u.phone_confirmed_at is not null)
$$;

-- Verified, has a profile, not suspended.
create or replace function public.can_act()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_verified(auth.uid()) and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (p.suspended_until is null or p.suspended_until < now()))
$$;

create or replace function public.is_confirmed_member(m uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meetup_members
                 where meetup_id = m and user_id = auth.uid() and status = 'confirmed')
$$;

create or replace function public.is_group_member(g uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members
                 where group_id = g and user_id = auth.uid() and status = 'confirmed')
$$;

create or replace function public.meetups_completed(uid uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.meetup_members mm
  join public.meetups m on m.id = mm.meetup_id
  where mm.user_id = uid and mm.checked_in_at is not null and m.starts_at <= now()
$$;

create or replace function public.local_day(t timestamptz)
returns date language sql immutable as $$ select (t at time zone 'Africa/Lagos')::date $$;

create or replace function public.distance_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8 language sql immutable as $$
  select 2 * 6371 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

-- ===================================================================
-- Badges (mirror src/lib/rules.ts)
-- ===================================================================

create or replace function public.profile_badges(uid uuid)
returns text[] language plpgsql stable security definer set search_path = public as $$
declare
  badges_out text[] := '{}';
  attended_morning int; organised int; adventure int; raters int; streak int;
  saw_rain boolean; saw_heat boolean; founded boolean;
begin
  select exists (select 1 from meetups where organiser_id = uid and founded_area) into founded;

  select count(*) into attended_morning
  from meetup_members mm join meetups m on m.id = mm.meetup_id
  where mm.user_id = uid and mm.checked_in_at is not null and m.starts_at <= now()
    and extract(hour from m.starts_at at time zone 'Africa/Lagos') < 9;

  select bool_or(r.weather = 'rain'), bool_or(r.weather = 'heat') into saw_rain, saw_heat
  from meetup_members mm join ratings r on r.meetup_id = mm.meetup_id
  where mm.user_id = uid and mm.checked_in_at is not null;

  select count(*) into organised from meetups m
  where m.organiser_id = uid and m.starts_at <= now() and not m.cancelled
    and (select count(*) from meetup_members x where x.meetup_id = m.id and x.checked_in_at is not null) >= 2;

  select count(*) into adventure
  from meetup_members mm join meetups m on m.id = mm.meetup_id
  where mm.user_id = uid and mm.checked_in_at is not null and m.starts_at <= now()
    and m.activity in ('Hiking', 'Adventure');

  -- A positive rating counts towards everyone who checked in, except the rater.
  select count(distinct r.rater_id) into raters
  from meetup_members mm join ratings r on r.meetup_id = mm.meetup_id
  where mm.user_id = uid and mm.checked_in_at is not null and r.rater_id <> uid and r.score >= 3
    and exists (select 1 from meetup_members y where y.meetup_id = r.meetup_id
                and y.user_id = r.rater_id and y.checked_in_at is not null);

  select coalesce(max(n), 0) into streak from (
    select count(*) n from (
      select day, day - (row_number() over (order by day))::int as grp
      from (select distinct day from group_checkins where user_id = uid and answer = 'striding') d
    ) s group by grp
  ) runs;

  if founded then badges_out := array_append(badges_out, 'founding_strider'); end if;
  if attended_morning >= 5 then badges_out := array_append(badges_out, 'early_riser'); end if;
  if coalesce(saw_rain, false) and coalesce(saw_heat, false) then badges_out := array_append(badges_out, 'all_weather'); end if;
  if organised >= 5 then badges_out := array_append(badges_out, 'trailblazer'); end if;
  if streak >= 30 then badges_out := array_append(badges_out, 'anchor'); end if;
  if adventure >= 1 then badges_out := array_append(badges_out, 'adventure_ready'); end if;
  if raters >= 5 then badges_out := array_append(badges_out, 'good_energy'); end if;
  return badges_out;
end $$;

-- What other people may see about a profile. No contact details, no moderation fields.
create view public.public_profiles as
  select p.id, p.alias, p.avatar, p.personality, p.activities, p.preferred_time, p.area_id,
         public.meetups_completed(p.id) as meetups_completed,
         public.profile_badges(p.id)    as badges
  from public.profiles p;

-- ===================================================================
-- Meetup triggers
-- ===================================================================

create or replace function public.meetup_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.starts_at <= now() then raise exception 'Pick a time in the future.'; end if;
  new.founded_area := not exists (select 1 from meetups where area_id = new.area_id);
  return new;
end $$;
create trigger meetup_before_insert before insert on public.meetups
  for each row execute function public.meetup_before_insert();

create or replace function public.meetup_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  colours text[] := array['Blue','Green','Orange','Purple','Teal','Red','Gold','Navy'];
  symbols text[] := array['Flame','Wave','Leaf','Star','Bolt','Sun','Moon','Arrow'];
  c text; tries int := 0;
begin
  loop
    c := 'STRIDE-' || (100 + floor(random() * 900))::int;
    exit when not exists (
      select 1 from meetup_secrets s join meetups m on m.id = s.meetup_id
      where s.code = c and m.starts_at between new.starts_at - interval '1 day' and new.starts_at + interval '1 day');
    tries := tries + 1;
    if tries > 50 then exit; end if;
  end loop;
  insert into meetup_secrets values (new.id, c,
    colours[1 + floor(random() * array_length(colours, 1))::int],
    symbols[1 + floor(random() * array_length(symbols, 1))::int]);
  insert into meetup_members (meetup_id, user_id, status, decided_at)
    values (new.id, new.organiser_id, 'confirmed', now());
  return new;
end $$;
create trigger meetup_after_insert after insert on public.meetups
  for each row execute function public.meetup_after_insert();

-- ===================================================================
-- Actions (called from the app with supabase.rpc)
-- ===================================================================

create or replace function public.feed(p_area text, p_activity text default null)
returns table (
  id uuid, activity text, area_id text, landmark text, starts_at timestamptz, max_size int,
  confirmed_count int, vibe text, approval text, organiser_id uuid, organiser_alias text,
  organiser_avatar int, organiser_badges text[], organiser_completed int, distance_km float8
) language sql stable security definer set search_path = public as $$
  with home as (select lat, lng from areas where id = p_area),
       me as (select activities from profiles where id = auth.uid())
  select m.id, m.activity, m.area_id, m.landmark, m.starts_at, m.max_size,
         (select count(*)::int from meetup_members x where x.meetup_id = m.id and x.status = 'confirmed'),
         m.vibe, m.approval, p.id, p.alias, p.avatar,
         profile_badges(p.id), meetups_completed(p.id),
         distance_km(home.lat, home.lng, a.lat, a.lng) as km
  from meetups m
  join areas a on a.id = m.area_id
  join profiles p on p.id = m.organiser_id
  cross join home
  left join me on true
  where not m.cancelled
    and m.starts_at > now() - interval '1 hour'
    and (p_activity is null or m.activity = p_activity)
    and distance_km(home.lat, home.lng, a.lat, a.lng) <= 15
  order by local_day(m.starts_at),
           round(distance_km(home.lat, home.lng, a.lat, a.lng)),
           (m.activity = any(coalesce(me.activities, '{}'))) desc,
           m.starts_at
  limit 100
$$;

-- One meetup in the same shape as a feed row (for the meetup screen).
create or replace function public.meetup_summary(p_meetup uuid)
returns table (
  id uuid, activity text, area_id text, landmark text, starts_at timestamptz, max_size int,
  confirmed_count int, vibe text, approval text, organiser_id uuid, organiser_alias text,
  organiser_avatar int, organiser_badges text[], organiser_completed int
) language sql stable security definer set search_path = public as $$
  select m.id, m.activity, m.area_id, m.landmark, m.starts_at, m.max_size,
         (select count(*)::int from meetup_members x where x.meetup_id = m.id and x.status = 'confirmed'),
         m.vibe, m.approval, p.id, p.alias, p.avatar, profile_badges(p.id), meetups_completed(p.id)
  from meetups m join profiles p on p.id = m.organiser_id
  where m.id = p_meetup
$$;

create or replace function public.request_to_join(p_meetup uuid, p_why text, p_note text)
returns text language plpgsql security definer set search_path = public as $$
declare m meetups; confirmed int; active int; new_status text;
begin
  if not can_act() then raise exception 'Verify your account and finish your profile first.'; end if;
  select * into m from meetups where id = p_meetup;
  if not found or m.cancelled then raise exception 'This meetup is no longer running.'; end if;
  if m.organiser_id = auth.uid() then raise exception 'You''re organising this one.'; end if;
  if m.starts_at <= now() then raise exception 'This meetup has already started.'; end if;
  if char_length(trim(p_why)) < 3 or char_length(trim(p_note)) < 3 then
    raise exception 'Say a little about why you''re interested and who you are.';
  end if;

  if meetups_completed(auth.uid()) = 0 then
    select count(*) into active from meetup_members mm join meetups x on x.id = mm.meetup_id
    where mm.user_id = auth.uid() and mm.status in ('pending', 'confirmed')
      and mm.checked_in_at is null and x.starts_at > now() - interval '3 hours';
    if active >= 1 then
      raise exception 'New Striders can join one meetup at a time. Finish your first stride and everything opens up.';
    end if;
  end if;

  select count(*) into confirmed from meetup_members where meetup_id = p_meetup and status = 'confirmed';
  if confirmed >= m.max_size then raise exception 'This meetup is full.'; end if;

  new_status := case when m.approval = 'auto' then 'confirmed' else 'pending' end;
  insert into meetup_members (meetup_id, user_id, status, why, note, decided_at)
  values (p_meetup, auth.uid(), new_status, trim(p_why), trim(p_note),
          case when new_status = 'confirmed' then now() end)
  on conflict (meetup_id, user_id) do update
    set status = excluded.status, why = excluded.why, note = excluded.note,
        requested_at = now(), decided_at = excluded.decided_at
    where meetup_members.status in ('left');
  insert into notifications (user_id, kind, payload)
    values (m.organiser_id, 'join_request', jsonb_build_object('meetup_id', p_meetup, 'user_id', auth.uid()));
  return new_status;
end $$;

create or replace function public.decide_request(p_meetup uuid, p_user uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare m meetups; confirmed int;
begin
  select * into m from meetups where id = p_meetup;
  if m.organiser_id is distinct from auth.uid() then raise exception 'Only the organiser can do that.'; end if;
  if p_approve then
    select count(*) into confirmed from meetup_members where meetup_id = p_meetup and status = 'confirmed';
    if confirmed >= m.max_size then raise exception 'This meetup is full.'; end if;
  end if;
  update meetup_members set status = case when p_approve then 'confirmed' else 'declined' end, decided_at = now()
  where meetup_id = p_meetup and user_id = p_user and status = 'pending';
  insert into notifications (user_id, kind, payload)
    values (p_user, case when p_approve then 'request_approved' else 'request_declined' end,
            jsonb_build_object('meetup_id', p_meetup));
end $$;

create or replace function public.leave_meetup(p_meetup uuid)
returns void language sql security definer set search_path = public as $$
  update meetup_members set status = 'left'
  where meetup_id = p_meetup and user_id = auth.uid() and checked_in_at is null
    and not exists (select 1 from meetups where id = p_meetup and organiser_id = auth.uid())
$$;

create or replace function public.check_in(p_meetup uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m meetups;
begin
  select * into m from meetups where id = p_meetup;
  if not is_confirmed_member(p_meetup) then raise exception 'Only confirmed members can check in.'; end if;
  if now() < m.starts_at - interval '1 hour' or now() > m.starts_at + interval '3 hours' then
    raise exception 'Check-in opens an hour before the start time.';
  end if;
  update meetup_members set checked_in_at = coalesce(checked_in_at, now())
  where meetup_id = p_meetup and user_id = auth.uid();
end $$;

create or replace function public.rate_meetup(p_meetup uuid, p_score int, p_weather text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from meetup_members mm join meetups m on m.id = mm.meetup_id
                 where mm.meetup_id = p_meetup and mm.user_id = auth.uid()
                   and mm.checked_in_at is not null and m.starts_at <= now()) then
    raise exception 'You can rate a meetup after you''ve checked in and it has started.';
  end if;
  insert into ratings (meetup_id, rater_id, score, weather) values (p_meetup, auth.uid(), p_score, p_weather);
end $$;

-- ----- Stride Groups -----

create or replace function public.create_group(p_name text, p_activity text, p_area text, p_frequency text, p_schedule text)
returns uuid language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  if not can_act() then raise exception 'Verify your account and finish your profile first.'; end if;
  if meetups_completed(auth.uid()) < 1 then
    raise exception 'You can start a Stride Group after your first meetup.';
  end if;
  insert into stride_groups (organiser_id, name, activity, area_id, frequency, schedule_text)
    values (auth.uid(), p_name, p_activity, p_area, p_frequency, p_schedule) returning id into g;
  insert into group_members (group_id, user_id, status, decided_at) values (g, auth.uid(), 'confirmed', now());
  return g;
end $$;

create or replace function public.request_group_join(p_group uuid, p_why text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare g stride_groups;
begin
  if not can_act() then raise exception 'Verify your account and finish your profile first.'; end if;
  if char_length(trim(p_why)) < 3 or char_length(trim(p_note)) < 3 then
    raise exception 'Say a little about why you''re interested and who you are.';
  end if;
  select * into g from stride_groups where id = p_group;
  insert into group_members (group_id, user_id, status, why, note) values (p_group, auth.uid(), 'pending', trim(p_why), trim(p_note))
  on conflict (group_id, user_id) do nothing;
  insert into notifications (user_id, kind, payload)
    values (g.organiser_id, 'group_join_request', jsonb_build_object('group_id', p_group, 'user_id', auth.uid()));
end $$;

create or replace function public.decide_group_request(p_group uuid, p_user uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from stride_groups where id = p_group and organiser_id = auth.uid()) then
    raise exception 'Only the organiser can do that.';
  end if;
  update group_members set status = case when p_approve then 'confirmed' else 'declined' end, decided_at = now()
  where group_id = p_group and user_id = p_user and status = 'pending';
end $$;

-- Daily check-in. Any activity also wakes an archived group back up.
create or replace function public.group_check_in(p_group uuid, p_answer text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_group_member(p_group) then raise exception 'Only group members can check in.'; end if;
  insert into group_checkins (group_id, user_id, day, answer)
    values (p_group, auth.uid(), local_day(now()), p_answer)
  on conflict (group_id, user_id, day) do update set answer = excluded.answer;
  update stride_groups set last_activity_at = now(), nudged_at = null, state = 'active' where id = p_group;
end $$;

-- Run daily (see README: pg_cron). 90 idle days: nudge organiser. 30 more: archive (never delete).
create or replace function public.refresh_group_states()
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, kind, payload)
    select organiser_id, 'group_idle_nudge', jsonb_build_object('group_id', id)
    from stride_groups
    where state = 'active' and nudged_at is null and last_activity_at < now() - interval '90 days';
  update stride_groups set nudged_at = now()
    where state = 'active' and nudged_at is null and last_activity_at < now() - interval '90 days';
  update stride_groups set state = 'archived'
    where state = 'active' and nudged_at is not null and last_activity_at < now() - interval '120 days';
end $$;

-- ----- Reporting and moderation -----

create or replace function public.file_report(p_reported uuid, p_meetup uuid, p_group uuid, p_category text, p_details text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare urgent boolean := p_category in ('sexual_harassment', 'physical_threat', 'theft');
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  -- You can only report someone you've actually shared a meetup or group with.
  if not exists (
      select 1 from meetup_members a join meetup_members b on a.meetup_id = b.meetup_id
      where a.user_id = auth.uid() and b.user_id = p_reported and a.status = 'confirmed' and b.status = 'confirmed')
     and not exists (
      select 1 from group_members a join group_members b on a.group_id = b.group_id
      where a.user_id = auth.uid() and b.user_id = p_reported and a.status = 'confirmed' and b.status = 'confirmed') then
    raise exception 'You can only report people you''ve met through Stridemates.';
  end if;
  insert into reports (reporter_id, reported_id, meetup_id, group_id, category, details)
    values (auth.uid(), p_reported, p_meetup, p_group, p_category, coalesce(p_details, ''));
  if urgent then
    update profiles set suspended_until = 'infinity' where id = p_reported;  -- pending review
  end if;
  return jsonb_build_object('urgent', urgent,
    'message', 'Your safety matters beyond this app. If you were harmed or threatened, consider reporting it to the police.');
end $$;

create or replace function public.delete_account_and_ban(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare u record;
begin
  select email, phone into u from auth.users where id = p_user;
  if u.email is not null then
    insert into banned_identities (hash, kind) values (identity_hash('email', u.email), 'email') on conflict do nothing;
  end if;
  if u.phone is not null and u.phone <> '' then
    insert into banned_identities (hash, kind) values (identity_hash('phone', u.phone), 'phone') on conflict do nothing;
  end if;
  delete from auth.users where id = p_user;  -- cascades to profile and everything they own
end $$;
revoke all on function public.delete_account_and_ban(uuid) from public, anon, authenticated;

create or replace function public.resolve_report(p_report uuid, p_upheld boolean)
returns text language plpgsql security definer set search_path = public as $$
declare r reports; prior int; urgent boolean; v_outcome text;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_moderator) then
    raise exception 'Moderators only.';
  end if;
  select * into r from reports where id = p_report and status = 'open';
  if not found then raise exception 'Report not found or already resolved.'; end if;
  urgent := r.category in ('sexual_harassment', 'physical_threat', 'theft');

  if not p_upheld then
    if urgent then update profiles set suspended_until = null where id = r.reported_id; end if;
    update reports set status = 'dismissed', resolved_by = auth.uid(), resolved_at = now() where id = p_report;
    return 'dismissed';
  end if;

  select upheld_minor_offences into prior from profiles where id = r.reported_id;
  v_outcome := case when urgent then 'deletion'
                  when prior + 1 = 1 then 'warning'
                  when prior + 1 = 2 then 'suspension'
                  else 'deletion' end;
  update reports set status = 'upheld', outcome = v_outcome, resolved_by = auth.uid(), resolved_at = now() where id = p_report;

  if v_outcome = 'warning' then
    update profiles set upheld_minor_offences = prior + 1 where id = r.reported_id;
    insert into notifications (user_id, kind) values (r.reported_id, 'warning');
  elsif v_outcome = 'suspension' then
    update profiles set upheld_minor_offences = prior + 1, suspended_until = now() + interval '14 days' where id = r.reported_id;
  else
    perform delete_account_and_ban(r.reported_id);
  end if;
  return v_outcome;
end $$;

-- ===================================================================
-- Row-level security
-- ===================================================================

alter table public.areas             enable row level security;
alter table public.profiles          enable row level security;
alter table public.banned_identities enable row level security;  -- no policies: nobody reads it
alter table public.meetups           enable row level security;
alter table public.meetup_secrets    enable row level security;
alter table public.meetup_members    enable row level security;
alter table public.messages          enable row level security;
alter table public.ratings           enable row level security;
alter table public.stride_groups     enable row level security;
alter table public.group_members     enable row level security;
alter table public.group_messages    enable row level security;
alter table public.group_checkins    enable row level security;
alter table public.reports           enable row level security;
alter table public.notifications     enable row level security;

create policy "areas readable" on public.areas for select to authenticated, anon using (true);

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile create" on public.profiles for insert to authenticated
  with check (id = auth.uid() and public.is_verified(auth.uid()));
create policy "own profile edit" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- Stop users editing their own moderation fields.
revoke update on public.profiles from authenticated;
grant update (alias, avatar, personality, activities, preferred_time, area_id) on public.profiles to authenticated;
grant select on public.public_profiles to authenticated;

create policy "meetups readable" on public.meetups for select to authenticated using (true);
create policy "create meetup" on public.meetups for insert to authenticated
  with check (organiser_id = auth.uid() and public.can_act());
create policy "organiser edits meetup" on public.meetups for update to authenticated
  using (organiser_id = auth.uid()) with check (organiser_id = auth.uid());

create policy "secret for confirmed members" on public.meetup_secrets for select to authenticated
  using (public.is_confirmed_member(meetup_id));

create policy "membership visibility" on public.meetup_members for select to authenticated using (
  user_id = auth.uid()
  or exists (select 1 from public.meetups m where m.id = meetup_id and m.organiser_id = auth.uid())
  or (status = 'confirmed' and public.is_confirmed_member(meetup_id)));

create policy "chat read" on public.messages for select to authenticated using (public.is_confirmed_member(meetup_id));
create policy "chat write" on public.messages for insert to authenticated
  with check (user_id = auth.uid() and public.is_confirmed_member(meetup_id) and public.can_act());

create policy "own ratings" on public.ratings for select to authenticated using (rater_id = auth.uid());

create policy "groups readable" on public.stride_groups for select to authenticated using (true);
create policy "group membership visibility" on public.group_members for select to authenticated using (
  user_id = auth.uid()
  or exists (select 1 from public.stride_groups g where g.id = group_id and g.organiser_id = auth.uid())
  or (status = 'confirmed' and public.is_group_member(group_id)));
create policy "group chat read" on public.group_messages for select to authenticated using (public.is_group_member(group_id));
create policy "group chat write" on public.group_messages for insert to authenticated
  with check (user_id = auth.uid() and public.is_group_member(group_id) and public.can_act());
create policy "group checkins read" on public.group_checkins for select to authenticated using (public.is_group_member(group_id));

create policy "own reports" on public.reports for select to authenticated using (
  reporter_id = auth.uid() or exists (select 1 from public.profiles where id = auth.uid() and is_moderator));

create policy "own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "mark notifications read" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Live updates for chat, the check-in board and group check-ins.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages, public.meetup_members,
      public.group_messages, public.group_checkins;
  end if;
end $$;
