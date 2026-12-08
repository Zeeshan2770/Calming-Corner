Optional scripts. Run in the Supabase SQL editor, in this order, ONLY after reading each one.
(The numbered migrations in ../migrations are the real schema: apply them first, in filename order.)

 MIGRATIONS (../migrations)
   20261008000001 ... 20261008000015   core schema (see their headers)
   20261011000016  site-images storage bucket (admin image upload) + live site address

 SCRIPTS (this folder)
   18  20261011000018  writes and publishes the 11 volunteer training modules
   19  20261011000019  fills in the 9 policy pages (edit v_org / v_email / v_country first; v_publish := true to publish)
   20  20261011000020  more emergency numbers (inserted as unverified)
   21  20261011000021  content pack: 32 articles, 23 FAQs, 17 resources (all land as 'review')
   22  20261011000022  publishes that content pack (needs a qualified reviewer; edit v_email first)
   23  20261011000023  ONLY for a database that already has the old SAFEHAVEN name saved: renames it to Calming Corner
   24  20261011000024  SEO titles and descriptions for the public pages (safe to re-run)

 Fresh project:   migrations -> 18, 19, 20, 21, 22, 24   (skip 23)
 Existing live DB: 16, then 23, then 24 (21 and 22 only if the content pack is not loaded yet)

Have a qualified person read the training, policy and article text before you publish it.
Emergency numbers are published but marked unverified until you confirm each one:
  update public.emergency_resources set verified = true, verified_at = current_date where country_code = 'PK' and phone = '1122';
