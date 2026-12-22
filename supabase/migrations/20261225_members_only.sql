-- Existing features now need the chapter code too, and a team's project work is never lost
-- when its last member leaves. Replaces functions from earlier migrations.

-- Existing shared features now need membership too. This rule is added on top of the old one,
-- and a student must pass both.
create policy "Only chapter members read the board" on public.chapter_posts as restrictive for select to authenticated
  using ((select private.is_member()));

-- AI questions.
create or replace function public.use_ai_question() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
  allowed private.ai_limits;
  mine int;
  everyone int;
begin
  if me is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  -- The chapter shares a small daily pool, so visitors without the code can't use it up.
  if not private.is_member() then return jsonb_build_object('allowed', false, 'reason', 'member'); end if;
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

-- The last person out keeps the team's work instead of losing it.
create or replace function private.after_leaving_team() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update private.team_tasks t set assignee = null where t.team_id = old.team_id and t.assignee = old.user_id;
  update private.project_sections s set editor = null, locked_until = null where s.team_id = old.team_id and s.editor = old.user_id;
  if not exists (select 1 from private.team_members m where m.team_id = old.team_id) then
    if exists (select 1 from auth.users u where u.id = old.user_id) then
      update private.project_log l set team_id = null, user_id = old.user_id where l.team_id = old.team_id;
      update private.project_sections s set team_id = null, user_id = old.user_id where s.team_id = old.team_id
        and not exists (select 1 from private.project_sections mine where mine.user_id = old.user_id and mine.key = s.key);
    end if;
    delete from private.teams t where t.id = old.team_id;
  else
    update private.teams t set owner = (select m.user_id from private.team_members m where m.team_id = t.id order by m.joined_at limit 1)
      where t.id = old.team_id and (t.owner = old.user_id or t.owner is null);
  end if;
  return null;
end $$;

-- Teams.

create or replace function public.create_team(team_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare my_event text := private.my_event(); new_team uuid;
begin
  perform private.require_member();
  if private.my_team_id() is not null then raise exception 'already_on_team'; end if;
  if my_event is null then raise exception 'no_event'; end if;
  insert into private.teams (event_id, name, code, owner) values (my_event, trim(team_name), private.new_code(8), auth.uid()) returning id into new_team;
  insert into private.team_members (user_id, team_id) values (auth.uid(), new_team);
end $$;
create or replace function public.join_team(team_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare my_event text := private.my_event(); team private.teams;
begin
  perform private.require_member();
  if private.my_team_id() is not null then raise exception 'already_on_team'; end if;
  select * into team from private.teams t where t.code = upper(regexp_replace(team_code, '[^A-Za-z0-9]', '', 'g')) for update;
  if team.id is null then raise exception 'wrong_code'; end if;
  if team.event_id is distinct from my_event then raise exception 'different_event'; end if;
  if (select count(*) from private.team_members m where m.team_id = team.id) >= 8 then raise exception 'team_full'; end if;
  insert into private.team_members (user_id, team_id) values (auth.uid(), team.id);
end $$;
