-- Calming Corner 14: professional onboarding, honest referrals, re-review on edit, upload limits.

-- 1. Professionals can apply for themselves (one profile per account). They can never apply as verified or published.
create policy pros_apply on public.professionals for insert to authenticated
  with check ((select auth.uid()) = user_id and verification = 'pending' and not published
              and verified_at is null and verified_by is null and not cost_verified);

-- 2. Referrals only reach a real person: the professional must be published, accept referrals and have an account
--    (otherwise nobody could ever read the request). Organizations have no inbox, so they are contact-only.
drop policy referrals_user_insert on public.referral_requests;
create policy referrals_user_insert on public.referral_requests for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'requested' and consent_to_share
              and professional_id is not null and organization_id is null
              and exists (select 1 from public.professionals p
                          where p.id = professional_id and p.published and p.accepts_referrals and p.user_id is not null));

create or replace function public.limit_open_referrals()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.referral_requests where user_id = new.user_id and status = 'requested') >= 5 then
    raise exception 'too_many_open_referrals';
  end if;
  return new;
end $$;
revoke all on function public.limit_open_referrals() from public, anon, authenticated;
create trigger referral_requests_limit before insert on public.referral_requests
  for each row execute function public.limit_open_referrals();

-- 3. A verified professional editing what the public reads takes their listing offline until an admin re-publishes it.
create or replace function public.reset_listing_on_edit()
returns trigger language plpgsql set search_path = '' as $$
declare _uid uuid := (select auth.uid());
begin
  if _uid is not null and not public.is_admin(_uid) and old.published and (
       new.display_name is distinct from old.display_name or new.kind is distinct from old.kind
    or new.bio is distinct from old.bio or new.specialties is distinct from old.specialties
    or new.cost_info is distinct from old.cost_info or new.contact_email is distinct from old.contact_email
    or new.contact_phone is distinct from old.contact_phone or new.website is distinct from old.website
    or new.languages is distinct from old.languages or new.age_groups is distinct from old.age_groups
    or new.organization_id is distinct from old.organization_id) then
    new.published := false;
    new.cost_verified := false;
  end if;
  return new;
end $$;
-- runs after professionals_guard (alphabetical), so the guard still rejects attempts to set published directly
create trigger professionals_reset_on_edit before update on public.professionals
  for each row execute function public.reset_listing_on_edit();

-- 4. Verification documents: size and type limits on the private bucket (only on Supabase).
do $$ begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['application/pdf','image/jpeg','image/png']
     where id = 'verification-docs';
  end if;
end $$;

-- 5. "Accepts referrals" only means something when the professional has an account to receive them.
alter table public.professionals add constraint professionals_referrals_need_account check (not accepts_referrals or user_id is not null);
