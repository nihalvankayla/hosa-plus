-- Chapter code, Judge Mode, mock competitions, Live Arena, project workspace, meetings,
-- missions, and readiness. New tables live in "private" and are only reachable through the
-- functions below, which check who is asking.

-- 1. Chapter membership -------------------------------------------------------------------
-- Anyone can make an account, so shared features need the chapter code first.

create function private.new_code(size int) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b.bytes, i) % 31), 1), '' order by i)
  from (select extensions.gen_random_bytes(size) as bytes) b, generate_series(0, size - 1) i;
$$;

create table private.chapter_code (
  only_row boolean primary key default true check (only_row),
  code text not null
);
insert into private.chapter_code (code) values (private.new_code(8));

create table private.chapter_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now()
);
-- Students who already picked an event were here before the code existed.
insert into private.chapter_members (user_id) select e.user_id from public.student_events e on conflict do nothing;

create table private.code_tries (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  tries int not null default 0,
  primary key (user_id, day)
);

create function private.is_officer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.officers o where o.user_id = auth.uid());
$$;
create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_officer() or exists (select 1 from private.chapter_members m where m.user_id = auth.uid());
$$;
create function private.require_member() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  if not private.is_member() then raise exception 'not_member'; end if;
  return auth.uid();
end $$;
create function private.my_event() returns text
language sql stable security definer set search_path = '' as $$
  select e.event_id from public.student_events e where e.user_id = auth.uid();
$$;

-- "Maya Lopez" is shown to other members as "Maya L."
create function private.short_name(person uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select left(w[1], 20) || case when array_length(w, 1) > 1 then ' ' || upper(left(w[array_length(w, 1)], 1)) || '.' else '' end
    from (select regexp_split_to_array(trim(u.raw_user_meta_data ->> 'full_name'), '\s+') as w from auth.users u where u.id = person) n
    where w[1] <> ''), 'Member');
$$;
create function private.full_name(person uuid) returns text
language sql stable security definer set search_path = '' as $$
  select left(coalesce((select nullif(trim(u.raw_user_meta_data ->> 'full_name'), '') from auth.users u where u.id = person), 'Student'), 80);
$$;

create function public.my_membership() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('member', private.is_member(), 'code', case when private.is_officer() then (select c.code from private.chapter_code c) end);
$$;

-- Returns a result instead of raising, so a wrong guess still counts against the daily limit.
create function public.join_chapter(chapter_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); used int;
begin
  if me is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  if private.is_member() then return jsonb_build_object('ok', true); end if;
  insert into private.code_tries as t (user_id, tries) values (me, 1)
    on conflict (user_id, day) do update set tries = t.tries + 1 returning t.tries into used;
  if used > 15 then return jsonb_build_object('ok', false, 'reason', 'too_many_tries'); end if;
  if upper(regexp_replace(coalesce(chapter_code, ''), '[^A-Za-z0-9]', '', 'g')) <> (select c.code from private.chapter_code c) then
    return jsonb_build_object('ok', false, 'reason', 'wrong_code');
  end if;
  insert into private.chapter_members (user_id) values (me) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create function public.officer_new_chapter_code() returns text
language plpgsql security definer set search_path = '' as $$
declare fresh text;
begin
  perform private.require_officer();
  update private.chapter_code set code = private.new_code(8) where only_row returning code into fresh;
  return fresh;
end $$;

-- 2. Judge Mode ---------------------------------------------------------------------------

create table private.mocks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  day date not null,
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);
create table private.mock_slots (
  id uuid primary key default gen_random_uuid(),
  mock_id uuid not null references private.mocks (id) on delete cascade,
  starts time not null,
  room int not null,
  performer uuid references auth.users (id) on delete set null,
  event_id text,
  sheet_id text,
  judge uuid references auth.users (id) on delete set null
);
create index on private.mock_slots (mock_id);
create index on private.mock_slots (performer);
create index on private.mock_slots (judge);

