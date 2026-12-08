-- Calming Corner 13: suspension must take effect inside live conversations.

-- A suspended (or under-review) volunteer can no longer post, even in a session that is still open.
drop policy messages_insert_participant on public.support_messages;
create policy messages_insert_participant on public.support_messages for insert to authenticated
  with check ((select auth.uid()) = sender_id and exists (
    select 1 from public.support_sessions s
    where s.id = session_id and (select auth.uid()) in (s.user_id, s.volunteer_id)
      and s.status in ('assigned','active','escalated')
      and not exists (select 1 from public.volunteers v
                      where v.user_id = (select auth.uid()) and v.user_id = s.volunteer_id
                        and v.status in ('suspended','under_review'))));

-- Pausing a volunteer hands every open conversation to staff: an escalation is opened (so a human
-- with the right role reviews it), the session is marked escalated, and the supervisor is notified.
create or replace function public.suspend_volunteer(p_user uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid()); s record; _eid uuid;
begin
  if _uid is null or not (public.is_admin(_uid) or public.supervises(_uid, p_user)) then raise exception 'forbidden'; end if;
  if p_reason is null or char_length(p_reason) < 5 then raise exception 'reason_required'; end if;
  update public.volunteers set status = 'suspended' where user_id = p_user;
  for s in select * from public.support_sessions where volunteer_id = p_user and status in ('assigned','active','paused') loop
    insert into public.support_escalations (session_id, raised_by, severity, reason)
      values (s.id, _uid, 'concern', 'Volunteer access was paused: ' || left(p_reason, 900)) returning id into _eid;
    update public.support_sessions set status = 'escalated', escalated_at = now() where id = s.id;
    perform public.notify(s.supervisor_id, 'escalation', 'A support session needs attention', null,
                          jsonb_build_object('session_id', s.id, 'escalation_id', _eid, 'severity', 'concern'), true);
  end loop;
  perform public.log_audit('volunteer.suspended', 'volunteer', p_user::text, jsonb_build_object('reason', p_reason));
  perform public.notify(p_user, 'system', 'Your volunteer status has changed', 'Please contact your supervisor.', '{}', true);
end $$;
revoke all on function public.suspend_volunteer(uuid, text) from public, anon, authenticated;
grant execute on function public.suspend_volunteer(uuid, text) to authenticated;

-- Supervisors review volunteers' training, so they must be able to read the module titles.
create policy training_modules_read_staff on public.volunteer_training_modules for select to authenticated
  using (status = 'published' and public.has_any_role((select auth.uid()), array['supervisor','safeguarding_admin']::public.app_role[]));
