-- Calming Corner 07: support requests, sessions, messages, escalations.
-- Flow: request -> available volunteer (claim) -> conversation -> completion OR escalation.
-- All state changes go through SECURITY DEFINER functions that validate transitions.
-- Live peer chat is OFF until system_settings.peer_chat_enabled = true (enforced here, not just in the UI).

create type public.support_status as enum ('waiting','assigned','active','paused','escalated','completed','closed');

create or replace function public.peer_chat_enabled()
returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce((select value = 'true'::jsonb from public.system_settings where key = 'peer_chat_enabled'), false); $$;
revoke all on function public.peer_chat_enabled() from public, anon, authenticated;
grant execute on function public.peer_chat_enabled() to authenticated;

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in (
    'anxiety_stress','feeling_low','lonely','academic_pressure','family','relationships','bullying','not_sure','other')),
  preference text not null default 'volunteer' check (preference in ('text','volunteer','trusted_person','professional')),
  note text check (char_length(note) <= 500),
  status public.support_status not null default 'waiting',
  assigned_at timestamptz,
  created_at timestamptz not null default now()
);
create index support_requests_user_idx on public.support_requests (user_id, created_at desc);
create index support_requests_waiting_idx on public.support_requests (created_at) where status = 'waiting';
alter table public.support_requests enable row level security;
revoke all on public.support_requests from anon;

create table public.support_sessions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.support_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  volunteer_id uuid not null references auth.users(id) on delete restrict,
  supervisor_id uuid not null references auth.users(id) on delete restrict,  -- volunteers are never unsupervised
  volunteer_alias text not null,                                            -- copied so users never read volunteer profiles
  status public.support_status not null default 'assigned',
  started_at timestamptz,
  ended_at timestamptz,
  escalated_at timestamptz,
  created_at timestamptz not null default now(),
  check (user_id <> volunteer_id)
);
create index support_sessions_user_idx on public.support_sessions (user_id);
create index support_sessions_volunteer_idx on public.support_sessions (volunteer_id, status);
create index support_sessions_supervisor_idx on public.support_sessions (supervisor_id, status);
alter table public.support_sessions enable row level security;
revoke all on public.support_sessions from anon;
revoke insert, update, delete on public.support_sessions from authenticated;   -- RPC only

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.support_sessions(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index support_messages_session_idx on public.support_messages (session_id, created_at);
alter table public.support_messages enable row level security;
revoke all on public.support_messages from anon;
revoke update, delete on public.support_messages from authenticated;           -- messages are immutable

create table public.support_escalations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.support_sessions(id) on delete cascade,
  raised_by uuid not null references auth.users(id) on delete cascade,
  severity text not null check (severity in ('concern','urgent','emergency')),
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'open' check (status in ('open','acknowledged','resolved')),
  assigned_to uuid references auth.users(id) on delete set null,
  resolution_note text check (char_length(resolution_note) <= 2000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index support_escalations_status_idx on public.support_escalations (status, created_at);
alter table public.support_escalations enable row level security;
revoke all on public.support_escalations from anon;
revoke insert, update, delete on public.support_escalations from authenticated; -- RPC only

-- ---------- policies ----------
create policy requests_insert_own on public.support_requests for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'waiting' and public.peer_chat_enabled());
create policy requests_select_own on public.support_requests for select to authenticated
  using ((select auth.uid()) = user_id);
create policy requests_cancel_own on public.support_requests for update to authenticated
  using ((select auth.uid()) = user_id and status = 'waiting')
  with check ((select auth.uid()) = user_id and status = 'closed');
revoke update on public.support_requests from authenticated;
grant update (status) on public.support_requests to authenticated;

create policy sessions_select_participant on public.support_sessions for select to authenticated
  using ((select auth.uid()) in (user_id, volunteer_id, supervisor_id));
create policy sessions_select_safeguarding on public.support_sessions for select to authenticated
  using (status = 'escalated' and public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]));

create policy messages_select_participant on public.support_messages for select to authenticated
  using (exists (select 1 from public.support_sessions s
                 where s.id = session_id and (select auth.uid()) in (s.user_id, s.volunteer_id)));
create policy messages_insert_participant on public.support_messages for insert to authenticated
  with check ((select auth.uid()) = sender_id and exists (
    select 1 from public.support_sessions s
    where s.id = session_id and (select auth.uid()) in (s.user_id, s.volunteer_id)
      and s.status in ('assigned','active','escalated')));
-- NOTE: there is deliberately no staff SELECT policy on messages. Staff use staff_read_session_messages().