create table private.judgings (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  performer uuid not null references auth.users (id) on delete cascade,
  event_id text not null,
  sheet_id text not null check (char_length(sheet_id) between 1 and 60),
  judge uuid references auth.users (id) on delete set null,
  slot_id uuid references private.mock_slots (id) on delete set null,
  items jsonb, -- [[text, possible, given], ...]
  comments text not null default '' check (char_length(comments) <= 2000),
  seconds int not null default 0,
  total int,
  possible int,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index on private.judgings (performer, created_at desc);
create index on private.judgings (judge);
create unique index on private.judgings (slot_id) where slot_id is not null;

create function private.judging_ticket(which uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', j.id, 'event_id', j.event_id, 'sheet_id', j.sheet_id, 'performer', private.short_name(j.performer))
  from private.judgings j where j.id = which;
$$;

create function private.save_scores(which uuid, scores jsonb, note text, took int) returns void
language plpgsql security definer set search_path = '' as $$
declare earned int; most int; n int;
begin
  if jsonb_typeof(scores) <> 'array' or pg_column_size(scores) > 40000 then raise exception 'bad_scores'; end if;
  select count(*), sum((s ->> 2)::int), sum((s ->> 1)::int) into n, earned, most from jsonb_array_elements(scores) s;
  if n not between 1 and 80 or exists (select 1 from jsonb_array_elements(scores) s
    where (s ->> 1)::int not between 1 and 50 or (s ->> 2)::int not between 0 and (s ->> 1)::int or char_length(s ->> 0) > 300) then raise exception 'bad_scores'; end if;
  update private.judgings set items = scores, comments = left(coalesce(note, ''), 2000), seconds = least(greatest(coalesce(took, 0), 0), 36000),
    total = earned, possible = most, done_at = now(), code = null where id = which and done_at is null;
  if not found then raise exception 'already_scored'; end if;
end $$;

create function public.start_judging(sheet text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); fresh private.judgings;
begin
  if private.my_event() is null then raise exception 'no_event'; end if;
  -- One open request at a time; unfinished ones are replaced.
  delete from private.judgings j where j.performer = me and j.done_at is null and j.slot_id is null;
  insert into private.judgings (code, performer, event_id, sheet_id) values (private.new_code(6), me, private.my_event(), sheet) returning * into fresh;
  return jsonb_build_object('id', fresh.id, 'code', fresh.code);
end $$;

create function public.open_judging(judge_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); found private.judgings;
begin
  select * into found from private.judgings j where j.code = upper(regexp_replace(judge_code, '[^A-Za-z0-9]', '', 'g'))
    and j.done_at is null and j.created_at > now() - interval '6 hours' for update;
  if found.id is null then raise exception 'wrong_code'; end if;
  if found.performer = me then raise exception 'own_code'; end if;
  if found.judge is not null and found.judge <> me then raise exception 'has_judge'; end if;
  update private.judgings set judge = me where id = found.id;
  return private.judging_ticket(found.id);
end $$;

create function public.submit_judging(judging uuid, scores jsonb, note text, took int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_member();
  if not exists (select 1 from private.judgings j where j.id = judging and j.judge = auth.uid()) then raise exception 'not_judge'; end if;
  perform private.save_scores(judging, scores, note, took);
end $$;

-- Judging your own recording. Works before joining a chapter.
create function public.judge_myself(sheet text, scores jsonb, note text, took int) returns void
language plpgsql security definer set search_path = '' as $$
declare fresh uuid;
begin
  if auth.uid() is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  if private.my_event() is null then raise exception 'no_event'; end if;
  if (select count(*) from private.judgings j where j.performer = auth.uid() and j.created_at > now() - interval '1 day') > 60 then raise exception 'too_many'; end if;
  insert into private.judgings (performer, event_id, sheet_id, judge) values (auth.uid(), private.my_event(), sheet, auth.uid()) returning id into fresh;
  perform private.save_scores(fresh, scores, note, took);
end $$;

create function public.my_judgings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.row order by x.at desc), '[]'::jsonb) from (
    select j.created_at as at, jsonb_build_object('id', j.id, 'sheet_id', j.sheet_id, 'event_id', j.event_id, 'code', j.code, 'at', coalesce(j.done_at, j.created_at), 'done', j.done_at is not null,
      'judge', case when j.judge = j.performer then 'You' when j.judge is not null then private.short_name(j.judge) end,
      'mock', j.slot_id is not null, 'items', j.items, 'comments', j.comments, 'seconds', j.seconds, 'total', j.total, 'possible', j.possible) as row
    from private.judgings j where j.performer = auth.uid() order by j.created_at desc limit 60) x;
$$;

-- 3. Mock competitions ----------------------------------------------------------------------

create function public.officer_add_mock(mock_title text, mock_day date, mock_notes text, first_start time, slot_minutes int, slots int, rooms int) returns void
language plpgsql security definer set search_path = '' as $$
declare fresh uuid;
begin
  perform private.require_officer();
  if slot_minutes not between 5 and 90 or slots not between 1 and 40 or rooms not between 1 and 12 then raise exception 'bad_schedule'; end if;
  if extract(epoch from first_start) / 60 + slot_minutes * slots > 1440 then raise exception 'past_midnight'; end if;
  insert into private.mocks (title, day, notes) values (trim(mock_title), mock_day, trim(coalesce(mock_notes, ''))) returning id into fresh;
  insert into private.mock_slots (mock_id, starts, room)
    select fresh, first_start + make_interval(mins => slot_minutes * s), r from generate_series(0, slots - 1) s, generate_series(1, rooms) r;
end $$;

create function public.officer_delete_mock(mock uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer();
  delete from private.mocks m where m.id = mock;
end $$;

-- Members see who has a slot only as "taken". Officers and that slot's judge see the name.
create function public.list_mocks() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := private.require_member(); boss boolean := private.is_officer();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'day', m.day, 'notes', m.notes, 'slots', (
      select jsonb_agg(jsonb_build_object('id', s.id, 'at', to_char(s.starts, 'HH24:MI'), 'room', s.room, 'taken', s.performer is not null, 'mine', s.performer = me, 'judging', s.judge = me,
        'judge', case when s.judge is not null then private.short_name(s.judge) end, 'done', j.done_at is not null)
        || case when s.performer is not null and (boss or s.performer = me or s.judge = me) then jsonb_build_object('performer', case when boss then private.full_name(s.performer) else private.short_name(s.performer) end, 'event_id', s.event_id, 'sheet_id', s.sheet_id) else '{}'::jsonb end
        || case when boss or s.performer = me then jsonb_build_object('total', j.total, 'possible', j.possible) else '{}'::jsonb end
        order by s.starts, s.room)
      from private.mock_slots s left join private.judgings j on j.slot_id = s.id where s.mock_id = m.id)) order by m.day desc)
    from private.mocks m where m.day > current_date - 90), '[]'::jsonb);
