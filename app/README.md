# Calming Corner (Phases 1-6: Foundation, Calm Center, Your Space, Content, Volunteers, Support and Safeguarding)

> **SEO management, performance diagnostics and admin improvements:** see `docs/SEO-AND-PERFORMANCE.md` (needs migration 15).

React + TypeScript + Vite + Tailwind, Supabase backend.

## Run it
1. `npm install`
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
   (public values only; never the service-role key).
3. `npm run dev`, then `npm run build` to check the production build.

## Supabase setup (not yet applied)
No project exists yet: the free plan allows 2 active projects, and both are in use.
Pause or upgrade one, create a project named Calming Corner, then apply
`supabase/migrations/20261008000001_phase1_foundation.sql` (SQL editor or `supabase db push`).
Then, as admin, insert verified rows into `emergency_resources` with `published = true`.
Hotline numbers are intentionally NOT seeded.

## Grant the first super admin (after you sign up)
`insert into public.user_roles (user_id, role) values ('<your auth user id>', 'super_admin');`
Run this in the SQL editor only. Clients cannot assign roles.

## Phase 2: Calm Center (done)
- `/calm` index; `/calm/rescue` (2-minute reset); `/calm/breathing/custom`; `/calm/:kind/:slug` for every exercise.
- Interactive breathing: visual circle, phase label + countdown, progress bar, Start / Pause / Resume / Stop,
  beginner mode (no holds), adjustable length, optional sound and vibration (opt-in, feature-detected),
  screen-reader announcements once per phase, works with reduced motion.
- Grounding / relaxation / thinking / emotion tools use a step guide with timer and Back / Next.
- Content comes from the database when published; otherwise bundled draft text (from the migration seed,
  regenerate with `node scripts/export-seed.mjs`) is shown and labelled "Awaiting review".
- Nothing here is saved. Only an anonymous aggregate counter is incremented (`record_usage`), no user id.

## Phase 3: Your space (done)
Public: `/feeling` (11 feelings -> suggestions), `/not-sure` ("I don't know what I need" two-step flow). Neither is saved or diagnostic.
Signed in (all private, owner-only in the database): `/dashboard`, `/mood` (check-in, summary, 30-day chart with table
alternative, month calendar; no scores or streaks), `/journal` (+ `/journal/new`, `/journal/:id`; no local drafts are kept),
`/safe-plan`, `/trusted-contacts` (prepare a message; buttons open the user's own SMS/email/phone app, nothing is sent by
Calming Corner), `/saved` (works; items can be saved once the library exists in Phase 4), `/settings` (name, country, language,
notifications, download my data, delete my account).
Account deletion calls the `delete-account` Edge Function: deploy it (see DEPLOY.md) or the button shows a friendly error.

## Phase 4: Content (done)
Public: `/learn` (+ `/learn/:slug`), `/resources`, `/faq`, `/search`. Only `status = 'published'` content is ever shown
(public queries filter explicitly, because admins can read drafts through RLS). Article text is rendered by a safe
Markdown renderer (no raw HTML; links limited to https, mailto and internal paths). Signed-in users can Save articles and
resources (appear in `/saved`). Search uses the database `search_content` function (published only) plus the bundled Calm tools.
Admin (`/admin`, admin or super_admin only; the database enforces it): create / edit / send for review / publish /
unpublish / archive articles, resources, FAQ, calm exercises, emergency numbers and site pages. Publishing needs a
confirmation, and records the reviewer and review dates. Emergency numbers are published only through "Verify and publish",
which sets verified, verified_at and verified_by together. Nothing is seeded as published: two starter articles exist as drafts.

## Phase 5: Volunteers (done)
`/volunteer` (honest info: Trained Peer Support Volunteers are not therapists; live chat is not open), `/volunteer/apply`
(alias, optional bio and experience, topics, languages, two agreements; draft commitments wording pending safeguarding
review), `/volunteer/dashboard` (status, eligibility checklist, training, availability, profile). Becoming "available" is
gated in the database: approved by an admin, both agreements, all required published training completed, and a supervisor
assigned. The dashboard only explains those rules. Volunteers mark training complete themselves; supervisor review of
training arrives with Phase 6. Admin: `/admin/volunteers` (approve, assign supervisor, pause access with a recorded reason)
and `/admin/content/volunteer_training_modules` (training modules start as titles only; the content must be written with
safeguarding staff). Peer chat itself stays off (`peer_chat_enabled = false`) until Phase 6 is verified.