create policy escalations_select on public.support_escalations for select to authenticated
  using ((select auth.uid()) = raised_by
         or exists (select 1 from public.support_sessions s where s.id = session_id and s.supervisor_id = (select auth.uid()))
         or public.has_any_role((select auth.uid()), array['safeguarding_admin','admin','super_admin']::public.app_role[]));

-- ---------- triggers ----------
create or replace function public.limit_open_requests()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.support_requests where user_id = new.user_id and status in ('waiting','assigned','active','paused','escalated')) >= 2 then
    raise exception 'too_many_open_requests';
  end if;
  return new;
end $$;
create trigger support_requests_limit before insert on public.support_requests
  for each row execute function public.limit_open_requests();

create or replace function public.notify_new_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare s public.support_sessions;
begin
  select * into s from public.support_sessions where id = new.session_id;
  perform public.notify(case when new.sender_id = s.user_id then s.volunteer_id else s.user_id end,
                        'new_message', 'You have a new message', null, jsonb_build_object('session_id', s.id));
  return new;
end $$;
create trigger support_messages_notify after insert on public.support_messages
  for each row execute function public.notify_new_message();

-- ---------- RPCs ----------
create or replace function public.list_waiting_requests()
returns table (id uuid, category text, preference text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid());
begin
  if not public.peer_chat_enabled() then return; end if;
  if not exists (select 1 from public.volunteers v
                 where v.user_id = _uid and v.status = 'available' and v.verification = 'verified')
     or not public.has_role(_uid, 'volunteer') then
    raise exception 'forbidden';
  end if;
  return query select r.id, r.category, r.preference, r.created_at
    from public.support_requests r where r.status = 'waiting' and r.user_id <> _uid
    order by r.created_at limit 50;   -- no user identity is exposed before claiming
end $$;

