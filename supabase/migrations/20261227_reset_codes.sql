-- Password resets without email. The lead officer makes a one-time code and reads it to the
-- student, who types it on the login page and picks a new password. Nobody else sees the password.

create table private.reset_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code_hash text not null, -- the code itself is never stored
  tries int not null default 0,
  expires_at timestamptz not null
);
alter table private.reset_codes enable row level security;
revoke all on private.reset_codes from public, anon, authenticated;

-- Lead officer only, because a code can open someone's account.
create function public.officer_reset_code(student uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare fresh text := private.new_code(8);
begin
  perform private.require_officer(lead_only => true);
  if student = auth.uid() then raise exception 'own_account'; end if;
  insert into private.reset_codes as r (user_id, code_hash, expires_at)
    values (student, extensions.crypt(fresh, extensions.gen_salt('bf', 8)), now() + interval '1 hour')
    on conflict (user_id) do update set code_hash = excluded.code_hash, tries = 0, expires_at = excluded.expires_at;
  return fresh;
end $$;

-- Used while logged out. Every failure gets the same answer, so it can't reveal who has an account.
-- Returns a result instead of raising, so a wrong guess still counts.
create function public.use_reset_code(account_email text, reset_code text, new_password text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare found private.reset_codes;
begin
  if coalesce(char_length(new_password), 0) < 6 or octet_length(new_password) > 72 then return jsonb_build_object('ok', false, 'reason', 'password'); end if;
  select r.* into found from private.reset_codes r join auth.users u on u.id = r.user_id
    where lower(u.email) = lower(trim(account_email)) for update of r;
  if found.user_id is null or found.expires_at < now() or found.tries >= 5 then return jsonb_build_object('ok', false, 'reason', 'code'); end if;
  if found.code_hash <> extensions.crypt(upper(regexp_replace(coalesce(reset_code, ''), '[^A-Za-z0-9]', '', 'g')), found.code_hash) then
    update private.reset_codes set tries = tries + 1 where user_id = found.user_id;
    return jsonb_build_object('ok', false, 'reason', 'code');
  end if;
  -- An officer handed over this code in person, so an account stuck on "email not confirmed" opens too.
  update auth.users set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf', 10)),
    email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = found.user_id;
  delete from auth.sessions where user_id = found.user_id; -- logs out every other device
  delete from private.reset_codes where user_id = found.user_id;
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.officer_reset_code(uuid) from public, anon;
grant execute on function public.officer_reset_code(uuid) to authenticated;
revoke execute on function public.use_reset_code(text, text, text) from public;
grant execute on function public.use_reset_code(text, text, text) to anon, authenticated;
