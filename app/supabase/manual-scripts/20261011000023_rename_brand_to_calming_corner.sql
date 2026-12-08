-- Calming Corner 23 (for a database that already holds the old SAFEHAVEN name; skip on a brand-new project): rename the brand inside the DATABASE (text already saved by earlier scripts and the admin screens).
-- 'SAFEHAVEN' -> 'Calming Corner' (and the Urdu spelling). Only rows that contain the old name are touched. Safe to re-run.
-- Run in the Supabase SQL editor as postgres. Run script 24 AFTER this one (it re-applies the SEO titles with the new name).

do $do$
declare
  t text; c text;
  tables text[] := array['cms_pages','faqs','articles','resources','article_categories','resource_categories',
    'breathing_exercises','grounding_exercises','wellbeing_exercises','volunteer_training_modules',
    'emergency_resources','seo_overrides','organizations','professionals'];
begin
  foreach t in array tables loop
    continue when to_regclass('public.' || t) is null;
    -- plain text columns (generated columns, such as search vectors, are skipped and rebuild themselves)
    for c in select column_name from information_schema.columns
             where table_schema = 'public' and table_name = t and data_type = 'text' and is_generated = 'NEVER' loop
      execute format($f$update public.%1$I set %2$I = replace(replace(%2$I, 'SAFEHAVEN', 'Calming Corner'), 'سیف ہیون', 'کامنگ کارنر')
                        where %2$I like '%%SAFEHAVEN%%' or %2$I like '%%سیف ہیون%%'$f$, t, c);
    end loop;
    -- translations (jsonb)
    if exists (select 1 from information_schema.columns where table_schema='public' and table_name=t and column_name='translations' and data_type='jsonb') then
      execute format($f$update public.%1$I set translations = replace(replace(translations::text, 'SAFEHAVEN', 'Calming Corner'), 'سیف ہیون', 'کامنگ کارنر')::jsonb
                        where translations::text like '%%SAFEHAVEN%%' or translations::text like '%%سیف ہیون%%'$f$, t);
    end if;
  end loop;

  -- site-wide SEO settings and any other saved setting that carries the name
  update public.system_settings
  set value = replace(replace(value::text, 'SAFEHAVEN', 'Calming Corner'), 'سیف ہیون', 'کامنگ کارنر')::jsonb
  where value::text like '%SAFEHAVEN%' or value::text like '%سیف ہیون%';

  -- the share image file was renamed
  update public.system_settings
  set value = jsonb_set(value, '{ogImageUrl}', to_jsonb('https://calmingcorner.netlify.app/calming-corner-social-share.png'::text))
  where key = 'seo' and value->>'ogImageUrl' like '%/safehaven-social-share.png';
end
$do$;

-- Check: anything left? (should return no rows)
select 'cms_pages' as tbl, slug as id from public.cms_pages where body_md like '%SAFEHAVEN%' or title like '%SAFEHAVEN%'
union all select 'system_settings', key from public.system_settings where value::text like '%SAFEHAVEN%';
