-- Calming Corner 11: permissions catalogue, CMS/legal pages, feedback, privacy-preserving usage counters,
-- global search, default settings. Also finalises account deletion semantics.

-- ---------- permissions catalogue (documentation of intent; enforcement is RLS + RPCs) ----------
create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  description text not null
);
create table public.role_permissions (
  role public.app_role not null,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role, permission_id)
);
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
revoke all on public.permissions from anon; revoke all on public.role_permissions from anon;
create policy permissions_read on public.permissions for select to authenticated using (true);
create policy permissions_write on public.permissions for all to authenticated
  using (public.has_role((select auth.uid()), 'super_admin')) with check (public.has_role((select auth.uid()), 'super_admin'));
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);
create policy role_permissions_write on public.role_permissions for all to authenticated
  using (public.has_role((select auth.uid()), 'super_admin')) with check (public.has_role((select auth.uid()), 'super_admin'));

insert into public.permissions (key, description) values
('own_data.manage','Manage own profile, mood, journal, safe plan and trusted contacts'),
('support.request','Create a support request'),
('support.claim','Claim waiting support requests and chat'),
('support.escalate','Escalate a session'),
('escalation.handle','Acknowledge and resolve escalations for supervised volunteers'),
('session.review_escalated','Read messages of an escalated session (audited)'),
('incident.report','Report a safeguarding incident'),
('incident.manage','Triage and resolve safeguarding incidents'),
('audit.read','Read audit logs'),
('content.manage','Create, review and publish content'),
('volunteers.verify','Approve and suspend volunteers'),
('professionals.verify','Verify professionals and organizations'),
('users.manage','View, suspend and manage users'),
('roles.manage','Grant and revoke roles'),
('donations.manage','Manage campaigns and view transactions'),
('settings.manage','Edit system settings and feature flags');

insert into public.role_permissions (role, permission_id)
select r.role::public.app_role, p.id from (values
 ('user','own_data.manage'),('user','support.request'),('user','incident.report'),
 ('volunteer','support.claim'),('volunteer','support.escalate'),('volunteer','incident.report'),
 ('supervisor','escalation.handle'),('supervisor','session.review_escalated'),('supervisor','incident.report'),
 ('professional','incident.report'),
 ('safeguarding_admin','escalation.handle'),('safeguarding_admin','session.review_escalated'),
 ('safeguarding_admin','incident.manage'),('safeguarding_admin','audit.read'),
 ('admin','content.manage'),('admin','volunteers.verify'),('admin','professionals.verify'),
 ('admin','users.manage'),('admin','donations.manage'),('admin','settings.manage'),('admin','audit.read'),
 ('admin','incident.manage'),('admin','escalation.handle'),('admin','session.review_escalated'),
 ('super_admin','roles.manage'),('super_admin','content.manage'),('super_admin','volunteers.verify'),
 ('super_admin','professionals.verify'),('super_admin','users.manage'),('super_admin','donations.manage'),
 ('super_admin','settings.manage'),('super_admin','audit.read'),('super_admin','incident.manage'),
 ('super_admin','escalation.handle'),('super_admin','session.review_escalated')
) as r(role, key) join public.permissions p on p.key = r.key;

-- ---------- CMS pages (legal/trust pages editable by admins) ----------
create table public.cms_pages (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  body_md text not null default '',
  translations jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  last_reviewed_at date,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  check (status <> 'published' or (char_length(body_md) > 0 and last_reviewed_at is not null))
);
alter table public.cms_pages enable row level security;
create policy cms_pages_read on public.cms_pages for select to anon, authenticated using (status = 'published');
create policy cms_pages_admin on public.cms_pages for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create trigger cms_pages_touch before update on public.cms_pages for each row execute function public.touch_updated_at();
-- Titles only. Legal text must be written/reviewed by a qualified person; pages stay draft until then.
insert into public.cms_pages (slug, title) values
('privacy-policy','Privacy Policy'),('terms-of-use','Terms of Use'),('safeguarding-policy','Safeguarding Policy'),
('volunteer-code-of-conduct','Volunteer Code of Conduct'),('volunteer-privacy-policy','Volunteer Privacy Policy'),
('professional-verification-policy','Professional Verification Policy'),('donation-policy','Donation Policy'),
('cookie-policy','Cookie Policy'),('accessibility-statement','Accessibility Statement'),('disclaimer','Disclaimer');

