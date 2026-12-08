-- Calming Corner 06: volunteer network, training, availability, supervision.
-- Terminology: "Trained Peer Support Volunteer". Never a therapist.

create type public.volunteer_status as enum ('available','away','offline','suspended','under_review');
create type public.training_status as enum ('not_started','in_progress','completed','needs_review');

-- helper: does this supervisor supervise this volunteer?
create table public.volunteer_supervisors (
  volunteer_id uuid primary key references auth.users(id) on delete cascade,
  supervisor_id uuid not null references auth.users(id) on delete restrict,
  assigned_at timestamptz not null default now(),
  check (volunteer_id <> supervisor_id)
);
create index volunteer_supervisors_sup_idx on public.volunteer_supervisors (supervisor_id);

create or replace function public.supervises(_supervisor uuid, _volunteer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.volunteer_supervisors where supervisor_id = _supervisor and volunteer_id = _volunteer); $$;
revoke all on function public.supervises(uuid, uuid) from public, anon, authenticated;
grant execute on function public.supervises(uuid, uuid) to authenticated;

create or replace function public.check_supervisor_role()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.user_roles where user_id = new.supervisor_id and role = 'supervisor') then
    raise exception 'supervisor_must_have_supervisor_role';
  end if;
  return new;
end $$;
create trigger volunteer_supervisors_role_check before insert or update on public.volunteer_supervisors
  for each row execute function public.check_supervisor_role();

create table public.volunteers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),  -- alias shown to users
  bio text check (char_length(bio) <= 1000),
  experience text check (char_length(experience) <= 2000),
  interests text[] not null default '{}' check (cardinality(interests) <= 20),
  languages text[] not null default '{}',
  status public.volunteer_status not null default 'under_review',
  verification public.verification_status not null default 'pending',
  safeguarding_agreed_at timestamptz,
  code_of_conduct_agreed_at timestamptz,
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index volunteers_status_idx on public.volunteers (status);
alter table public.volunteers enable row level security;
revoke all on public.volunteers from anon;

create table public.volunteer_training_modules (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  description text,
  content_md text,
  required boolean not null default true,
  sort_order int not null default 100,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.volunteer_training_modules enable row level security;
revoke all on public.volunteer_training_modules from anon;
create trigger volunteer_training_modules_touch before update on public.volunteer_training_modules
  for each row execute function public.touch_updated_at();

create table public.volunteer_training (
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id uuid not null references public.volunteer_training_modules(id) on delete cascade,
  status public.training_status not null default 'not_started',
  completed_at timestamptz,
  reviewer_id uuid references auth.users(id) on delete set null,
  notes text check (char_length(notes) <= 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, module_id)
);
alter table public.volunteer_training enable row level security;
revoke all on public.volunteer_training from anon;

create table public.volunteer_availability (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  timezone text not null default 'Asia/Karachi',
  check (end_time > start_time)
);
create index volunteer_availability_user_idx on public.volunteer_availability (user_id);
alter table public.volunteer_availability enable row level security;
revoke all on public.volunteer_availability from anon;

-- ---------- business rules enforced in the database ----------
create or replace function public.enforce_volunteer_rules()
returns trigger language plpgsql set search_path = '' as $$
declare
  _uid uuid := (select auth.uid());
  _required int; _done int;
begin
  -- Only the admin path may change verification/approval fields.
  if _uid is not null and tg_op = 'UPDATE' and not public.is_admin(_uid) then
    if new.verification is distinct from old.verification
       or new.approved_at is distinct from old.approved_at
       or new.approved_by is distinct from old.approved_by then
      raise exception 'forbidden_field';
    end if;
    -- Volunteers may only toggle themselves between available/away/offline,
    -- and never out of suspended/under_review. Supervisors may suspend/review.
    if new.status is distinct from old.status and not public.has_role(_uid, 'supervisor') then
      if old.status in ('suspended','under_review') or new.status in ('suspended','under_review') then
        raise exception 'forbidden_status_change';
      end if;
    end if;
  end if;

  if new.status = 'available' then
    if new.verification <> 'verified' or new.safeguarding_agreed_at is null or new.code_of_conduct_agreed_at is null then
      raise exception 'volunteer_not_eligible';
    end if;
    select count(*) into _required from public.volunteer_training_modules where required and status = 'published';
    select count(*) into _done from public.volunteer_training t
      join public.volunteer_training_modules m on m.id = t.module_id
      where t.user_id = new.user_id and t.status = 'completed' and m.required and m.status = 'published';
    if _required = 0 or _done < _required then raise exception 'training_incomplete'; end if;
    if not exists (select 1 from public.volunteer_supervisors where volunteer_id = new.user_id) then
      raise exception 'no_supervisor_assigned';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger volunteers_rules before insert or update on public.volunteers
  for each row execute function public.enforce_volunteer_rules();

create or replace function public.enforce_training_rules()
returns trigger language plpgsql set search_path = '' as $$
declare _uid uuid := (select auth.uid());
begin
  if _uid is not null and not (public.is_admin(_uid) or public.has_role(_uid, 'supervisor')) then
    if new.status = 'needs_review' or new.reviewer_id is not null then raise exception 'forbidden_field'; end if;
  end if;
  if new.status = 'completed' and new.completed_at is null then new.completed_at := now(); end if;
  new.updated_at := now();
  return new;
end $$;
create trigger volunteer_training_rules before insert or update on public.volunteer_training
  for each row execute function public.enforce_training_rules();

-- ---------- policies ----------
-- volunteers
create policy volunteers_apply on public.volunteers for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'under_review' and verification = 'pending'
              and approved_at is null and approved_by is null);
