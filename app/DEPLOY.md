# Calming Corner backend: deploy guide

Everything is in `supabase/`. 11 migrations apply in filename order. They were tested with
`npm run test:db` (89 checks against a real Postgres engine: RLS, role escalation, private-data
isolation, the full support/escalation flow, audit immutability).

## 1. Create the project
Free plan allows 2 active projects: pause/upgrade one first. Create a project named Calming Corner.
Choose the region deliberately (it is where mental-health data is stored) and state it in the privacy policy.

## 2. Apply the schema
Either: `supabase link --project-ref <ref>` then `supabase db push`
Or: paste each file into the SQL editor in order (01 -> 14).
Or: ask Claude to apply them with the Supabase connector once the project exists.

## 3. Deploy the Edge Function
`supabase functions deploy delete-account`
(Payment webhook function is NOT included: it depends on the payment provider you choose.)

## 4. Auth settings (Dashboard -> Authentication)
- Enable email confirmation.
- Enable leaked-password protection; set minimum password length to 10 or more.
- Set Site URL and Redirect URLs to your real domain.
- Configure a custom SMTP sender before launch (default sender is heavily rate-limited).

## 5. First super admin
Sign up in the app, then in the SQL editor:
`insert into public.user_roles (user_id, role) values ('<your auth.users id>', 'super_admin');`

## 5b. Staff roles (SQL editor only; clients cannot assign roles)
`insert into public.user_roles (user_id, role) values ('<id>', 'supervisor');` (also `'safeguarding_admin'`, `'admin'`).
Volunteers get the `volunteer` role automatically when an admin approves them in /admin/volunteers.

## 6. Before anything goes live
- Run Dashboard -> Advisors (security + performance) and fix anything flagged.
- Add and verify real rows in `emergency_resources`; set `published = true`. Nothing is seeded on purpose.
- Review and publish Calm Center exercises (seeded as `review`, hidden until published).
- Write and professionally review articles and legal pages (seeded as drafts/titles only).
- Write real volunteer training content and publish the modules.
- `system_settings.peer_chat_enabled` stays `false` until volunteers are trained, supervised and legal review is done.
  The database refuses requests and claims while it is false. Switch it on from /admin/chat (it shows readiness checks and
  asks for confirmation), or never touch it until you are sure.

## Decisions still open (not code problems)
- Policy for under-18 users and volunteer chat.
- Application-level encryption for journal / safe plan / support messages (currently plaintext at rest on disk-encrypted storage).
- Payment provider and webhook (donations table is ready; rows are written by service role only).
- Retention periods for support messages and audit logs.
- Data-residency / region statement.

## Schema map
01 profiles, roles, settings, emergency resources | 02 audit log, notifications, helpers | 03 Calm Center content
04 articles/resources/FAQs/categories | 05 mood, journal, safe plan, trusted contacts, saved resources
06 volunteers, training, availability, supervisors | 07 support requests/sessions/messages/escalations
08 safeguarding incidents | 09 professionals, organizations, verification, referrals
10 donations | 11 permissions, CMS pages, feedback, usage counters, search, default settings
12 content publishing + starter drafts | 13 suspension reaches live conversations, supervisors read training titles
14 professionals hardening: applicants cannot self-verify, referral rules and cap, edits send listing back to review, private evidence bucket limits

Professional workflow: a person applies at /pro, an admin verifies the evidence at /admin/professionals, approves, then publishes. The `verification-docs` storage bucket must stay private.
