-- One personal code for each student replaces the chapter code, team codes, and one-time judge
-- codes. A teammate types it to team up. A judge types it to score you.

create table private.personal_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique
);
alter table private.personal_codes enable row level security;
revoke all on private.personal_codes from public, anon, authenticated;

-- Makes the code the first time it's needed.
create function private.code_of(person uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare found text;
begin
  select p.code into found from private.personal_codes p where p.user_id = person;
  if found is null then
    insert into private.personal_codes (user_id, code) values (person, private.new_code(6)) on conflict (user_id) do nothing;
    select p.code into found from private.personal_codes p where p.user_id = person;
  end if;
  return found;
end $$;
create function private.person_with(typed text) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.user_id from private.personal_codes p where p.code = upper(regexp_replace(coalesce(typed, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

create function public.my_code() returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  return private.code_of(auth.uid());
end $$;
create function public.new_my_code() returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  delete from private.personal_codes p where p.user_id = auth.uid();
  return private.code_of(auth.uid());
end $$;

-- Links two students. Whoever already has a team brings the other person in.
-- Returns a result instead of raising, so a wrong guess still counts against the daily limit.
create function public.team_up(person_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them uuid; used int; event text := private.my_event(); mine uuid; theirs uuid; joining uuid; team uuid;
begin
  if me is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  if event is null then return jsonb_build_object('ok', false, 'reason', 'no_event'); end if;
  insert into private.code_tries as t (user_id, tries) values (me, 1)
    on conflict (user_id, day) do update set tries = t.tries + 1 returning t.tries into used;
  if used > 30 then return jsonb_build_object('ok', false, 'reason', 'too_many_tries'); end if;
  them := private.person_with(person_code);
  if them is null then return jsonb_build_object('ok', false, 'reason', 'wrong_code'); end if;
  if them = me then return jsonb_build_object('ok', false, 'reason', 'own_code'); end if;
  if (select e.event_id from public.student_events e where e.user_id = them) is distinct from event then return jsonb_build_object('ok', false, 'reason', 'different_event'); end if;
  -- One team-up at a time, so two people linking at once can't make two teams.
  perform pg_advisory_xact_lock(hashtext('hosa_team_up'));
  select m.team_id into mine from private.team_members m where m.user_id = me;
  select m.team_id into theirs from private.team_members m where m.user_id = them;
  if mine is not null and mine = theirs then return jsonb_build_object('ok', false, 'reason', 'already_together'); end if;
  if mine is not null and theirs is not null then return jsonb_build_object('ok', false, 'reason', 'other_team'); end if;
  team := coalesce(mine, theirs);
  if team is null then
    insert into private.teams (event_id, name, code, owner) values (event, left(split_part(private.short_name(me), ' ', 1) || ' & ' || split_part(private.short_name(them), ' ', 1), 60), private.new_code(8), me) returning id into team;
    insert into private.team_members (user_id, team_id) values (me, team), (them, team);
  else
    if (select count(*) from private.team_members m where m.team_id = team) >= 8 then return jsonb_build_object('ok', false, 'reason', 'team_full'); end if;
    joining := case when mine is null then me else them end;
    insert into private.team_members (user_id, team_id) values (joining, team);
  end if;
  return jsonb_build_object('ok', true, 'name', private.short_name(them));
end $$;

-- Teammates see each other's codes, so they can judge each other with one tap.
create or replace function public.my_team() returns jsonb
language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', t.id, 'name', t.name, 'event_id', t.event_id, 'is_owner', t.owner = auth.uid(),
    'members', (select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), 'Student'), 80), 'code', private.code_of(m.user_id)) order by m.joined_at)
                from private.team_members m join auth.users u on u.id = m.user_id where m.team_id = t.id),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'title', k.title, 'assignee', k.assignee, 'due', k.due, 'done', k.done) order by k.done, k.due nulls last, k.created_at)
                from private.team_tasks k where k.team_id = t.id), '[]'::jsonb))
  from private.teams t where t.id = private.my_team_id();
$$;

-- Judging uses the performer's personal code. They press "Get a judge" first, so no one is
-- ever scored without asking for it.
create or replace function public.start_judging(sheet text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); fresh uuid;
begin
  if private.my_event() is null then raise exception 'no_event'; end if;
  -- One open request at a time; unfinished ones are replaced.
  delete from private.judgings j where j.performer = me and j.done_at is null and j.slot_id is null;
  insert into private.judgings (performer, event_id, sheet_id) values (me, private.my_event(), sheet) returning id into fresh;
  return jsonb_build_object('id', fresh, 'code', private.code_of(me));
end $$;
create or replace function public.open_judging(judge_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); them uuid := private.person_with(judge_code); found private.judgings;
begin
  if them is null then raise exception 'wrong_code'; end if;
  if them = me then raise exception 'own_code'; end if;
  select * into found from private.judgings j where j.performer = them and j.slot_id is null
    and j.done_at is null and j.created_at > now() - interval '6 hours' order by j.created_at desc limit 1 for update;
  if found.id is null then raise exception 'not_waiting'; end if;
  if found.judge is not null and found.judge <> me then raise exception 'has_judge'; end if;
  update private.judgings set judge = me where id = found.id;
  return private.judging_ticket(found.id);
end $$;

-- The chapter code is gone: anyone with an account is in.
create or replace function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$ select auth.uid() is not null; $$;
drop function public.join_chapter(text);
drop function public.officer_new_chapter_code();
drop function public.my_membership();
drop function public.create_team(text);
drop function public.join_team(text);
drop table private.chapter_code;
drop table private.chapter_members;

revoke execute on function private.code_of(uuid), private.person_with(text) from public, anon, authenticated;
revoke execute on function public.my_code(), public.new_my_code(), public.team_up(text) from public, anon;
grant execute on function public.my_code(), public.new_my_code(), public.team_up(text) to authenticated;