end $$;

create function public.take_mock_slot(slot uuid, sheet text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); chosen private.mock_slots;
begin
  select * into chosen from private.mock_slots s where s.id = slot for update;
  if chosen.id is null or chosen.performer is not null then raise exception 'slot_taken'; end if;
  if chosen.judge = me then raise exception 'judging_this'; end if;
  if (select m.day from private.mocks m where m.id = chosen.mock_id) < current_date - 1 then raise exception 'mock_over'; end if;
  if exists (select 1 from private.mock_slots s where s.mock_id = chosen.mock_id and s.performer = me) then raise exception 'one_slot'; end if;
  if private.my_event() is null then raise exception 'no_event'; end if;
  update private.mock_slots set performer = me, event_id = private.my_event(), sheet_id = left(sheet, 60) where id = slot;
end $$;

create function public.leave_mock_slot(slot uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.judgings j where j.slot_id = slot and j.done_at is not null) then raise exception 'already_scored'; end if;
  delete from private.judgings j where j.slot_id = slot and j.performer = auth.uid();
  update private.mock_slots s set performer = null, event_id = null, sheet_id = null where s.id = slot and s.performer = auth.uid();
end $$;

create function public.judge_mock_slot(slot uuid, volunteer boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member();
begin
  if volunteer then
    update private.mock_slots s set judge = me where s.id = slot and s.judge is null and s.performer is distinct from me;
    if not found then raise exception 'slot_taken'; end if;
  else
    update private.mock_slots s set judge = null where s.id = slot and (s.judge = me or private.is_officer());
  end if;
end $$;

create function public.open_mock_slot(slot uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); s private.mock_slots; existing uuid;
begin
  select * into s from private.mock_slots x where x.id = slot for update;
  if s.performer is null then raise exception 'slot_empty'; end if;
  if s.performer = me or not (s.judge = me or private.is_officer()) then raise exception 'not_judge'; end if;
  if exists (select 1 from private.judgings j where j.slot_id = slot and j.done_at is not null) then raise exception 'already_scored'; end if;
  insert into private.judgings (performer, event_id, sheet_id, judge, slot_id) values (s.performer, s.event_id, s.sheet_id, me, slot)
    on conflict (slot_id) where slot_id is not null do update set judge = me returning id into existing;
  update private.mock_slots x set judge = me where x.id = slot;
  return private.judging_ticket(existing);
end $$;

-- 4. Live Arena -----------------------------------------------------------------------------
-- Every phone runs the same schedule from a shared start time and reports one score per
-- round, so a full meeting stays inside the free plan's limits.

create table private.arena_games (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host uuid not null references auth.users (id) on delete cascade,
  rounds int not null check (rounds between 5 and 20),
  seconds int not null check (seconds between 10 and 40),
  teams int not null check (teams in (0, 2, 3, 4)),
  starts_at timestamptz,
  ended boolean not null default false,
  created_at timestamptz not null default now()
);
create index on private.arena_games (host);
create table private.arena_players (
  game_id uuid not null references private.arena_games (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  team int not null default 0,
  score int not null default 0,
  correct int not null default 0,
  last_round int not null default 0,
  joined_at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create index on private.arena_players (user_id);

create function public.arena_create(game_rounds int, game_seconds int, game_teams int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); fresh uuid;
begin
  delete from private.arena_games g where g.created_at < now() - interval '7 days' or (g.host = me and g.starts_at is null);
  insert into private.arena_games (code, host, rounds, seconds, teams) values (private.new_code(4), me, game_rounds, game_seconds, game_teams) returning id into fresh;
  return fresh;
end $$;

create function public.arena_join(game_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); g private.arena_games; side int := 0;
begin
  select * into g from private.arena_games x where x.code = upper(regexp_replace(game_code, '[^A-Za-z0-9]', '', 'g')) and not x.ended for update;
  if g.id is null then raise exception 'wrong_code'; end if;
  if private.my_event() is null then raise exception 'no_event'; end if;
  if g.teams > 0 then
    select t into side from generate_series(1, g.teams) t order by (select count(*) from private.arena_players p where p.game_id = g.id and p.team = t), random() limit 1;
  end if;
  insert into private.arena_players (game_id, user_id, team) values (g.id, me, side) on conflict do nothing;
  return g.id;
end $$;

create function public.arena_state(game uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := private.require_member(); g private.arena_games;
begin
  select * into g from private.arena_games x where x.id = game;
  if g.id is null or not (g.host = me or exists (select 1 from private.arena_players p where p.game_id = game and p.user_id = me)) then raise exception 'wrong_code'; end if;
  return jsonb_build_object('id', g.id, 'code', g.code, 'rounds', g.rounds, 'seconds', g.seconds, 'teams', g.teams, 'starts_at', g.starts_at, 'ended', g.ended, 'now', now(), 'is_host', g.host = me,
    'me', (select jsonb_build_object('team', p.team, 'score', p.score, 'correct', p.correct, 'round', p.last_round) from private.arena_players p where p.game_id = game and p.user_id = me),
    'players', coalesce((select jsonb_agg(jsonb_build_array(private.short_name(p.user_id), p.team, p.score, p.correct, p.user_id = me) order by p.score desc, p.joined_at)
      from private.arena_players p where p.game_id = game), '[]'::jsonb));
end $$;

create function public.arena_start(game uuid) returns void
language sql security definer set search_path = '' as $$
  update private.arena_games g set starts_at = now() + interval '8 seconds' where g.id = game and g.host = auth.uid() and g.starts_at is null;
$$;

create function public.arena_answer(game uuid, round_number int, points int, is_right boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare g private.arena_games; since numeric;
begin
  select * into g from private.arena_games x where x.id = game;
  if g.starts_at is null or g.ended or round_number not between 1 and g.rounds or points not between 0 and 1500 then raise exception 'bad_answer'; end if;
  since := extract(epoch from now() - g.starts_at);
  -- Rounds last "seconds" plus 5 to see the answer. Allow slow connections a little extra.
  if since < (round_number - 1) * (g.seconds + 5) - 2 or since > round_number * (g.seconds + 5) + 15 then raise exception 'bad_answer'; end if;
  update private.arena_players p set score = p.score + case when is_right then points else 0 end, correct = p.correct + case when is_right then 1 else 0 end, last_round = round_number
    where p.game_id = game and p.user_id = auth.uid() and p.last_round < round_number;
end $$;

create function public.arena_end(game uuid) returns void
language sql security definer set search_path = '' as $$
  update private.arena_games g set ended = true where g.id = game and g.host = auth.uid();
$$;

-- 5. Project workspace ----------------------------------------------------------------------
-- Work belongs to a team, or to one student in a solo event.

create table private.project_log (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references private.teams (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  happened date not null,
  title text not null check (char_length(title) between 1 and 120),
  category text not null default '' check (char_length(category) <= 60),
  hours numeric(6, 1) not null default 0 check (hours between 0 and 2000),
  people int not null default 0 check (people between 0 and 1000000),
  note text not null default '' check (char_length(note) <= 1000),
  added_by text not null default '',
  created_at timestamptz not null default now(),
  check (num_nonnulls(team_id, user_id) = 1)
);
create index on private.project_log (team_id);
create index on private.project_log (user_id);
create table private.project_sections (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references private.teams (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9-]{1,40}$'),
  body text not null default '' check (char_length(body) <= 40000),
  editor uuid references auth.users (id) on delete set null,
  locked_until timestamptz,
  updated_at timestamptz not null default now(),
  updated_by text not null default '',
  check (num_nonnulls(team_id, user_id) = 1)
);
create unique index on private.project_sections (team_id, key) where team_id is not null;
create unique index on private.project_sections (user_id, key) where user_id is not null;
create index on private.project_sections (editor);

-- Starting or joining a team brings your solo work along, unless the team already has that section.
create function private.bring_solo_work() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update private.project_log l set team_id = new.team_id, user_id = null where l.user_id = new.user_id;
  update private.project_sections s set team_id = new.team_id, user_id = null where s.user_id = new.user_id
    and not exists (select 1 from private.project_sections t where t.team_id = new.team_id and t.key = s.key);
  return null;
end $$;
create trigger bring_solo_work after insert on private.team_members for each row execute function private.bring_solo_work();

create function public.project_space() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); team uuid := private.my_team_id();
begin
  return jsonb_build_object('team', (select t.name from private.teams t where t.id = team),
    'log', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'happened', l.happened, 'title', l.title, 'category', l.category, 'hours', l.hours, 'people', l.people, 'note', l.note, 'by', l.added_by) order by l.happened desc, l.created_at desc)
      from private.project_log l where l.team_id = team or (team is null and l.user_id = me)), '[]'::jsonb),
    'sections', coalesce((select jsonb_object_agg(s.key, jsonb_build_object('body', s.body, 'at', s.updated_at, 'by', s.updated_by,
        'busy', case when s.editor <> me and s.locked_until > now() then private.short_name(s.editor) end))
      from private.project_sections s where s.team_id = team or (team is null and s.user_id = me)), '{}'::jsonb));
end $$;

create function public.project_add_log(log_date date, log_title text, log_category text, log_hours numeric, log_people int, log_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); team uuid := private.my_team_id();
begin
  if (select count(*) from private.project_log l where l.team_id = team or (team is null and l.user_id = me)) >= 200 then raise exception 'too_many'; end if;
  insert into private.project_log (team_id, user_id, happened, title, category, hours, people, note, added_by)
    values (team, case when team is null then me end, log_date, trim(log_title), trim(coalesce(log_category, '')), coalesce(log_hours, 0), coalesce(log_people, 0), trim(coalesce(log_note, '')), private.short_name(me));
end $$;

create function public.project_delete_log(entry uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare team uuid := private.my_team_id();
begin
  delete from private.project_log l where l.id = entry and (l.team_id = team or (team is null and l.user_id = auth.uid()));
end $$;

-- One person edits a section at a time. The lock lasts 3 minutes and renews with each save.
-- Only the last person to open a section can save it, so nobody overwrites newer work.
create function public.project_open_section(section text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); team uuid := private.my_team_id(); s private.project_sections;
begin
  insert into private.project_sections (team_id, user_id, key) values (team, case when team is null then me end, section) on conflict do nothing;
  select * into s from private.project_sections x where x.key = section and (x.team_id = team or (team is null and x.user_id = me)) for update;
  if s.editor <> me and s.locked_until > now() then raise exception 'busy'; end if;
  update private.project_sections x set editor = me, locked_until = now() + interval '3 minutes' where x.id = s.id;
  return s.body;
end $$;

create function public.project_save_section(section text, content text, finished boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); team uuid := private.my_team_id();
begin
  update private.project_sections x set body = content, updated_at = now(), updated_by = private.short_name(me), editor = me,
      locked_until = case when finished then null else now() + interval '3 minutes' end
    where x.key = section and (x.team_id = team or (team is null and x.user_id = me)) and x.editor = me;
  if not found then raise exception 'busy'; end if;
end $$;

-- 6. Meetings, missions, readiness ------------------------------------------------------------

create table private.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  code text not null unique,
  opened_at timestamptz not null default now(),
  closes_at timestamptz not null
);
create table private.checkins (
  meeting_id uuid not null references private.meetings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (meeting_id, user_id)
);
create index on private.checkins (user_id);

create function public.officer_open_meeting(meeting_title text, minutes int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer();
  insert into private.meetings (title, code, closes_at) values (trim(meeting_title), private.new_code(5), now() + make_interval(mins => least(greatest(minutes, 5), 240)));
end $$;
create function public.officer_close_meeting(meeting uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer();
  update private.meetings m set closes_at = now() where m.id = meeting and m.closes_at > now();
end $$;
create function public.officer_meetings() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_officer();
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'at', m.opened_at, 'open', m.closes_at > now(), 'code', case when m.closes_at > now() then m.code end,
      'names', coalesce((select jsonb_agg(private.full_name(c.user_id) order by private.full_name(c.user_id)) from private.checkins c where c.meeting_id = m.id), '[]'::jsonb)) order by m.opened_at desc)
    from private.meetings m where m.opened_at > now() - interval '300 days'), '[]'::jsonb);
