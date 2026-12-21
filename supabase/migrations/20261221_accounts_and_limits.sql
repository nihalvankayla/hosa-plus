-- HOSA+ access rules. Students reach only their own rows; officers go through the functions
-- at the bottom, which never return chats, notes, or planner tasks.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 1. Tighten existing tables ------------------------------------------------------------

-- These columns dropped the time zone, so browsers read saved times hours off.
alter table public.card_progress
  alter column last_seen type timestamptz using last_seen at time zone 'UTC',
  alter column updated_at type timestamptz using updated_at at time zone 'UTC';

-- Nothing here is for logged-out visitors.
revoke all on public.profiles, public.card_progress, public.quiz_attempts, public.flashcard_progress, public.user_events from anon;
revoke truncate, references, trigger on public.profiles, public.card_progress, public.quiz_attempts, public.flashcard_progress, public.user_events from authenticated;

-- Students could edit their own "role". Limit them to the one column the app saves.
revoke insert, update, delete on public.profiles from authenticated;
grant insert (id, name), update (name) on public.profiles to authenticated;

-- 2. Event choice: can be added once by the student, never changed by them ----------------

create table public.student_events (
  user_id uuid primary key references auth.users (id) on delete cascade,
  event_id text not null check (event_id ~ '^[a-z0-9-]{3,60}$'),
  chosen_at timestamptz not null default now()
);
alter table public.student_events enable row level security;
revoke all on public.student_events from anon, authenticated;
grant select, insert (user_id, event_id) on public.student_events to authenticated;
create policy "Students see their own event" on public.student_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students choose their event once" on public.student_events for insert to authenticated with check ((select auth.uid()) = user_id);

-- 3. Officers -----------------------------------------------------------------------------

create table public.officers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_lead boolean not null default false, -- leads can add and remove officers
  added_at timestamptz not null default now()
);
alter table public.officers enable row level security;
revoke all on public.officers from anon, authenticated;
grant select on public.officers to authenticated;
create policy "Officers see their own entry" on public.officers for select to authenticated using ((select auth.uid()) = user_id);

create function private.require_officer(lead_only boolean default false) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.officers o where o.user_id = auth.uid() and (o.is_lead or not lead_only)) then
    raise exception 'Officers only' using errcode = '42501';
  end if;
end $$;

-- 4. AI limits ----------------------------------------------------------------------------

create table private.ai_limits (
  only_row boolean primary key default true check (only_row),
  per_student int not null,
  per_day int not null
);
insert into private.ai_limits (per_student, per_day) values (5, 50);

create table private.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null, -- UTC, the same day OpenRouter counts by
  questions int not null default 0,
  refunds int not null default 0,
  primary key (user_id, day)
);

-- Called by the app's server before each AI question, with the student's own login.
create function public.use_ai_question() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
  allowed private.ai_limits;
  mine int;
  everyone int;
begin
  if me is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  -- One at a time, so a burst of requests can't slip past the limit.
  perform pg_advisory_xact_lock(hashtext('hosa_ai_usage'));
  select * into allowed from private.ai_limits;
  select coalesce(sum(u.questions), 0), coalesce(sum(u.questions) filter (where u.user_id = me), 0)
    into everyone, mine from private.ai_usage u where u.day = today;
  if mine >= allowed.per_student then return jsonb_build_object('allowed', false, 'reason', 'student', 'limit', allowed.per_student); end if;
  if everyone >= allowed.per_day then return jsonb_build_object('allowed', false, 'reason', 'chapter'); end if;
  insert into private.ai_usage as u (user_id, day, questions) values (me, today, 1)
    on conflict (user_id, day) do update set questions = u.questions + 1;
  return jsonb_build_object('allowed', true, 'remaining', allowed.per_student - mine - 1);
end $$;

-- Gives a question back when the AI fails. Capped so it can't be used to get around the limit.
create function public.refund_ai_question() returns void
language sql security definer set search_path = '' as $$
  update private.ai_usage set questions = questions - 1, refunds = refunds + 1
  where user_id = auth.uid() and day = (now() at time zone 'utc')::date and questions > 0 and refunds < 3;
$$;

-- 5. Officer tools ------------------------------------------------------------------------

create function public.officer_directory() returns table (
  id uuid, full_name text, email text, confirmed boolean, joined timestamptz, last_active timestamptz, event_id text,
  cards_started bigint, answers bigint, answers_right bigint, ai_questions bigint, is_officer boolean, is_lead boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_officer();
  return query
    select u.id, left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), 'Student'), 80), u.email::text,
      u.email_confirmed_at is not null, u.created_at, greatest(u.last_sign_in_at, c.latest), e.event_id,
      coalesce(c.started, 0), coalesce(c.seen, 0), coalesce(c.correct, 0), coalesce(a.asked, 0),
      o.user_id is not null, coalesce(o.is_lead, false)
    from auth.users u
    left join public.student_events e on e.user_id = u.id
    left join public.officers o on o.user_id = u.id
    left join (select p.user_id, count(*) started, sum(p.times_seen) seen, sum(p.times_correct) correct, max(p.updated_at) latest
               from public.card_progress p group by p.user_id) c on c.user_id = u.id
    left join (select g.user_id, sum(g.questions) asked from private.ai_usage g group by g.user_id) a on a.user_id = u.id
    order by 6 desc nulls last;
end $$;

create function public.officer_reset_event(student uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer();
  delete from public.student_events e where e.user_id = student;
end $$;

create function public.officer_set_officer(student uuid, make_officer boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer(lead_only => true);
  if student = auth.uid() then raise exception 'You cannot change your own access' using errcode = '42501'; end if;
  if make_officer then
    insert into public.officers (user_id) values (student) on conflict do nothing;
  else
    delete from public.officers o where o.user_id = student;
  end if;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.use_ai_question(), public.refund_ai_question(), public.officer_directory(), public.officer_reset_event(uuid), public.officer_set_officer(uuid, boolean) from public, anon;
grant execute on function public.use_ai_question(), public.refund_ai_question(), public.officer_directory(), public.officer_reset_event(uuid), public.officer_set_officer(uuid, boolean) to authenticated;
