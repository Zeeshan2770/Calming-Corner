-- Calming Corner Phase 1: profiles, roles, system settings, emergency resources.
-- RLS is enabled on every table. Deny by default; policies grant the minimum.

create type public.app_role as enum (
  'user','volunteer','supervisor','professional','safeguarding_admin','admin','super_admin'
);

-- ---------- profiles (minimal data) ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  preferred_language text not null default 'en' check (preferred_language in ('en','ur','ur-Latn')),
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon;

-- ---------- roles ----------
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index user_roles_user_id_idx on public.user_roles(user_id);
alter table public.user_roles enable row level security;
revoke all on public.user_roles from anon;

-- SECURITY DEFINER helper: avoids recursive RLS, never reads client-editable fields.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

create or replace function public.is_admin(_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role in ('admin','super_admin')
  );
$$;
revoke all on function public.is_admin(uuid) from public, anon;
grant execute on function public.is_admin(uuid) to authenticated;

-- ---------- timestamps ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------- new-user bootstrap: profile + default 'user' role ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- system_settings (public-readable keys only) ----------
create table public.system_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.system_settings enable row level security;

-- ---------- emergency_resources (admin-maintained, per country) ----------
create table public.emergency_resources (
  id uuid primary key default gen_random_uuid(),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  name text not null check (char_length(name) between 2 and 120),
  kind text not null check (kind in ('emergency_services','crisis_line','mental_health_org','other')),
  phone text,
  sms text,
  website text check (website is null or website ~ '^https://'),
  description text,
  languages text[] not null default '{}',
  hours text,
  is_24_7 boolean not null default false,
  sort_order int not null default 100,
  verified boolean not null default false,
  verified_at date,
  verified_by uuid references auth.users(id),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- an item can never be flagged verified without a verification date
  check (verified = false or verified_at is not null)
);
create index emergency_resources_country_idx on public.emergency_resources(country_code, sort_order);
alter table public.emergency_resources enable row level security;
create trigger emergency_resources_touch before update on public.emergency_resources
  for each row execute function public.touch_updated_at();

-- ================= POLICIES =================
-- profiles: owner only. Nobody else (including volunteers) can read.
create policy profiles_select_own on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy profiles_admin_select on public.profiles for select to authenticated
  using (public.is_admin((select auth.uid())));

-- user_roles: users may read their own roles; only super_admin can change them.
create policy roles_select_own on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy roles_select_admin on public.user_roles for select to authenticated
  using (public.is_admin((select auth.uid())));
create policy roles_write_super on public.user_roles for all to authenticated
  using (public.has_role((select auth.uid()), 'super_admin'))
  with check (public.has_role((select auth.uid()), 'super_admin'));

-- system_settings: anyone may read public keys; admins manage.
create policy settings_read_public on public.system_settings for select to anon, authenticated
  using (is_public = true);
create policy settings_admin_all on public.system_settings for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

-- emergency_resources: published rows are world-readable (works without login); admins manage.
create policy emergency_read_published on public.emergency_resources for select to anon, authenticated
  using (published = true);
create policy emergency_admin_all on public.emergency_resources for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

-- Intentionally NO seed data for hotlines: numbers must be supplied and verified by an admin.