end $$;
create function public.check_in(meeting_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); m private.meetings;
begin
  select * into m from private.meetings x where x.code = upper(regexp_replace(meeting_code, '[^A-Za-z0-9]', '', 'g')) and x.closes_at > now();
  if m.id is null then raise exception 'wrong_code'; end if;
  insert into private.checkins (meeting_id, user_id) values (m.id, me) on conflict do nothing;
  return m.title;
end $$;

create table private.missions (
  id uuid primary key default gen_random_uuid(),
  event_id text check (event_id ~ '^[a-z0-9-]{3,60}$'), -- null means everyone
  title text not null check (char_length(title) between 1 and 120),
  link text not null check (char_length(link) between 1 and 160),
  due date not null,
  created_at timestamptz not null default now()
);
create table private.mission_done (
  mission_id uuid not null references private.missions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (mission_id, user_id)
);
create index on private.mission_done (user_id);

create function public.officer_add_mission(for_event text, mission_title text, mission_link text, mission_due date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer();
  insert into private.missions (event_id, title, link, due) values (nullif(for_event, ''), trim(mission_title), mission_link, mission_due);
end $$;
create function public.officer_delete_mission(mission uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer();
  delete from private.missions m where m.id = mission;
end $$;
create function public.officer_missions() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_officer();
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'event_id', m.event_id, 'title', m.title, 'link', m.link, 'due', m.due,
      'done', (select count(*) from private.mission_done d where d.mission_id = m.id),
      'assigned', (select count(*) from public.student_events e where m.event_id is null or e.event_id = m.event_id)) order by m.due desc)
    from private.missions m), '[]'::jsonb);
