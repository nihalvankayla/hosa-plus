-- Students flag study cards that look wrong; officers read and clear the list. New table only.
create table public.card_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event_id text not null check (event_id ~ '^[a-z0-9-]{3,60}$'),
  card_id text not null check (char_length(card_id) between 3 and 160),
  card_text text not null check (char_length(card_text) between 1 and 900),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (user_id, card_id) -- one report per student per card
);
alter table public.card_reports enable row level security;
revoke all on public.card_reports from anon, authenticated;
grant insert (event_id, card_id, card_text, note) on public.card_reports to authenticated;
-- user_id is left out, so officers see the problem and not who reported it.
grant select (id, event_id, card_id, card_text, note, created_at), delete on public.card_reports to authenticated;
create policy "Students report cards as themselves" on public.card_reports for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Officers read reports" on public.card_reports for select to authenticated
  using (exists (select 1 from public.officers o where o.user_id = (select auth.uid())));
create policy "Officers clear reports" on public.card_reports for delete to authenticated
  using (exists (select 1 from public.officers o where o.user_id = (select auth.uid())));
