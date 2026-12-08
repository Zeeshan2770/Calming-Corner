-- Calming Corner 15: SEO management.
--   * Site-wide SEO settings live in the existing system_settings table under the key 'seo' (a public key: it only holds
--     text that ends up in the page <head> anyway, never a credential). Existing RLS already limits writes to admins.
--   * Page-level overrides live in a new table, seo_overrides, keyed by URL path. It stores metadata only.
-- Additive and safe to re-run: no existing table, column or policy is changed.

create table if not exists public.seo_overrides (
  path text primary key check (path ~ '^/[a-z0-9/_-]*$' and char_length(path) <= 200),
  title text check (char_length(title) <= 120),
  description text check (char_length(description) <= 320),
  canonical_path text check (canonical_path is null or (canonical_path ~ '^/[a-z0-9/_-]*$' and char_length(canonical_path) <= 200)),
  noindex boolean not null default false,
  nofollow boolean not null default false,
  og_title text check (char_length(og_title) <= 120),
  og_description text check (char_length(og_description) <= 320),
  og_image_url text check (og_image_url is null or (og_image_url ~ '^https://[^[:space:]<>"]+$' and char_length(og_image_url) <= 500)),
  structured_data_type text check (structured_data_type is null or structured_data_type in ('WebPage', 'Article', 'CollectionPage')),
  -- Optional Urdu text, shaped like { "ur": { "title": "...", "description": "..." } }, same convention as cms_pages.translations.
  translations jsonb not null default '{}'::jsonb check (jsonb_typeof(translations) = 'object' and pg_column_size(translations) < 4000),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.seo_overrides enable row level security;

-- Visitors (and the build-time sitemap generator, which uses the public key) may read: the content is public head metadata.
create policy seo_overrides_read on public.seo_overrides for select to anon, authenticated using (true);
-- Only administrators may write.
create policy seo_overrides_admin on public.seo_overrides for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create trigger seo_overrides_touch before update on public.seo_overrides for each row execute function public.touch_updated_at();

-- Defence in depth: the 'seo' settings row must be a small JSON object with an https canonical base.
create or replace function public.validate_seo_setting()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.key = 'seo' then
    if jsonb_typeof(new.value) <> 'object' then raise exception 'seo settings must be an object' using errcode = '23514'; end if;
    if pg_column_size(new.value) > 8000 then raise exception 'seo settings too large' using errcode = '23514'; end if;
    if new.value ? 'canonicalBase' and coalesce(new.value->>'canonicalBase', '') <> '' and (new.value->>'canonicalBase') !~ '^https://[^[:space:]/]+(/[^[:space:]]*)?$' then
      raise exception 'canonicalBase must be an https URL' using errcode = '23514';
    end if;
    new.is_public := true;
  end if;
  return new;
end $$;
create trigger system_settings_validate_seo before insert or update on public.system_settings
  for each row execute function public.validate_seo_setting();

insert into public.system_settings (key, value, is_public) values ('seo', '{}'::jsonb, true) on conflict (key) do nothing;
