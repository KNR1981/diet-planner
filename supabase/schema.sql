-- Diet Planner: accounts, synced data and the admin view.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste all → Run.
-- Safe to run again: it drops and recreates only its own functions, triggers and policies.

-- 1. Tables --------------------------------------------------------------

-- One row per person, made automatically when they sign up.
create table if not exists public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  member_code text not null unique,
  name        text,
  email       text,
  -- When they agreed to the privacy notice (null = not yet; the app asks first).
  consent_at  timestamptz,
  created_at  timestamptz not null default now()
);

-- The app's saved data (setup, daily plans, food and workouts), as one document per person.
create table if not exists public.user_data (
  user_id    uuid primary key references auth.users on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Every sign-in, from the web or the phone.
create table if not exists public.login_events (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  device  text not null check (device in ('web', 'phone')),
  at      timestamptz not null default now()
);
create index if not exists login_events_user_at on public.login_events (user_id, at desc);

-- Who may open the admin panel. Rows are added by hand in the SQL editor only.
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

-- 2. Member codes and new-account trigger --------------------------------

-- DP- and six characters, without look-alikes (no 0/O, 1/I/L).
create or replace function public.new_member_code() returns text
language plpgsql set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
begin
  loop
    c := 'DP-';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where member_code = c);
  end loop;
  return c;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, member_code, name, email, consent_at)
  values (
    new.id,
    public.new_member_code(),
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name'),
    new.email,
    case when new.raw_user_meta_data ->> 'consent' = 'true' then now() end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Who can see what ----------------------------------------------------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

alter table public.profiles     enable row level security;
alter table public.user_data    enable row level security;
alter table public.login_events enable row level security;
alter table public.admins       enable row level security;

-- Nobody signed out can read or write anything.
revoke all on public.profiles, public.user_data, public.login_events, public.admins from anon;
revoke all on public.profiles, public.user_data, public.login_events, public.admins from authenticated;

-- Signed-in people: their own profile (name and consent only are editable; never the code).
grant select on public.profiles to authenticated;
grant update (name, consent_at) on public.profiles to authenticated;
grant select, insert, update on public.user_data to authenticated;
grant select, insert on public.login_events to authenticated;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "own data" on public.user_data;
create policy "own data" on public.user_data for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "add own data" on public.user_data;
create policy "add own data" on public.user_data for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "edit own data" on public.user_data;
create policy "edit own data" on public.user_data for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "own logins" on public.login_events;
create policy "own logins" on public.login_events for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "add own login" on public.login_events;
create policy "add own login" on public.login_events for insert to authenticated
  with check (user_id = (select auth.uid()));

-- (No policies on admins: only the functions above read it.)

-- 4. Admin panel ---------------------------------------------------------

-- Everyone's account, sign-ins and saved data. Refuses anyone not in admins.
create or replace function public.admin_overview()
returns table (
  id uuid, member_code text, name text, email text, provider text,
  created_at timestamptz, last_sign_in_at timestamptz, sign_ins bigint, last_device text,
  consent_at timestamptz, data jsonb, data_updated_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only the admin can see this' using errcode = '42501';
  end if;
  return query
    select p.id, p.member_code, p.name, p.email, u.raw_app_meta_data ->> 'provider',
           p.created_at, u.last_sign_in_at,
           (select count(*) from public.login_events e where e.user_id = p.id),
           (select e.device from public.login_events e where e.user_id = p.id order by e.at desc limit 1),
           p.consent_at, d.data, d.updated_at
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.user_data d on d.user_id = p.id
    order by p.created_at desc;
end $$;

revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.new_member_code() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 5. Make yourself the admin --------------------------------------------
-- After you have signed up in the app, run this once with your own email:
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'you@example.com';