create policy volunteers_select_own on public.volunteers for select to authenticated
  using ((select auth.uid()) = user_id);
create policy volunteers_select_supervisor on public.volunteers for select to authenticated
  using (public.supervises((select auth.uid()), user_id));
create policy volunteers_select_admin on public.volunteers for select to authenticated
  using (public.is_admin((select auth.uid())));
create policy volunteers_update_own on public.volunteers for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy volunteers_update_staff on public.volunteers for update to authenticated
  using (public.is_admin((select auth.uid())) or public.supervises((select auth.uid()), user_id))
  with check (public.is_admin((select auth.uid())) or public.supervises((select auth.uid()), user_id));
create policy volunteers_delete_admin on public.volunteers for delete to authenticated
  using (public.is_admin((select auth.uid())));

-- training modules: applicants/volunteers read published; admin manages
create policy training_modules_read on public.volunteer_training_modules for select to authenticated
  using (status = 'published' and exists (select 1 from public.volunteers v where v.user_id = (select auth.uid())));
create policy training_modules_admin on public.volunteer_training_modules for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

-- training progress
create policy training_own on public.volunteer_training for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id
              and exists (select 1 from public.volunteer_training_modules m where m.id = module_id and m.status = 'published'));
create policy training_supervisor_read on public.volunteer_training for select to authenticated
  using (public.supervises((select auth.uid()), user_id));
create policy training_staff_review on public.volunteer_training for update to authenticated
  using (public.is_admin((select auth.uid())) or public.supervises((select auth.uid()), user_id))
  with check (public.is_admin((select auth.uid())) or public.supervises((select auth.uid()), user_id));
create policy training_admin_read on public.volunteer_training for select to authenticated
  using (public.is_admin((select auth.uid())));

-- availability
create policy availability_own on public.volunteer_availability for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy availability_staff_read on public.volunteer_availability for select to authenticated
  using (public.supervises((select auth.uid()), user_id) or public.is_admin((select auth.uid())));

-- supervisor assignments
alter table public.volunteer_supervisors enable row level security;
revoke all on public.volunteer_supervisors from anon;
create policy vs_select on public.volunteer_supervisors for select to authenticated
  using ((select auth.uid()) in (volunteer_id, supervisor_id) or public.is_admin((select auth.uid())));
create policy vs_admin_write on public.volunteer_supervisors for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

-- ---------- RPCs ----------
create or replace function public.approve_volunteer(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid());
begin
  if _uid is null or not public.is_admin(_uid) then raise exception 'forbidden'; end if;
  update public.volunteers
     set verification = 'verified', approved_at = now(), approved_by = _uid,
         status = case when status = 'under_review' then 'offline' else status end
   where user_id = p_user;
  if not found then raise exception 'volunteer_not_found'; end if;
  insert into public.user_roles (user_id, role, granted_by) values (p_user, 'volunteer', _uid) on conflict do nothing;
  perform public.log_audit('volunteer.approved', 'volunteer', p_user::text);
  perform public.notify(p_user, 'system', 'Your volunteer application was approved', null, '{}', true);
end $$;

create or replace function public.suspend_volunteer(p_user uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid());
begin
  if _uid is null or not (public.is_admin(_uid) or public.supervises(_uid, p_user)) then raise exception 'forbidden'; end if;
  if p_reason is null or char_length(p_reason) < 5 then raise exception 'reason_required'; end if;
  update public.volunteers set status = 'suspended' where user_id = p_user;
  perform public.log_audit('volunteer.suspended', 'volunteer', p_user::text, jsonb_build_object('reason', p_reason));
  perform public.notify(p_user, 'system', 'Your volunteer status has changed', 'Please contact your supervisor.', '{}', true);
end $$;

create or replace function public.assign_volunteer_supervisor(p_volunteer uuid, p_supervisor uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid());
begin
  if _uid is null or not public.is_admin(_uid) then raise exception 'forbidden'; end if;
  insert into public.volunteer_supervisors (volunteer_id, supervisor_id) values (p_volunteer, p_supervisor)
  on conflict (volunteer_id) do update set supervisor_id = excluded.supervisor_id, assigned_at = now();
  perform public.log_audit('volunteer.supervisor_assigned', 'volunteer', p_volunteer::text, jsonb_build_object('supervisor', p_supervisor));
end $$;

revoke all on function public.approve_volunteer(uuid) from public, anon, authenticated;
revoke all on function public.suspend_volunteer(uuid, text) from public, anon, authenticated;
revoke all on function public.assign_volunteer_supervisor(uuid, uuid) from public, anon, authenticated;
grant execute on function public.approve_volunteer(uuid) to authenticated;
grant execute on function public.suspend_volunteer(uuid, text) to authenticated;
grant execute on function public.assign_volunteer_supervisor(uuid, uuid) to authenticated;

-- Training modules: titles only, drafts. Real content must be written with trained safeguarding staff.
insert into public.volunteer_training_modules (slug, title, sort_order) values
('active-listening','Active listening',10),('communication','Communication',20),('boundaries','Boundaries',30),
('privacy','Privacy',40),('safeguarding','Safeguarding',50),('crisis-recognition','Crisis recognition',60),
('escalation','Escalation',70),('appropriate-language','Appropriate language',80),
('what-volunteers-must-not-do','What volunteers must not do',90),('self-care','Self-care',100),
('ending-conversations','Ending conversations appropriately',110);
