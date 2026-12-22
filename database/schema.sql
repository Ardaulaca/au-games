-- AU Games: playtest applications (PostgreSQL / Supabase)
-- Run once in the Supabase SQL editor. Visitors never touch the table directly:
-- they can only call the three functions below.

create table public.playtest_applications (
  id          uuid primary key default gen_random_uuid(),
  first_name  text not null check (char_length(first_name) between 1 and 60),
  last_name   text not null check (char_length(last_name) between 1 and 60),
  email       text not null check (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  reason      text not null default '' check (char_length(reason) <= 500),      -- why they want to test
  experience  text not null default '' check (char_length(experience) <= 500),  -- what they tested before
  status      text not null default 'received' check (status in ('received','accepted','declined')),
  created_at  timestamptz not null default now()
);
create unique index playtest_email_once on public.playtest_applications (lower(email));

alter table public.playtest_applications enable row level security;
revoke all on public.playtest_applications from anon, authenticated;

-- 1. Apply. Returns the application id, which acts as the visitor's private key.
create function public.apply_playtest(p_first text, p_last text, p_email text, p_reason text default '', p_experience text default '')
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  insert into public.playtest_applications (first_name, last_name, email, reason, experience)
  values (btrim(p_first), btrim(p_last), lower(btrim(p_email)), btrim(coalesce(p_reason, '')), btrim(coalesce(p_experience, '')))
  returning id into new_id;
  return new_id;
exception when unique_violation then
  raise exception 'already_applied';
end $$;

-- 2. Read the status of one application. Only someone who holds the id can ask.
create function public.playtest_status(p_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select status from public.playtest_applications where id = p_id
$$;

-- 3. Withdraw: deletes the applicant's data.
create function public.withdraw_playtest(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.playtest_applications where id = p_id
$$;

revoke all on function public.apply_playtest(text,text,text,text,text), public.playtest_status(uuid), public.withdraw_playtest(uuid) from public;
grant execute on function public.apply_playtest(text,text,text,text,text), public.playtest_status(uuid), public.withdraw_playtest(uuid) to anon, authenticated;