## Phase 6: Support, supervision and safeguarding (done, chat OFF by default)
- `/talk`: honest while chat is off (real alternatives, nothing collected). When on: signed-in users ask for support
  (topic, preference, optional note), see request status, cancel, and open the conversation.
- `/chat/:id`: private conversation. Messages are immutable; polling plus realtime (when available). Always shows the
  peer-support-not-therapy reminder and a Get help now link. Users can alert the team ("I need urgent help"), volunteers
  escalate with a severity. Both can report a concern. No automatic message scanning (privacy and false confidence).
- `/volunteer/queue`: waiting requests (topic only, never identity), take a conversation, your conversations.
- `/supervisor`: escalations (acknowledge, read conversation with a stated reason that is audit-logged, resolve), your
  volunteers, confirm or flag training, pause access. Supervisors cannot read messages any other way.
- `/safeguarding`: escalations and incident reports; case page with assign, triage, investigate, append-only notes, resolve.
- `/report`: any signed-in person can report a concern; only safeguarding staff can read it.
- `/admin/chat`: the peer chat switch, locked until verified hotlines, training, a supervisor, safeguarding staff and an
  available volunteer exist, and confirmed explicitly.
- Migration 13: pausing a volunteer hands their open conversations to staff and blocks them from posting.

## Phase 7: Professionals (done)
- Public directory `/professional-help`: only verified AND published listings; filters by type, language, age group, place, online, accepts-requests. Cost is shown as "reported by the professional, not checked" until an admin checks it.
- Professional portal `/pro`: apply, upload a licence/evidence document (private bucket, PDF/JPG/PNG, 15 MB), add places, handle incoming requests (accept / decline / complete).
- Admin `/admin/professionals`: open evidence by short-lived signed link, approve (grants the professional role), reject with a reason, publish/take offline, mark cost as checked. Organizations are managed in the generic editor, with places.
- Users send a referral request with explicit consent (max 5 open). Accepting does NOT share the user's contact details.
- Editing a published listing takes it offline until re-reviewed (database trigger).
- Migration 14 hardens all of this in the database.

## Tests
- `npm test`: unit tests (breathing engine, mood stats, recommendations)
- `npm run test:db`: applies all migrations to real Postgres and tests RLS / the support flow (123 checks)
- `npm run test:e2e:wellbeing`: builds against an in-memory fake API and drives Phase 3 in a headless browser
  (CRUD flows, privacy checks, axe WCAG 2.1 AA, 390px mobile). The fake API does NOT enforce RLS; `test:db` does.
- `npm run test:e2e:content`: Phase 4 browser tests (draft leakage, safe Markdown, search, saving, admin lifecycle, axe, mobile)
- `npm run test:e2e:volunteer`: Phase 5 browser tests (apply, approval, training, availability, pause, axe, mobile)
- `npm run test:e2e:support`: Phase 6 browser tests with five people at once (request, claim, chat, escalate, audited read, resolve, report, pause, axe, mobile)
- `npm run test:e2e:pages`: per-item pages (resource, topic, question, country help) in a browser: draft leakage, noindex rules, links, axe, mobile
- `npm run test:e2e:directory`: Phase 7 browser tests (apply, evidence upload, admin verification, public filters, referrals, re-review on edit, rejection, axe, mobile)
- Admin config vs real tables: `src/features/admin/schema.test.ts` (runs in `npm test`)
- `npm run build`, `npx vite preview --port 4173`, then `npm run test:e2e`: Phase 2 Calm Center browser tests

## What works now
Homepage, Get Help Now (reads published emergency resources by country, with honest empty/error states),
About + credit box, responsive nav, high-contrast and large-text toggles, sign up/in.

## Not built yet (shown as "coming soon", no data collected)
donations (8), remaining admin tools (9), integrations (10).

## Manual test checklist
- Keyboard: Tab through the header; "Skip to content" appears first.
- /get-help with no data shows the "we don't have verified numbers" message.
- /dashboard while signed out redirects to /sign-in.
- Toggle high contrast / larger text in the footer; reload and confirm it persists.
- After applying the migration: run Supabase security advisors; confirm anon cannot read `profiles` or `user_roles`.