end $$;
create function public.my_missions() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'link', m.link, 'due', m.due, 'created_at', m.created_at,
      'done', exists (select 1 from private.mission_done d where d.mission_id = m.id and d.user_id = auth.uid())) order by m.due), '[]'::jsonb)
  from private.missions m where private.is_member() and (m.event_id is null or m.event_id = private.my_event()) and m.due > current_date - 14;
$$;
create function public.finish_mission(mission uuid) returns void
language sql security definer set search_path = '' as $$
  insert into private.mission_done (mission_id, user_id) select m.id, auth.uid() from private.missions m
    where m.id = mission and private.is_member() and (m.event_id is null or m.event_id = private.my_event()) on conflict do nothing;
$$;

-- What the app works out on the student's device, so officers can see who needs help.
create table private.readiness (
  user_id uuid primary key references auth.users (id) on delete cascade,
  estimate int check (estimate between 0 and 100),
  forecast int check (forecast between 0 and 100),
  project int check (project between 0 and 100),
  updated_at timestamptz not null default now()
);
create function public.save_readiness(score_now int, score_later int, project_done int) returns void
language sql security definer set search_path = '' as $$
  insert into private.readiness (user_id, estimate, forecast, project) select auth.uid(), score_now, score_later, project_done where auth.uid() is not null
  on conflict (user_id) do update set estimate = excluded.estimate, forecast = excluded.forecast, project = excluded.project, updated_at = now();
