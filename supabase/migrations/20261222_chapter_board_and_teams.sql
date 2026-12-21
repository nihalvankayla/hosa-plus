-- Shared officer board (notes and dates) and team workspaces. Adds new tables only.

-- 1. Chapter board ------------------------------------------------------------------------
-- Officers write. Students see only posts an officer chose to share with them.

create table public.chapter_posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('note', 'event')),
  title text not null default '' check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 3000),
  event_date date,
  event_type text check (event_type in ('meeting', 'competition', 'deadline', 'social', 'practice')),
  for_students boolean not null default false,
  pinned boolean not null default false,
  author_name text not null default 'Officer',
  created_at timestamptz not null default now(),
  check ((kind = 'event') = (event_date is not null)),
  check (title <> '' or body <> '')
);
alter table public.chapter_posts enable row level security;
revoke all on public.chapter_posts from anon, authenticated;
grant select, delete on public.chapter_posts to authenticated;
grant insert (kind, title, body, event_date, event_type, for_students) on public.chapter_posts to authenticated;
grant update (pinned, for_students) on public.chapter_posts to authenticated;

-- "officers" only ever shows people their own entry, so this asks "am I an officer?"
create policy "Read shared posts, or all as an officer" on public.chapter_posts for select to authenticated
  using (for_students or exists (select 1 from public.officers o where o.user_id = (select auth.uid())));
create policy "Officers add posts" on public.chapter_posts for insert to authenticated
  with check (exists (select 1 from public.officers o where o.user_id = (select auth.uid())));
create policy "Officers change posts" on public.chapter_posts for update to authenticated
  using (exists (select 1 from public.officers o where o.user_id = (select auth.uid())))
  with check (exists (select 1 from public.officers o where o.user_id = (select auth.uid())));
create policy "Officers delete posts" on public.chapter_posts for delete to authenticated
  using (exists (select 1 from public.officers o where o.user_id = (select auth.uid())));

-- The name comes from the account, so no one can post as someone else.
create function private.stamp_post() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.author_name := left(coalesce((select nullif(trim(u.raw_user_meta_data ->> 'full_name'), '') from auth.users u where u.id = auth.uid()), 'Officer'), 80);
  return new;
end $$;
create trigger stamp_post before insert on public.chapter_posts for each row execute function private.stamp_post();

-- 2. Teams --------------------------------------------------------------------------------
-- Only reachable through the functions below, which check that you are on the team.

create table private.teams (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,
  name text not null check (char_length(name) between 1 and 60),
  code text not null unique,
  owner uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create table private.team_members (
  user_id uuid primary key references auth.users (id) on delete cascade, -- one team each
  team_id uuid not null references private.teams (id) on delete cascade,
  joined_at timestamptz not null default now()
);
create index on private.team_members (team_id);
create index on private.teams (owner);
create table private.team_tasks (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references private.teams (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  assignee uuid references auth.users (id) on delete set null,
  due date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index on private.team_tasks (team_id);
create index on private.team_tasks (assignee);
alter table private.teams enable row level security;
alter table private.team_members enable row level security;
alter table private.team_tasks enable row level security;

-- Leaving: tasks go back to the group, and an empty team is removed.
create function private.after_leaving_team() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update private.team_tasks t set assignee = null where t.team_id = old.team_id and t.assignee = old.user_id;
  if not exists (select 1 from private.team_members m where m.team_id = old.team_id) then
    delete from private.teams t where t.id = old.team_id;
  else
    update private.teams t set owner = (select m.user_id from private.team_members m where m.team_id = t.id order by m.joined_at limit 1)
      where t.id = old.team_id and (t.owner = old.user_id or t.owner is null);
  end if;
  return null;
end $$;
create trigger after_leaving_team after delete on private.team_members for each row execute function private.after_leaving_team();

-- When an officer resets a student's event, they also leave that event's team.
create function private.leave_team_with_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.team_members m where m.user_id = old.user_id;
  return null;
end $$;
create trigger leave_team_with_event after delete on public.student_events for each row execute function private.leave_team_with_event();

create function private.my_team_id() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare found uuid;
begin
  if auth.uid() is null then raise exception 'Not logged in' using errcode = '42501'; end if;
  select m.team_id into found from private.team_members m where m.user_id = auth.uid();
  return found;
end $$;

create function public.my_team() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', t.id, 'name', t.name, 'code', t.code, 'event_id', t.event_id, 'is_owner', t.owner = auth.uid(),
    'members', (select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), 'Student'), 80)) order by m.joined_at)
                from private.team_members m join auth.users u on u.id = m.user_id where m.team_id = t.id),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'title', k.title, 'assignee', k.assignee, 'due', k.due, 'done', k.done) order by k.done, k.due nulls last, k.created_at)
                from private.team_tasks k where k.team_id = t.id), '[]'::jsonb))
  from private.teams t where t.id = private.my_team_id();
