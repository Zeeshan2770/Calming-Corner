-- Calming Corner 09: professional directory, verification, referrals.
-- A listing can only be published when verified (DB constraint), so the directory can never
-- show an unverified person as verified.

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  kind text not null check (kind in ('hospital','clinic','mental_health_org','school_counselling','crisis_service','other')),
  description text,
  website text check (website is null or website ~ '^https://'),
  contact_phone text,
  contact_email text,
  verification public.verification_status not null default 'pending',
  verified_at date,
  verified_by uuid references auth.users(id) on delete set null,
  published boolean not null default false,
  search tsvector generated always as (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(description,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not published or (verification = 'verified' and verified_at is not null))
);
create index organizations_search_idx on public.organizations using gin (search);

create table public.professionals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,   -- set when the professional has an account
  display_name text not null check (char_length(display_name) between 2 and 120),
  kind text not null check (kind in ('psychologist','psychiatrist','counsellor','school_counsellor','other')),
  organization_id uuid references public.organizations(id) on delete set null,
  bio text check (char_length(bio) <= 2000),
  languages text[] not null default '{}',
  age_groups text[] not null default '{}' check (age_groups <@ array['children','teens','young_adults','adults','older_adults']),
  specialties text[] not null default '{}',
  cost_info text,
  cost_verified boolean not null default false,
  contact_email text,
  contact_phone text,
  website text check (website is null or website ~ '^https://'),
  accepts_referrals boolean not null default false,
  verification public.verification_status not null default 'pending',
  verified_at date,
  verified_by uuid references auth.users(id) on delete set null,
  published boolean not null default false,
  search tsvector generated always as (to_tsvector('simple', coalesce(display_name,'') || ' ' || coalesce(bio,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not published or (verification = 'verified' and verified_at is not null))
);
create index professionals_search_idx on public.professionals using gin (search);
create index professionals_org_idx on public.professionals (organization_id);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  professional_id uuid references public.professionals(id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  city text,
  address text,
  in_person boolean not null default true,
  online boolean not null default false,
  check ((organization_id is not null)::int + (professional_id is not null)::int = 1)
);
create index locations_filter_idx on public.locations (country_code, city);

create table public.professional_verifications (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id) on delete cascade,
  submitted_by uuid references auth.users(id) on delete set null,
  evidence_type text not null check (evidence_type in ('licence','registration','employer_letter','other')),
  licence_number text,
  issuing_body text,
  document_path text,                  -- object path in the private 'verification-docs' bucket
  status public.verification_status not null default 'pending',
  reviewer_id uuid references auth.users(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index professional_verifications_pro_idx on public.professional_verifications (professional_id);

create table public.referral_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  professional_id uuid references public.professionals(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  message text check (char_length(message) <= 1000),  -- only what the user chose to share
  consent_to_share boolean not null check (consent_to_share),
  status text not null default 'requested' check (status in ('requested','accepted','declined','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((professional_id is not null)::int + (organization_id is not null)::int = 1)
);
create index referral_requests_user_idx on public.referral_requests (user_id);
create index referral_requests_pro_idx on public.referral_requests (professional_id);

create trigger organizations_touch before update on public.organizations for each row execute function public.touch_updated_at();
create trigger professionals_touch before update on public.professionals for each row execute function public.touch_updated_at();
create trigger referral_requests_touch before update on public.referral_requests for each row execute function public.touch_updated_at();

alter table public.organizations enable row level security;
alter table public.professionals enable row level security;
alter table public.locations enable row level security;
alter table public.professional_verifications enable row level security;
alter table public.referral_requests enable row level security;
revoke all on public.professional_verifications from anon;
revoke all on public.referral_requests from anon;

-- Public directory: only published (hence verified) rows.
create policy orgs_read on public.organizations for select to anon, authenticated using (published);
create policy orgs_admin on public.organizations for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy pros_read on public.professionals for select to anon, authenticated using (published);
create policy pros_read_own on public.professionals for select to authenticated using ((select auth.uid()) = user_id);
create policy pros_admin on public.professionals for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

-- Professionals edit their own profile but never verification/publication (guarded below).
create policy pros_update_own on public.professionals for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.guard_professional_update()
returns trigger language plpgsql set search_path = '' as $$
declare _uid uuid := (select auth.uid());
begin
  if _uid is not null and not public.is_admin(_uid) then
    if new.verification is distinct from old.verification or new.verified_at is distinct from old.verified_at
       or new.verified_by is distinct from old.verified_by or new.published is distinct from old.published
       or new.user_id is distinct from old.user_id or new.cost_verified is distinct from old.cost_verified then
      raise exception 'forbidden_field';
    end if;
  end if;
  return new;
end $$;
create trigger professionals_guard before update on public.professionals
  for each row execute function public.guard_professional_update();

create policy locations_read on public.locations for select to anon, authenticated using (
  exists (select 1 from public.organizations o where o.id = organization_id and o.published)
  or exists (select 1 from public.professionals p where p.id = professional_id and p.published));
create policy locations_admin on public.locations for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy locations_own on public.locations for all to authenticated
  using (exists (select 1 from public.professionals p where p.id = professional_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.professionals p where p.id = professional_id and p.user_id = (select auth.uid())));

create policy pv_own_select on public.professional_verifications for select to authenticated
  using (exists (select 1 from public.professionals p where p.id = professional_id and p.user_id = (select auth.uid())));
create policy pv_own_insert on public.professional_verifications for insert to authenticated
  with check (submitted_by = (select auth.uid()) and status = 'pending' and reviewer_id is null
              and exists (select 1 from public.professionals p where p.id = professional_id and p.user_id = (select auth.uid())));
create policy pv_admin on public.professional_verifications for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

-- Referrals: the user, and the addressed professional only.
create policy referrals_user_insert on public.referral_requests for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'requested' and consent_to_share);
create policy referrals_user_select on public.referral_requests for select to authenticated
  using ((select auth.uid()) = user_id);
create policy referrals_pro_select on public.referral_requests for select to authenticated
  using (exists (select 1 from public.professionals p where p.id = professional_id and p.user_id = (select auth.uid())));
create policy referrals_pro_update on public.referral_requests for update to authenticated
  using (exists (select 1 from public.professionals p where p.id = professional_id and p.user_id = (select auth.uid())))
  with check (status in ('accepted','declined','completed'));
revoke update on public.referral_requests from authenticated;
grant update (status) on public.referral_requests to authenticated;

create or replace function public.approve_professional(p_professional uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare _uid uuid := (select auth.uid()); p public.professionals;
begin
  if _uid is null or not public.is_admin(_uid) then raise exception 'forbidden'; end if;
  update public.professionals set verification = 'verified', verified_at = current_date, verified_by = _uid
   where id = p_professional returning * into p;
  if not found then raise exception 'professional_not_found'; end if;
  update public.professional_verifications set status = 'verified', reviewer_id = _uid, reviewed_at = now()
   where professional_id = p_professional and status = 'pending';
  if p.user_id is not null then
    insert into public.user_roles (user_id, role, granted_by) values (p.user_id, 'professional', _uid) on conflict do nothing;
    perform public.notify(p.user_id, 'system', 'Your professional verification was approved', null, '{}', true);
  end if;
  perform public.log_audit('professional.verified', 'professional', p_professional::text);
end $$;
revoke all on function public.approve_professional(uuid) from public, anon, authenticated;
grant execute on function public.approve_professional(uuid) to authenticated;

-- Private storage for verification documents (only when running on Supabase).
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('verification-docs', 'verification-docs', false) on conflict (id) do nothing;
    execute $p$create policy verification_docs_owner_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    execute $p$create policy verification_docs_owner_read on storage.objects for select to authenticated
      using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    execute $p$create policy verification_docs_admin_read on storage.objects for select to authenticated
      using (bucket_id = 'verification-docs' and public.is_admin((select auth.uid())))$p$;
  end if;
end $$;