$$;
create function public.officer_readiness() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_officer();
  return coalesce((select jsonb_agg(jsonb_build_object('id', e.user_id, 'name', private.full_name(e.user_id), 'event_id', e.event_id, 'estimate', r.estimate, 'forecast', r.forecast, 'project', r.project, 'updated_at', r.updated_at,
      'mock', (select round(100.0 * j.total / j.possible) from private.judgings j where j.performer = e.user_id and j.slot_id is not null and j.done_at is not null order by j.done_at desc limit 1),
      'meetings', (select count(*) from private.checkins c where c.user_id = e.user_id)))
    from public.student_events e left join private.readiness r on r.user_id = e.user_id), '[]'::jsonb);
end $$;

-- 7. Access -------------------------------------------------------------------------------------

do $$
declare item record;
begin
  for item in select c.oid::regclass as name from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'private' and c.relkind = 'r' loop
    execute format('alter table %s enable row level security', item.name);
  end loop;
  revoke all on all tables in schema private from public, anon, authenticated;
  revoke execute on all functions in schema private from public, anon, authenticated;
  for item in select p.oid::regprocedure as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = any (array[
    'my_membership', 'join_chapter', 'officer_new_chapter_code', 'start_judging', 'open_judging', 'submit_judging', 'judge_myself', 'my_judgings',
    'officer_add_mock', 'officer_delete_mock', 'list_mocks', 'take_mock_slot', 'leave_mock_slot', 'judge_mock_slot', 'open_mock_slot',
    'arena_create', 'arena_join', 'arena_state', 'arena_start', 'arena_answer', 'arena_end',
    'project_space', 'project_add_log', 'project_delete_log', 'project_open_section', 'project_save_section',
    'officer_open_meeting', 'officer_close_meeting', 'officer_meetings', 'check_in', 'officer_add_mission', 'officer_delete_mission', 'officer_missions', 'my_missions', 'finish_mission',
    'save_readiness', 'officer_readiness']) loop
    execute format('revoke execute on function %s from public, anon', item.name);
    execute format('grant execute on function %s to authenticated', item.name);
  end loop;
end $$;
-- Table rules run as the student, so these two checks must be callable from a rule. They only
-- answer yes or no about the person asking.
grant execute on function private.is_member(), private.is_officer() to authenticated;
