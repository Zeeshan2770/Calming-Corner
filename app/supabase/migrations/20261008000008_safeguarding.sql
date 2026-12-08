-- SAFEGUARDING: incident reporting, case management, controlled access, audit trail.
-- Case content is visible only to the reporter (their own report), safeguarding_admin and admin.

create table public.safeguarding_incidents (
  id uuid primary key default gen_random_uuid(),
  reported_by uuid references auth.users(id) on delete set null,
  session_id uuid references public.support_sessions(id) on delete set null,
  subject_user_id uuid references auth.users(id) on delete set null,
  volunteer_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('volunteer_conduct','user_safety','privacy_breach','boundary_violation','other')),
  severity text not null default 'medium' check (severity in ('low','medium','high','critical')),
  description text not null check (char_length(description) between 10 and 5000),
  status text not null default 'open' check (status in ('open','triage','investigating','resolved','closed')),
  assigned_to uuid references auth.users(id) on delete set null,
  resolution text check (char_length(resolution) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index safeguarding_incidents_status_idx on public.safeguarding_incidents (status, severity, created_at);
create index safeguarding_incidents_volunteer_idx on public.safeguarding_incidents (volunteer_id);
alter table public.safeguarding_incidents enable row level security;
revoke all on public.safeguarding_incidents from anon;

create table public.incident_notes (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.safeguarding_incidents(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  note text not null check (char_length(note) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index incident_notes_incident_idx on public.incident_notes (incident_id, created_at);
alter table public.incident_notes enable row level security;
revoke all on public.incident_notes from anon;
revoke update, delete on public.incident_notes from authenticated;   -- append-only

-- Any signed-in person can report a concern (users, volunteers, supervisors, professionals).
create policy incidents_report on public.safeguarding_incidents for insert to authenticated
  with check ((select auth.uid()) = reported_by and status = 'open' and assigned_to is null and resolution is null);
create policy incidents_select_own_report on public.safeguarding_incidents for select to authenticated
  using ((select auth.uid()) = reported_by);
create policy incidents_select_staff on public.safeguarding_incidents for select to authenticated
  using (public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]));
create policy incidents_select_supervisor on public.safeguarding_incidents for select to authenticated
  using (volunteer_id is not null and public.supervises((select auth.uid()), volunteer_id));
create policy incidents_update_staff on public.safeguarding_incidents for update to authenticated
  using (public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]))
  with check (public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]));

create policy incident_notes_staff on public.incident_notes for select to authenticated
  using (public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]));
create policy incident_notes_staff_insert on public.incident_notes for insert to authenticated
  with check ((select auth.uid()) = author_id
              and public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]));

-- Audit every report and every status change.
create or replace function public.audit_incident()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.log_audit('incident.reported', 'safeguarding_incident', new.id::text, jsonb_build_object('severity', new.severity, 'category', new.category));
    -- notify safeguarding staff (id only, no content)
    insert into public.notifications (user_id, kind, title, data, essential)
      select ur.user_id, 'escalation', 'A new safeguarding report needs triage', jsonb_build_object('incident_id', new.id), true
      from public.user_roles ur where ur.role = 'safeguarding_admin';
  elsif new.status is distinct from old.status then
    new.updated_at := now();
    if new.status in ('resolved','closed') and new.resolved_at is null then new.resolved_at := now(); end if;
    perform public.log_audit('incident.status_changed', 'safeguarding_incident', new.id::text, jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  return new;
end $$;
revoke all on function public.audit_incident() from public, anon, authenticated;
create trigger incidents_audit_insert after insert on public.safeguarding_incidents
  for each row execute function public.audit_incident();
create trigger incidents_audit_update before update on public.safeguarding_incidents
  for each row execute function public.audit_incident();
