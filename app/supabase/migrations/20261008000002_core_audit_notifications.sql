-- Calming Corner 02: shared enums, helpers, append-only audit log, notifications.

create type public.content_status as enum ('draft','review','published','archived');
create type public.verification_status as enum ('unverified','pending','verified','rejected');

create or replace function public.has_any_role(_user_id uuid, _roles public.app_role[])
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = any(_roles)); $$;
revoke all on function public.has_any_role(uuid, public.app_role[]) from public, anon, authenticated;
grant execute on function public.has_any_role(uuid, public.app_role[]) to authenticated;

-- ---------- internal policy helpers (used by later migrations) ----------
-- Public-read-when-published + admin-manage + updated_at trigger.
create or replace function public._content_policies(t text)
returns void language plpgsql set search_path = '' as $$
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('create policy %I on public.%I for select to anon, authenticated using (status = ''published'')', t || '_read_published', t);
  execute format('create policy %I on public.%I for all to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())))', t || '_admin_all', t);
  execute format('create trigger %I before update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
end $$;

-- Owner-only table (private user data). No staff read policy exists by design.
create or replace function public._owner_policies(t text, touch boolean default true)
returns void language plpgsql set search_path = '' as $$
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from anon', t);
  execute format('create policy %I on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t || '_owner_all', t);
  if touch then
    execute format('create trigger %I before update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
  end if;
end $$;
revoke all on function public._content_policies(text) from public, anon, authenticated;
revoke all on function public._owner_policies(text, boolean) from public, anon, authenticated;

-- ---------- audit log (append-only) ----------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,                       -- deliberately no FK: survives account deletion
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from anon;
revoke insert, update, delete, truncate on public.audit_logs from authenticated;

create policy audit_read_staff on public.audit_logs for select to authenticated
  using (public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]));

create or replace function public.audit_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'audit_logs is append-only'; end $$;
create trigger audit_no_change before update or delete on public.audit_logs
  for each row execute function public.audit_immutable();
create trigger audit_no_truncate before truncate on public.audit_logs
  for each statement execute function public.audit_immutable();

create or replace function public.log_audit(p_action text, p_entity_type text, p_entity_id text, p_metadata jsonb default '{}')
returns void language sql security definer set search_path = ''
as $$ insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
      values ((select auth.uid()), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb)); $$;
revoke all on function public.log_audit(text, text, text, jsonb) from public, anon, authenticated;

-- ---------- notifications ----------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in (
    'support_update','volunteer_assignment','escalation','training_reminder','system','security_alert','new_message')),
  title text not null check (char_length(title) <= 120),
  body text check (char_length(body) <= 500),   -- never put private message content here
  data jsonb not null default '{}'::jsonb,
  essential boolean not null default false,     -- essential ones ignore user preferences
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon;
revoke insert, delete, update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy notifications_select_own on public.notifications for select to authenticated
  using ((select auth.uid()) = user_id);
create policy notifications_mark_read on public.notifications for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  training_reminders boolean not null default true,
  system_messages boolean not null default true,
  new_message_alerts boolean not null default true,
  email_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
select public._owner_policies('notification_preferences');

-- Internal: create a notification, honouring preferences unless essential.
create or replace function public.notify(p_user uuid, p_kind text, p_title text, p_body text default null,
                                         p_data jsonb default '{}', p_essential boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare pref public.notification_preferences;
begin
  if not p_essential then
    select * into pref from public.notification_preferences where user_id = p_user;
    if found then
      if (p_kind = 'training_reminder' and not pref.training_reminders)
      or (p_kind = 'system' and not pref.system_messages)
      or (p_kind = 'new_message' and not pref.new_message_alerts) then return; end if;
    end if;
  end if;
  insert into public.notifications (user_id, kind, title, body, data, essential)
  values (p_user, p_kind, p_title, p_body, coalesce(p_data, '{}'::jsonb), p_essential);
end $$;
revoke all on function public.notify(uuid, text, text, text, jsonb, boolean) from public, anon, authenticated;