create or replace function public.claim_support_request(p_request uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  _uid uuid := (select auth.uid());
  r public.support_requests; v public.volunteers; _sup uuid; _sid uuid; _max int;
begin
  if _uid is null then raise exception 'forbidden'; end if;
  if not public.peer_chat_enabled() then raise exception 'peer_support_disabled'; end if;
  select * into v from public.volunteers where user_id = _uid;
  if not found or v.status <> 'available' or v.verification <> 'verified' or not public.has_role(_uid, 'volunteer') then
    raise exception 'forbidden';
  end if;
  select supervisor_id into _sup from public.volunteer_supervisors where volunteer_id = _uid;
  if _sup is null then raise exception 'no_supervisor_assigned'; end if;
  select coalesce((select (value #>> '{}')::int from public.system_settings where key = 'max_concurrent_sessions_per_volunteer'), 3) into _max;
  if (select count(*) from public.support_sessions where volunteer_id = _uid and status in ('assigned','active','paused','escalated')) >= _max then
    raise exception 'volunteer_at_capacity';
  end if;
  select * into r from public.support_requests where id = p_request and status = 'waiting' for update skip locked;
  if not found then raise exception 'request_unavailable'; end if;
  if r.user_id = _uid then raise exception 'cannot_claim_own_request'; end if;

  insert into public.support_sessions (request_id, user_id, volunteer_id, supervisor_id, volunteer_alias, status)
  values (r.id, r.user_id, _uid, _sup, v.display_name, 'assigned') returning id into _sid;
  update public.support_requests set status = 'assigned', assigned_at = now() where id = r.id;
  perform public.notify(r.user_id, 'volunteer_assignment', 'A trained peer support volunteer is ready to talk', null,
                        jsonb_build_object('session_id', _sid), true);
  perform public.log_audit('support.claimed', 'support_session', _sid::text);
  return _sid;
end $$;

create or replace function public.set_session_status(p_session uuid, p_status public.support_status)
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid()); s public.support_sessions;
begin
  select * into s from public.support_sessions where id = p_session for update;
  if not found or _uid not in (s.user_id, s.volunteer_id) then raise exception 'forbidden'; end if;
  if not ((s.status = 'assigned'  and p_status in ('active','closed'))
       or (s.status = 'active'    and p_status in ('paused','completed'))
       or (s.status = 'paused'    and p_status in ('active','completed'))
       or (s.status = 'completed' and p_status = 'closed')) then
    raise exception 'invalid_transition';
  end if;
  update public.support_sessions set status = p_status,
    started_at = case when p_status = 'active' and started_at is null then now() else started_at end,
    ended_at = case when p_status in ('completed','closed') then now() else ended_at end
  where id = p_session;
  if p_status in ('completed','closed') then
    update public.support_requests set status = p_status where id = s.request_id;
  end if;
  perform public.log_audit('support.status_changed', 'support_session', p_session::text, jsonb_build_object('to', p_status));
end $$;

create or replace function public.escalate_session(p_session uuid, p_severity text, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid()); s public.support_sessions; _eid uuid;
begin
  select * into s from public.support_sessions where id = p_session for update;
  if not found or _uid not in (s.user_id, s.volunteer_id) then raise exception 'forbidden'; end if;
  if s.status in ('completed','closed') then raise exception 'invalid_transition'; end if;
  insert into public.support_escalations (session_id, raised_by, severity, reason)
  values (p_session, _uid, p_severity, p_reason) returning id into _eid;
  update public.support_sessions set status = 'escalated', escalated_at = now() where id = p_session;
  perform public.notify(s.supervisor_id, 'escalation', 'A support session has been escalated', null,
                        jsonb_build_object('session_id', p_session, 'escalation_id', _eid, 'severity', p_severity), true);
  perform public.log_audit('support.escalated', 'support_session', p_session::text, jsonb_build_object('severity', p_severity));
  return _eid;
end $$;

create or replace function public._can_handle_escalation(_uid uuid, _session uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.support_sessions s where s.id = _session and s.supervisor_id = _uid)
          or public.has_any_role(_uid, array['safeguarding_admin','admin','super_admin']::public.app_role[]); $$;
revoke all on function public._can_handle_escalation(uuid, uuid) from public, anon, authenticated;

create or replace function public.acknowledge_escalation(p_escalation uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid()); e public.support_escalations;
begin
  select * into e from public.support_escalations where id = p_escalation for update;
  if not found or not public._can_handle_escalation(_uid, e.session_id) then raise exception 'forbidden'; end if;
  update public.support_escalations set status = 'acknowledged', assigned_to = _uid where id = p_escalation and status = 'open';
  perform public.log_audit('escalation.acknowledged', 'support_escalation', p_escalation::text);
end $$;

create or replace function public.resolve_escalation(p_escalation uuid, p_note text, p_session_status public.support_status default 'active')
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid()); e public.support_escalations; s public.support_sessions;
begin
  select * into e from public.support_escalations where id = p_escalation for update;
  if not found or not public._can_handle_escalation(_uid, e.session_id) then raise exception 'forbidden'; end if;
  if p_session_status not in ('active','completed','closed') then raise exception 'invalid_transition'; end if;
  if p_note is null or char_length(p_note) < 5 then raise exception 'note_required'; end if;
  update public.support_escalations set status = 'resolved', resolution_note = p_note, resolved_at = now(),
         assigned_to = coalesce(assigned_to, _uid) where id = p_escalation;
  update public.support_sessions set status = p_session_status,
         ended_at = case when p_session_status in ('completed','closed') then now() else ended_at end
   where id = e.session_id returning * into s;
  if p_session_status in ('completed','closed') then
    update public.support_requests set status = p_session_status where id = s.request_id;
  end if;
  perform public.log_audit('escalation.resolved', 'support_escalation', p_escalation::text);
end $$;

-- Staff access to conversation content: ONLY for escalated sessions, with a stated reason, always audit-logged.
create or replace function public.staff_read_session_messages(p_session uuid, p_reason text)
returns setof public.support_messages language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid()); s public.support_sessions;
begin
  if p_reason is null or char_length(p_reason) < 10 then raise exception 'reason_required'; end if;
  select * into s from public.support_sessions where id = p_session;
  if not found then raise exception 'forbidden'; end if;
  if not public._can_handle_escalation(_uid, p_session) then raise exception 'forbidden'; end if;
  if not exists (select 1 from public.support_escalations e where e.session_id = p_session and e.status in ('open','acknowledged')) then
    raise exception 'no_open_escalation';
  end if;
  perform public.log_audit('support.messages_read_by_staff', 'support_session', p_session::text, jsonb_build_object('reason', p_reason));
  return query select m.* from public.support_messages m where m.session_id = p_session order by m.created_at;
end $$;

do $$ declare f text; begin
  foreach f in array array[
    'list_waiting_requests()','claim_support_request(uuid)','set_session_status(uuid, public.support_status)',
    'escalate_session(uuid, text, text)','acknowledge_escalation(uuid)',
    'resolve_escalation(uuid, text, public.support_status)','staff_read_session_messages(uuid, text)']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke all on function public.limit_open_requests() from public, anon, authenticated;
revoke all on function public.notify_new_message() from public, anon, authenticated;

-- Realtime for messages only (RLS still applies to subscribers). Guarded for non-Supabase Postgres.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.support_messages;
  end if;
end $$;
