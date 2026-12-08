-- Calming Corner 16: image upload for SEO settings, and the live site address.
--   * A PUBLIC storage bucket 'site-images' for the social-sharing image and logo (public by design: these images
--     appear on shared links). Only admins can upload, replace or delete; anyone can read.
--   * Sets the canonical base URL and a default sharing image, only where they are still empty.
-- Safe to re-run.

do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('site-images', 'site-images', true, 1048576, array['image/png','image/jpeg','image/webp'])
    on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/png','image/jpeg','image/webp'];

    drop policy if exists site_images_admin_insert on storage.objects;
    drop policy if exists site_images_admin_update on storage.objects;
    drop policy if exists site_images_admin_delete on storage.objects;
    execute $p$create policy site_images_admin_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'site-images' and public.is_admin((select auth.uid())))$p$;
    execute $p$create policy site_images_admin_update on storage.objects for update to authenticated
      using (bucket_id = 'site-images' and public.is_admin((select auth.uid())))
      with check (bucket_id = 'site-images' and public.is_admin((select auth.uid())))$p$;
    execute $p$create policy site_images_admin_delete on storage.objects for delete to authenticated
      using (bucket_id = 'site-images' and public.is_admin((select auth.uid())))$p$;
  end if;
end $$;

-- Live address. Fill only what is empty, so anything you saved in the admin screen is never overwritten.
update public.system_settings
set value = value
  || case when coalesce(value->>'canonicalBase','') = '' then jsonb_build_object('canonicalBase', 'https://calmingcorner.netlify.app') else '{}'::jsonb end
  || case when coalesce(value->>'ogImageUrl','') = '' then jsonb_build_object(
       'ogImageUrl', 'https://calmingcorner.netlify.app/calming-corner-social-share.png',
       'ogImageAlt', 'Calming Corner: a safe place to pause, breathe, connect and keep going') else '{}'::jsonb end
where key = 'seo';
