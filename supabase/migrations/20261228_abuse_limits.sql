-- Limits that stop one person from filling the database or flooding the app, and two tools for
-- the lead officer: closing sign-ups and removing an account.

-- 1. Sign-ups --------------------------------------------------------------------------------
create table private.signup_settings (
  only_row boolean primary key default true check (only_row),
  is_open boolean not null default true,
  per_hour int not null default 100, -- a whole meeting can still join at once
  most int not null default 400 -- accounts in total
);
alter table private.signup_settings enable row level security;
revoke all on private.signup_settings from public, anon, authenticated;
insert into private.signup_settings default values;

create function private.guard_account() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rules private.signup_settings;
begin
  -- An account only stores a name here.
  if octet_length(coalesce(new.raw_user_meta_data, '{}'::jsonb)::text) > 4000 then raise exception 'too_large'; end if;
  if tg_op = 'INSERT' then
    select * into rules from private.signup_settings;
    if not rules.is_open then raise exception 'signups_closed'; end if;
    if (select count(*) from auth.users u where u.created_at > now() - interval '1 hour') >= rules.per_hour
      or (select count(*) from auth.users) >= rules.most then raise exception 'signups_busy'; end if;
  end if;
  return new;
end $$;
create trigger guard_account before insert or update of raw_user_meta_data on auth.users for each row execute function private.guard_account();

create function public.signups_open() returns boolean
language sql stable security definer set search_path = '' as $$ select s.is_open from private.signup_settings s; $$;
create function public.officer_set_signups(allow boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer(lead_only => true);
  update private.signup_settings set is_open = allow where only_row;
end $$;

-- 2. Removing an account ----------------------------------------------------------------------
create function public.officer_remove_account(student uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_officer(lead_only => true);
  if student = auth.uid() then raise exception 'own_account'; end if;
  -- Officer access has to be taken away first, so this can't be done by a slip.
  if exists (select 1 from public.officers o where o.user_id = student) then raise exception 'is_officer'; end if;
  delete from public.card_progress where user_id = student;
  delete from public.profiles where id = student;
  delete from auth.users where id = student;
end $$;

-- 3. How much one account can save ------------------------------------------------------------
alter table public.profiles add constraint profile_size check (char_length(name) <= 400000), add constraint role_size check (char_length(role) <= 40);
alter table public.card_progress add constraint card_sizes check (char_length(card_id) <= 200 and char_length(event_id) <= 60 and char_length(rating) <= 20);

create function private.cap_cards() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from (select distinct n.user_id from fresh n) x where (select count(*) from public.card_progress c where c.user_id = x.user_id) > 8000) then raise exception 'too_many'; end if;
  return null;
end $$;
create trigger cap_cards after insert on public.card_progress referencing new table as fresh for each statement execute function private.cap_cards();

create function private.cap_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from (select distinct n.user_id from fresh n) x where (select count(*) from public.card_reports c where c.user_id = x.user_id) > 60) then raise exception 'too_many'; end if;
  return null;
end $$;
create trigger cap_reports after insert on public.card_reports referencing new table as fresh for each statement execute function private.cap_reports();

-- Empty tables from the first version. The app doesn't use them, so nobody needs to write there.
revoke all on public.quiz_attempts, public.flashcard_progress, public.user_events from anon, authenticated;

-- A project has about a dozen parts.
create or replace function public.project_open_section(section text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); team uuid := private.my_team_id(); s private.project_sections;
begin
  if not exists (select 1 from private.project_sections x where x.key = section and (x.team_id = team or (team is null and x.user_id = me)))
    and (select count(*) from private.project_sections x where x.team_id = team or (team is null and x.user_id = me)) >= 40 then raise exception 'too_many'; end if;
  insert into private.project_sections (team_id, user_id, key) values (team, case when team is null then me end, section) on conflict do nothing;
  select * into s from private.project_sections x where x.key = section and (x.team_id = team or (team is null and x.user_id = me)) for update;
  if s.editor <> me and s.locked_until > now() then raise exception 'busy'; end if;
  update private.project_sections x set editor = me, locked_until = now() + interval '3 minutes' where x.id = s.id;
  return s.body;
end $$;

create or replace function public.arena_create(game_rounds int, game_seconds int, game_teams int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_member(); fresh uuid;
begin
  delete from private.arena_games g where g.created_at < now() - interval '7 days' or (g.host = me and g.starts_at is null);
  if (select count(*) from private.arena_games g where g.host = me and g.created_at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
  insert into private.arena_games (code, host, rounds, seconds, teams) values (private.new_code(4), me, game_rounds, game_seconds, game_teams) returning id into fresh;
  return fresh;
end $$;

revoke execute on function private.guard_account(), private.cap_cards(), private.cap_reports() from public, anon, authenticated;
revoke execute on function public.signups_open(), public.officer_set_signups(boolean), public.officer_remove_account(uuid) from public, anon;
grant execute on function public.signups_open() to anon, authenticated;
grant execute on function public.officer_set_signups(boolean), public.officer_remove_account(uuid) to authenticated;
