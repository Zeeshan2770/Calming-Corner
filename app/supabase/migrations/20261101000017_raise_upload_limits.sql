-- Calming Corner 17: larger uploads.
--   site-images (admin sharing images and logo): 1 MB -> 10 MB
--   verification-docs (professional licence/evidence, private): 5 MB -> 15 MB
-- Safe to re-run. Also check Supabase Dashboard -> Storage -> Settings: the project-wide upload limit must be at least 15 MB.
do $$ begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets set file_size_limit = 10485760 where id = 'site-images';
    update storage.buckets set file_size_limit = 15728640 where id = 'verification-docs';
  end if;
end $$;