$$;

create function public.create_team(team_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  my_event text := (select e.event_id from public.student_events e where e.user_id = auth.uid());
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  new_code text;
  new_team uuid;
begin
  if private.my_team_id() is not null then raise exception 'already_on_team'; end if;
  if my_event is null then raise exception 'no_event'; end if;
  select string_agg(substr(letters, 1 + (get_byte(b.bytes, i) % 31), 1), '' order by i) into new_code
    from (select extensions.gen_random_bytes(8) as bytes) b, generate_series(0, 7) i;
  insert into private.teams (event_id, name, code, owner) values (my_event, trim(team_name), new_code, auth.uid()) returning id into new_team;
  insert into private.team_members (user_id, team_id) values (auth.uid(), new_team);
end $$;

create function public.join_team(team_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  my_event text := (select e.event_id from public.student_events e where e.user_id = auth.uid());
  team private.teams;
begin
  if private.my_team_id() is not null then raise exception 'already_on_team'; end if;
  select * into team from private.teams t where t.code = upper(regexp_replace(team_code, '[^A-Za-z0-9]', '', 'g')) for update;
  if team.id is null then raise exception 'wrong_code'; end if;
  if team.event_id is distinct from my_event then raise exception 'different_event'; end if;
  if (select count(*) from private.team_members m where m.team_id = team.id) >= 8 then raise exception 'team_full'; end if;
  insert into private.team_members (user_id, team_id) values (auth.uid(), team.id);
end $$;

create function public.leave_team() returns void
language sql security definer set search_path = '' as $$
  delete from private.team_members m where m.user_id = auth.uid();
$$;

create function public.remove_teammate(member uuid) returns void
language sql security definer set search_path = '' as $$
  delete from private.team_members m using private.teams t
  where m.user_id = member and m.team_id = t.id and t.owner = auth.uid();
$$;

create function public.add_team_task(task_title text, task_assignee uuid default null, task_due date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare team uuid := private.my_team_id();
begin
  if team is null then raise exception 'no_team'; end if;
  if task_assignee is not null and not exists (select 1 from private.team_members m where m.team_id = team and m.user_id = task_assignee) then raise exception 'not_teammate'; end if;
  if (select count(*) from private.team_tasks t where t.team_id = team) >= 100 then raise exception 'too_many_tasks'; end if;
  insert into private.team_tasks (team_id, title, assignee, due) values (team, trim(task_title), task_assignee, task_due);
end $$;

create function public.set_team_task_done(task uuid, is_done boolean) returns void
language sql security definer set search_path = '' as $$
  update private.team_tasks t set done = is_done where t.id = task and t.team_id = private.my_team_id();
$$;

create function public.delete_team_task(task uuid) returns void
language sql security definer set search_path = '' as $$
  delete from private.team_tasks t where t.id = task and t.team_id = private.my_team_id();
$$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.my_team(), public.create_team(text), public.join_team(text), public.leave_team(), public.remove_teammate(uuid),
  public.add_team_task(text, uuid, date), public.set_team_task_done(uuid, boolean), public.delete_team_task(uuid) from public, anon;
grant execute on function public.my_team(), public.create_team(text), public.join_team(text), public.leave_team(), public.remove_teammate(uuid),
  public.add_team_task(text, uuid, date), public.set_team_task_done(uuid, boolean), public.delete_team_task(uuid) to authenticated;