-- ---------- feedback ----------
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null default 'general' check (category in ('general','bug','content','accessibility','safety')),
  message text not null check (char_length(message) between 3 and 2000),
  page text check (char_length(page) <= 200),
  status text not null default 'new' check (status in ('new','reviewed','closed')),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon;
create policy feedback_insert on public.feedback for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'new');
create policy feedback_admin on public.feedback for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
-- Anything urgent about safety goes through incident reporting / Get Help Now, not this form.

-- ---------- aggregate usage counters (no user identity, no sessions) ----------
create table public.usage_counters (
  day date not null default current_date,
  kind text not null check (kind in ('article','resource','breathing','grounding','wellbeing','rescue','support_entry')),
  item text not null check (char_length(item) between 1 and 100),
  count bigint not null default 0,
  primary key (day, kind, item)
);
alter table public.usage_counters enable row level security;
revoke all on public.usage_counters from anon, authenticated;
create policy usage_admin_read on public.usage_counters for select to authenticated using (public.is_admin((select auth.uid())));
grant select on public.usage_counters to authenticated;

create or replace function public.record_usage(p_kind text, p_item text)
returns void language sql security definer set search_path = ''
as $$
  insert into public.usage_counters (day, kind, item, count) values (current_date, p_kind, left(p_item, 100), 1)
  on conflict (day, kind, item) do update set count = public.usage_counters.count + 1;
$$;
revoke all on function public.record_usage(text, text) from public, anon, authenticated;
grant execute on function public.record_usage(text, text) to anon, authenticated;

-- ---------- default settings ----------
insert into public.system_settings (key, value, is_public) values
('peer_chat_enabled', 'false'::jsonb, true),           -- stays false until volunteers are trained and supervised
('donations_enabled', 'false'::jsonb, true),
('maintenance_mode', 'false'::jsonb, true),
('supported_languages', '["en","ur","ur-Latn"]'::jsonb, true),
('max_concurrent_sessions_per_volunteer', '3'::jsonb, false)
on conflict (key) do nothing;

-- ---------- global search (published content only; RLS applies because SECURITY INVOKER) ----------
create or replace function public.search_content(q text, lim int default 20)
returns table (kind text, id uuid, slug text, title text, snippet text, rank real)
language sql stable security invoker set search_path = ''
as $$
  with t as (select websearch_to_tsquery('simple', left(q, 100)) as tq where char_length(coalesce(q,'')) >= 2)
  select * from (
    select 'article'::text, a.id, a.slug, a.title, a.summary, ts_rank(a.search, t.tq) from public.articles a, t where a.search @@ t.tq
    union all select 'resource', r.id, null, r.title, r.description, ts_rank(r.search, t.tq) from public.resources r, t where r.search @@ t.tq
    union all select 'faq', f.id, null, f.question, left(f.answer, 200), ts_rank(f.search, t.tq) from public.faqs f, t where f.search @@ t.tq
    union all select 'breathing', b.id, b.slug, b.title, b.summary, ts_rank(b.search, t.tq) from public.breathing_exercises b, t where b.search @@ t.tq
    union all select 'grounding', g.id, g.slug, g.title, g.summary, ts_rank(g.search, t.tq) from public.grounding_exercises g, t where g.search @@ t.tq
    union all select 'wellbeing', w.id, w.slug, w.title, w.summary, ts_rank(w.search, t.tq) from public.wellbeing_exercises w, t where w.search @@ t.tq
    union all select 'professional', p.id, null, p.display_name, p.bio, ts_rank(p.search, t.tq) from public.professionals p, t where p.search @@ t.tq
    union all select 'organization', o.id, null, o.name, o.description, ts_rank(o.search, t.tq) from public.organizations o, t where o.search @@ t.tq
  ) s(kind, id, slug, title, snippet, rank)
  order by rank desc limit least(greatest(lim, 1), 50);
$$;
grant execute on function public.search_content(text, int) to anon, authenticated;
