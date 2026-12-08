// Applies all migrations to an in-process Postgres (PGlite) with a Supabase-like auth stub,
// then runs access-control tests as different roles. Run: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(import.meta.dirname, '..', 'migrations')
const db = new PGlite()

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`)

for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
  try { await db.exec(readFileSync(join(dir, f), 'utf8')); console.log('applied', f) }
  catch (e) { console.error('FAILED', f, '\n', e.message); process.exit(1) }
}

let pass = 0, fail = 0
const uid = () => crypto.randomUUID()
async function as(role, user, fn) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${user ?? ''}', false);`)
  try { return await fn() } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub','',false);`) }
}
async function q(sql, params) { return (await db.query(sql, params)).rows }
async function ok(name, fn) { try { await fn(); pass++; console.log('  ok  ', name) } catch (e) { fail++; console.log('  FAIL', name, '->', e.message) } }
async function denied(name, fn, match) {
  try { await fn() } catch (e) {
    if (!match || new RegExp(match, 'i').test(e.message)) { pass++; console.log('  ok  ', name, `(blocked: ${e.message.slice(0, 60)})`); return }
    fail++; console.log('  FAIL', name, '-> wrong error:', e.message); return
  }
  fail++; console.log('  FAIL', name, '-> was allowed but should be blocked')
}
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m ?? 'expected'} ${b}, got ${a}`) }

// ---- users ----
const [alice, bob, vol, sup, safeg, adm, sadm] = [uid(), uid(), uid(), uid(), uid(), uid(), uid()]
for (const id of [alice, bob, vol, sup, safeg, adm, sadm]) await db.query('insert into auth.users (id) values ($1)', [id])
await db.query(`insert into public.user_roles (user_id, role) values
  ($1,'supervisor'),($2,'safeguarding_admin'),($3,'admin'),($4,'super_admin')`, [sup, safeg, adm, sadm])

console.log('\nPrivacy: private data')
await as('authenticated', alice, () => q(`insert into public.journal_entries (user_id, notes) values ($1, 'private thoughts')`, [alice]))
await as('authenticated', alice, () => q(`insert into public.safe_plans (user_id, helps_me) values ($1, '{walk}')`, [alice]))
await ok('owner can read own journal', async () => eq((await as('authenticated', alice, () => q('select * from public.journal_entries'))).length, 1))
await ok('another user sees zero journals', async () => eq((await as('authenticated', bob, () => q('select * from public.journal_entries'))).length, 0))
await ok('admin sees zero journals', async () => eq((await as('authenticated', adm, () => q('select * from public.journal_entries'))).length, 0))
await ok('super_admin sees zero safe plans', async () => eq((await as('authenticated', sadm, () => q('select * from public.safe_plans'))).length, 0))
await ok('safeguarding_admin sees zero journals', async () => eq((await as('authenticated', safeg, () => q('select * from public.journal_entries'))).length, 0))
await denied('anon cannot read journals', () => as('anon', null, () => q('select * from public.journal_entries')), 'permission denied')
await denied('anon cannot read profiles', () => as('anon', null, () => q('select * from public.profiles')), 'permission denied')
await denied('user cannot write a journal row for someone else', () => as('authenticated', bob, () => q(`insert into public.journal_entries (user_id, notes) values ($1,'x')`, [alice])), 'row-level security')
await ok('another user cannot update/delete my journal', async () => {
  await as('authenticated', bob, () => q(`update public.journal_entries set notes='hacked'`))
  await as('authenticated', bob, () => q(`delete from public.journal_entries`))
  eq((await q('select notes from public.journal_entries'))[0].notes, 'private thoughts')
})

console.log('\nRoles')
await denied('user cannot grant themselves a role', () => as('authenticated', alice, () => q(`insert into public.user_roles (user_id, role) values ($1,'super_admin')`, [alice])), 'row-level security')
await denied('admin (not super_admin) cannot grant roles', () => as('authenticated', adm, () => q(`insert into public.user_roles (user_id, role) values ($1,'admin')`, [alice])), 'row-level security')
await ok('super_admin can grant a role', async () => { await as('authenticated', sadm, () => q(`insert into public.user_roles (user_id, role) values ($1,'professional')`, [bob])); await q(`delete from public.user_roles where user_id=$1 and role='professional'`, [bob]) })
await ok('new users automatically get profile + user role', async () => {
  eq((await q('select count(*)::int c from public.profiles where id=$1', [alice]))[0].c, 1)
  eq((await q(`select count(*)::int c from public.user_roles where user_id=$1 and role='user'`, [alice]))[0].c, 1)
})

console.log('\nPublic content & emergency resources')
await q(`insert into public.emergency_resources (country_code,name,kind,phone,published,verified,verified_at) values ('PK','Test line','crisis_line','000',true,true,current_date)`)
await q(`insert into public.emergency_resources (country_code,name,kind,phone,published) values ('PK','Draft line','crisis_line','111',false)`)
await ok('anon sees only published emergency resources', async () => eq((await as('anon', null, () => q('select * from public.emergency_resources'))).length, 1))
await denied('cannot mark verified without a date', () => q(`insert into public.emergency_resources (country_code,name,kind,verified) values ('PK','X','other',true)`), 'check')
await ok('seeded exercises are NOT public until reviewed', async () => eq((await as('anon', null, () => q('select * from public.breathing_exercises'))).length, 0))
await denied('cannot publish an exercise without a review date', () => q(`update public.breathing_exercises set status='published' where slug='box-breathing'`), 'check')
await ok('published + reviewed exercise becomes public', async () => {
  await q(`update public.breathing_exercises set status='published', last_reviewed_at=current_date where slug='box-breathing'`)
  eq((await as('anon', null, () => q('select * from public.breathing_exercises'))).length, 1)
})
await denied('cannot publish article without reviewer', () => q(`insert into public.articles (slug,title,summary,body,status) values ('a','A','s','b','published')`), 'check')
await ok('search finds only published content', async () => {
  const r = await as('anon', null, () => q(`select * from public.search_content('breathing')`))
  eq(r.length, 1); eq(r[0].kind, 'breathing')
})
// ---- SEO management (migration 15) ----
await ok('anyone can read seo_overrides (public head metadata)', async () => { await q(`insert into public.seo_overrides (path, title) values ('/faq','FAQ title')`); eq((await as('anon', null, () => q('select * from public.seo_overrides'))).length, 1) })
await denied('anon cannot write seo_overrides', () => as('anon', null, () => q(`insert into public.seo_overrides (path) values ('/x')`)), 'permission|policy')
await denied('normal user cannot write seo_overrides', () => as('authenticated', alice, () => q(`insert into public.seo_overrides (path) values ('/x')`)), 'row-level|policy')
await ok('normal user cannot update or delete seo_overrides (0 rows affected)', async () => { await as('authenticated', alice, () => q(`update public.seo_overrides set title='hacked'`)); await as('authenticated', alice, () => q(`delete from public.seo_overrides`)); eq((await q(`select title from public.seo_overrides where path='/faq'`))[0].title, 'FAQ title') })
await ok('admin can write seo_overrides', async () => { await as('authenticated', adm, () => q(`insert into public.seo_overrides (path, title, noindex) values ('/about','About us',false)`)); eq((await q('select count(*)::int n from public.seo_overrides'))[0].n, 2) })
await denied('path must be a lowercase site path', () => as('authenticated', adm, () => q(`insert into public.seo_overrides (path) values ('https://evil.example')`)), 'check')
await denied('og image must be https', () => as('authenticated', adm, () => q(`insert into public.seo_overrides (path, og_image_url) values ('/y','javascript:alert(1)')`)), 'check')
await denied('structured data type is restricted', () => as('authenticated', adm, () => q(`insert into public.seo_overrides (path, structured_data_type) values ('/z','Product')`)), 'check')
await denied('description length is capped', () => as('authenticated', adm, () => q(`insert into public.seo_overrides (path, description) values ('/w', repeat('a', 400))`)), 'check')
await ok('seo settings row is public-readable', async () => eq((await as('anon', null, () => q(`select key from public.system_settings where key='seo'`))).length, 1))
await denied('normal user cannot change seo settings', async () => { const r = await as('authenticated', alice, () => q(`update public.system_settings set value='{"canonicalBase":"https://x.example"}' where key='seo' returning key`)); if (r.length === 0) throw new Error('row-level: 0 rows') }, 'row-level')
await ok('admin can save seo settings', async () => { await as('authenticated', adm, () => q(`update public.system_settings set value='{"canonicalBase":"https://safehaven.example"}' where key='seo'`)); eq((await q(`select value->>'canonicalBase' v from public.system_settings where key='seo'`))[0].v, 'https://safehaven.example') })
await denied('seo settings reject a non-https canonical base', () => as('authenticated', adm, () => q(`update public.system_settings set value='{"canonicalBase":"http://x.example"}' where key='seo'`)), 'canonicalBase')
await denied('seo settings reject non-objects', () => as('authenticated', adm, () => q(`update public.system_settings set value='"text"'::jsonb where key='seo'`)), 'object')
await ok('seo settings stay public even if an admin tries to hide them', async () => { await as('authenticated', adm, () => q(`update public.system_settings set is_public=false where key='seo'`)); eq((await q(`select is_public from public.system_settings where key='seo'`))[0].is_public, true) })

await ok('anon cannot read admin-only cms drafts', async () => eq((await as('anon', null, () => q('select * from public.cms_pages'))).length, 0))
await denied('normal user cannot edit content', () => as('authenticated', alice, () => q(`insert into public.faqs (question,answer) values ('q','a')`)), 'row-level security')

console.log('\nAudit log')
await denied('users cannot write audit logs', () => as('authenticated', alice, () => q(`insert into public.audit_logs (action) values ('x')`)), 'permission denied')
await ok('normal user cannot read audit log', async () => eq((await as('authenticated', alice, () => q('select * from public.audit_logs'))).length, 0))

console.log('\nVolunteers, training, support flow')
await denied('support request blocked while peer chat is disabled', () => as('authenticated', alice, () => q(`insert into public.support_requests (user_id,category) values ($1,'lonely')`, [alice])), 'row-level security')
await as('authenticated', vol, () => q(`insert into public.volunteers (user_id, display_name) values ($1,'Sam')`, [vol]))
await denied('applicant cannot self-verify on insert', () => as('authenticated', bob, () => q(`insert into public.volunteers (user_id, display_name, verification) values ($1,'Eve','verified')`, [bob])), 'row-level security')
await denied('volunteer cannot self-verify via update', () => as('authenticated', vol, () => q(`update public.volunteers set verification='verified' where user_id=$1`, [vol])), 'forbidden_field')
await denied('unverified volunteer cannot go available', () => as('authenticated', vol, () => q(`update public.volunteers set status='available' where user_id=$1`, [vol])), 'forbidden_status_change|volunteer_not_eligible')
await denied('non-admin cannot approve volunteers', () => as('authenticated', alice, () => q(`select public.approve_volunteer($1)`, [vol])), 'forbidden')
await as('authenticated', adm, () => q(`select public.approve_volunteer($1)`, [vol]))
await ok('approval grants the volunteer role', async () => eq((await q(`select count(*)::int c from public.user_roles where user_id=$1 and role='volunteer'`, [vol]))[0].c, 1))
await as('authenticated', vol, () => q(`update public.volunteers set safeguarding_agreed_at=now(), code_of_conduct_agreed_at=now() where user_id=$1`, [vol]))
await denied('cannot go available with no published training', () => as('authenticated', vol, () => q(`update public.volunteers set status='available' where user_id=$1`, [vol])), 'training_incomplete')
await q(`update public.volunteer_training_modules set status='published' where slug in ('active-listening','safeguarding')`)
await ok('volunteer can read published training', async () => eq((await as('authenticated', vol, () => q('select * from public.volunteer_training_modules'))).length, 2))
await ok('regular user cannot read training modules', async () => eq((await as('authenticated', alice, () => q('select * from public.volunteer_training_modules'))).length, 0))
await denied('cannot go available with incomplete training', () => as('authenticated', vol, () => q(`update public.volunteers set status='available' where user_id=$1`, [vol])), 'training_incomplete')
for (const m of await q(`select id from public.volunteer_training_modules where status='published'`))
  await as('authenticated', vol, () => q(`insert into public.volunteer_training (user_id,module_id,status) values ($1,$2,'completed')`, [vol, m.id]))
await denied('cannot go available without a supervisor', () => as('authenticated', vol, () => q(`update public.volunteers set status='available' where user_id=$1`, [vol])), 'no_supervisor_assigned')
await denied('supervisor must hold supervisor role', () => as('authenticated', adm, () => q(`select public.assign_volunteer_supervisor($1,$2)`, [vol, alice])), 'supervisor_must_have')
await as('authenticated', adm, () => q(`select public.assign_volunteer_supervisor($1,$2)`, [vol, sup]))
await as('authenticated', vol, () => q(`update public.volunteers set status='available' where user_id=$1`, [vol]))
await ok('eligible volunteer is now available', async () => eq((await q(`select status from public.volunteers where user_id=$1`, [vol]))[0].status, 'available'))
await ok('another user cannot read the volunteer profile', async () => eq((await as('authenticated', alice, () => q('select * from public.volunteers'))).length, 0))

await q(`update public.system_settings set value='true'::jsonb where key='peer_chat_enabled'`).catch(() => {})
await q(`insert into public.system_settings (key,value,is_public) values ('peer_chat_enabled','true'::jsonb,true) on conflict (key) do update set value='true'::jsonb`)
const reqId = (await as('authenticated', alice, () => q(`insert into public.support_requests (user_id,category,note) values ($1,'lonely','hi') returning id`, [alice])))[0].id
await ok('user can read own request', async () => eq((await as('authenticated', alice, () => q('select * from public.support_requests'))).length, 1))
await ok('other users cannot read the request', async () => eq((await as('authenticated', bob, () => q('select * from public.support_requests'))).length, 0))
await ok('volunteer cannot read requests directly', async () => eq((await as('authenticated', vol, () => q('select * from public.support_requests'))).length, 0))
await ok('volunteer sees queue without user identity', async () => {
  const r = await as('authenticated', vol, () => q('select * from public.list_waiting_requests()'))
  eq(r.length, 1); if ('user_id' in r[0]) throw new Error('user_id leaked')
})
await denied('non-volunteer cannot list the queue', () => as('authenticated', bob, () => q('select * from public.list_waiting_requests()')), 'forbidden')
await denied('non-volunteer cannot claim', () => as('authenticated', bob, () => q('select public.claim_support_request($1)', [reqId])), 'forbidden')
const sid = (await as('authenticated', vol, () => q('select public.claim_support_request($1) as id', [reqId])))[0].id
await ok('claim creates an assigned session with a supervisor', async () => {
  const s = (await q('select * from public.support_sessions where id=$1', [sid]))[0]
  eq(s.status, 'assigned'); eq(s.supervisor_id, sup); eq(s.volunteer_alias, 'Sam')
})
await ok('claimed request disappears from queue', async () => eq((await as('authenticated', vol, () => q('select * from public.list_waiting_requests()'))).length, 0))
await denied('direct session update is blocked', () => as('authenticated', vol, () => q(`update public.support_sessions set status='closed'`)), 'permission denied')
await as('authenticated', vol, () => q('select public.set_session_status($1,$2)', [sid, 'active']))
await as('authenticated', alice, () => q(`insert into public.support_messages (session_id,sender_id,body) values ($1,$2,'I feel low')`, [sid, alice]))
await as('authenticated', vol, () => q(`insert into public.support_messages (session_id,sender_id,body) values ($1,$2,'I am here')`, [sid, vol]))
await ok('participants read the conversation', async () => eq((await as('authenticated', alice, () => q('select * from public.support_messages'))).length, 2))
await ok('outsider reads nothing', async () => eq((await as('authenticated', bob, () => q('select * from public.support_messages'))).length, 0))
await ok('supervisor cannot read messages directly', async () => eq((await as('authenticated', sup, () => q('select * from public.support_messages'))).length, 0))
await ok('safeguarding_admin cannot read messages directly', async () => eq((await as('authenticated', safeg, () => q('select * from public.support_messages'))).length, 0))
await denied('cannot impersonate another sender', () => as('authenticated', bob, () => q(`insert into public.support_messages (session_id,sender_id,body) values ($1,$2,'x')`, [sid, alice])), 'row-level security')
await denied('outsider cannot post in a session', () => as('authenticated', bob, () => q(`insert into public.support_messages (session_id,sender_id,body) values ($1,$2,'x')`, [sid, bob])), 'row-level security')
await denied('messages are immutable (update)', () => as('authenticated', alice, () => q(`update public.support_messages set body='edited'`)), 'permission denied')
await denied('messages are immutable (delete)', () => as('authenticated', alice, () => q(`delete from public.support_messages`)), 'permission denied')
await denied('staff cannot read messages of a non-escalated session', () => as('authenticated', sup, () => q('select * from public.staff_read_session_messages($1,$2)', [sid, 'routine curiosity check'])), 'no_open_escalation')
await denied('outsider cannot escalate someone else\'s session', () => as('authenticated', bob, () => q(`select public.escalate_session($1,'urgent','not mine to escalate')`, [sid])), 'forbidden')
const eid = (await as('authenticated', vol, () => q(`select public.escalate_session($1,'urgent','User mentioned feeling unsafe') as id`, [sid])))[0].id
await ok('escalation marks the session escalated', async () => eq((await q('select status from public.support_sessions where id=$1', [sid]))[0].status, 'escalated'))
await ok('supervisor was notified', async () => eq((await q(`select count(*)::int c from public.notifications where user_id=$1 and kind='escalation'`, [sup]))[0].c, 1))
await denied('staff must give a real reason', () => as('authenticated', sup, () => q('select * from public.staff_read_session_messages($1,$2)', [sid, 'x'])), 'reason_required')
await denied('unrelated supervisor/user cannot read escalated messages', () => as('authenticated', bob, () => q('select * from public.staff_read_session_messages($1,$2)', [sid, 'I would like to read this'])), 'forbidden')
await ok('supervisor can read escalated messages, and it is audit-logged', async () => {
  const before = (await q(`select count(*)::int c from public.audit_logs where action='support.messages_read_by_staff'`))[0].c
  const rows = await as('authenticated', sup, () => q('select * from public.staff_read_session_messages($1,$2)', [sid, 'Reviewing urgent escalation']))
  eq(rows.length, 2)
  eq((await q(`select count(*)::int c from public.audit_logs where action='support.messages_read_by_staff'`))[0].c, before + 1)
})
await ok('safeguarding_admin sees the escalated session metadata', async () => eq((await as('authenticated', safeg, () => q('select * from public.support_sessions'))).length, 1))
await denied('supervisor cannot resolve without a note', () => as('authenticated', sup, () => q(`select public.resolve_escalation($1,'',$2)`, [eid, 'active'])), 'note_required')
await as('authenticated', sup, () => q(`select public.resolve_escalation($1,'Followed up and agreed next steps',$2)`, [eid, 'completed']))
await ok('resolution closes the loop', async () => eq((await q('select status from public.support_requests where id=$1', [reqId]))[0].status, 'completed'))
await denied('after resolution staff access is closed again', () => as('authenticated', sup, () => q('select * from public.staff_read_session_messages($1,$2)', [sid, 'trying to read afterwards'])), 'no_open_escalation')

await denied('audit log cannot be deleted even by superuser', () => q('delete from public.audit_logs'), 'append-only')
await denied('audit log cannot be updated', () => q(`update public.audit_logs set action='y'`), 'append-only')
await denied('audit log cannot be truncated', () => q('truncate public.audit_logs'), 'append-only')

console.log('\nSafeguarding incidents')
const inc = (await as('authenticated', vol, () => q(`insert into public.safeguarding_incidents (reported_by,category,severity,description) values ($1,'user_safety','high','Concerning conversation details here') returning id`, [vol])))[0].id
await ok('reporter sees own report', async () => eq((await as('authenticated', vol, () => q('select * from public.safeguarding_incidents'))).length, 1))
await ok('other users cannot see the report', async () => eq((await as('authenticated', alice, () => q('select * from public.safeguarding_incidents'))).length, 0))
await ok('safeguarding_admin sees the report', async () => eq((await as('authenticated', safeg, () => q('select * from public.safeguarding_incidents'))).length, 1))
await denied('reporter cannot change the case', () => as('authenticated', vol, () => q(`update public.safeguarding_incidents set status='closed' where id=$1`, [inc])).then(async () => { if ((await q('select status from public.safeguarding_incidents where id=$1', [inc]))[0].status === 'closed') throw new Error('changed') ; throw new Error('no-op: not changed (ok)') }), 'no-op')
await as('authenticated', safeg, () => q(`update public.safeguarding_incidents set status='triage' where id=$1`, [inc]))
await ok('status change is audit-logged', async () => eq((await q(`select count(*)::int c from public.audit_logs where action='incident.status_changed'`))[0].c, 1))
await ok('safeguarding staff were notified of the new report', async () => eq((await q(`select count(*)::int c from public.notifications where user_id=$1`, [safeg]))[0].c >= 1, true))

console.log('\nProfessionals & donations')
await denied('cannot publish an unverified professional', () => q(`insert into public.professionals (display_name,kind,published) values ('Dr X','psychologist',true)`), 'check')
const pid = (await q(`insert into public.professionals (user_id, display_name, kind) values ($1,'Dr Y','counsellor') returning id`, [bob]))[0].id
await ok('unverified professional is not in the public directory', async () => eq((await as('anon', null, () => q('select * from public.professionals'))).length, 0))
await denied('professional cannot verify/publish themselves', () => as('authenticated', bob, () => q(`update public.professionals set verification='verified', verified_at=current_date, published=true where id=$1`, [pid])), 'forbidden_field')
await as('authenticated', adm, () => q('select public.approve_professional($1)', [pid]))
await q(`update public.professionals set published=true, accepts_referrals=true where id=$1`, [pid])
await ok('verified + published professional is public', async () => eq((await as('anon', null, () => q('select * from public.professionals'))).length, 1))
await ok('approval granted the professional role', async () => eq((await q(`select count(*)::int c from public.user_roles where user_id=$1 and role='professional'`, [bob]))[0].c, 1))
await denied('users cannot create donation rows', () => as('authenticated', alice, () => q(`insert into public.donations (amount_minor,currency,provider,provider_ref,status,user_id) values (100,'PKR','x','1','succeeded',$1)`, [alice])), 'permission denied')
await denied('referral requires consent', () => as('authenticated', alice, () => q(`insert into public.referral_requests (user_id,professional_id,consent_to_share) values ($1,$2,false)`, [alice, pid])), 'check|row-level security')
await as('authenticated', alice, () => q(`insert into public.referral_requests (user_id,professional_id,consent_to_share,message) values ($1,$2,true,'hello')`, [alice, pid]))
await ok('addressed professional sees the referral', async () => eq((await as('authenticated', bob, () => q('select * from public.referral_requests'))).length, 1))
await ok('other users do not see the referral', async () => eq((await as('authenticated', sup, () => q('select * from public.referral_requests'))).length, 0))

console.log('\nNotifications & misc')
await denied('users cannot forge notifications', () => as('authenticated', alice, () => q(`insert into public.notifications (user_id,kind,title) values ($1,'system','x')`, [alice])), 'permission denied')
await ok('record_usage is callable anonymously and aggregates', async () => {
  await as('anon', null, () => q(`select public.record_usage('breathing','box-breathing')`))
  await as('anon', null, () => q(`select public.record_usage('breathing','box-breathing')`))
  eq(Number((await q(`select count from public.usage_counters where item='box-breathing'`))[0].count), 2)
})
await denied('anon cannot call internal notify()', () => as('anon', null, () => q(`select public.notify($1,'system','x')`, [alice])), 'permission denied')
await denied('anon cannot call log_audit()', () => as('anon', null, () => q(`select public.log_audit('x','y','z')`)), 'permission denied')
await ok('deleting a user cascades their private data', async () => {
  await q('delete from auth.users where id=$1', [alice])
  eq((await q('select count(*)::int c from public.journal_entries'))[0].c, 0)
  eq((await q('select count(*)::int c from public.profiles where id=$1', [alice]))[0].c, 0)
})

console.log('\nPhase 4: content hardening')
await ok('starter article drafts exist but are NOT public', async () => {
  eq((await q(`select count(*)::int c from public.articles where status='draft'`))[0].c, 2)
  eq((await as('anon', null, () => q('select * from public.articles'))).length, 0)
})
await ok('published_at is set by the database when an article is published', async () => {
  await q(`update public.articles set status='published', reviewer_id=$1, last_reviewed_at=current_date where slug='coping-with-exam-stress'`, [adm])
  const r = (await q(`select published_at from public.articles where slug='coping-with-exam-stress'`))[0]
  if (!r.published_at) throw new Error('published_at not set')
})
await ok('anon can read the published article and search finds it', async () => {
  eq((await as('anon', null, () => q('select * from public.articles'))).length, 1)
  eq((await as('anon', null, () => q(`select * from public.search_content('exam stress')`))).filter(r => r.kind === 'article').length, 1)
})
await ok('admins can read drafts directly, but search never returns them', async () => {
  eq((await as('authenticated', adm, () => q('select * from public.articles'))).length, 2)
  eq((await as('authenticated', adm, () => q(`select * from public.search_content('seeking')`))).filter(r => r.kind === 'article').length, 0)
})
await denied('a normal user cannot edit or publish articles', () => as('authenticated', bob, () => q(`update public.articles set status='published'`)).then(r => { throw new Error('no-op ok') }), 'no-op ok')
await ok('...and the article stayed as it was', async () => eq((await q(`select count(*)::int c from public.articles where status='published'`))[0].c, 1))
await ok('saved resources are private to their owner', async () => {
  const art = (await q(`select id from public.articles where slug='coping-with-exam-stress'`))[0].id
  await as('authenticated', bob, () => q(`insert into public.saved_resources (user_id, article_id) values ($1,$2)`, [bob, art]))
  eq((await as('authenticated', bob, () => q('select * from public.saved_resources'))).length, 1)
  eq((await as('authenticated', sup, () => q('select * from public.saved_resources'))).length, 0)
  eq((await as('authenticated', adm, () => q('select * from public.saved_resources'))).length, 0)
})
await denied('the same item cannot be saved twice', () => as('authenticated', bob, () => q(`insert into public.saved_resources (user_id, article_id) select $1, id from public.articles where slug='coping-with-exam-stress'`, [bob])), 'duplicate|unique')

console.log('\nPhase 6: suspension reaches live conversations')
{
  const dave = uid(); await db.query('insert into auth.users (id) values ($1)', [dave])
  await db.query(`update public.volunteers set status='available' where user_id=$1`, [vol])
  const r2 = (await as('authenticated', dave, () => q(`insert into public.support_requests (user_id,category) values ($1,'anxiety_stress') returning id`, [dave])))[0].id
  const s2 = (await as('authenticated', vol, () => q('select public.claim_support_request($1) as id', [r2])))[0].id
  await as('authenticated', vol, () => q('select public.set_session_status($1,$2)', [s2, 'active']))
  await denied('only an admin or the volunteer\'s supervisor may pause', () => as('authenticated', bob, () => q(`select public.suspend_volunteer($1,'no authority at all')`, [vol])), 'forbidden')
  await ok('supervisor can read published training module titles (to review training)', async () => eq((await as('authenticated', sup, () => q('select * from public.volunteer_training_modules'))).length > 0, true))
  await ok('ordinary users still cannot', async () => eq((await as('authenticated', bob, () => q('select * from public.volunteer_training_modules'))).length, 0))
  await as('authenticated', sup, () => q(`select public.suspend_volunteer($1,'Concern about conduct')`, [vol]))
  await ok('open session was escalated, not left running', async () => eq((await q('select status from public.support_sessions where id=$1', [s2]))[0].status, 'escalated'))
  await ok('an escalation was opened for staff to review', async () => {
    const e = await q(`select severity, status, raised_by from public.support_escalations where session_id=$1`, [s2])
    eq(e.length, 1); eq(e[0].status, 'open'); eq(e[0].raised_by, sup)
  })
  await denied('suspended volunteer can no longer post', () => as('authenticated', vol, () => q(`insert into public.support_messages (session_id,sender_id,body) values ($1,$2,'still here')`, [s2, vol])), 'row-level security')
  await as('authenticated', dave, () => q(`insert into public.support_messages (session_id,sender_id,body) values ($1,$2,'hello?')`, [s2, dave]))
  await ok('the person being supported can still write and be heard', async () => eq((await as('authenticated', dave, () => q('select * from public.support_messages where session_id=$1', [s2]))).length, 1))
  await ok('supervisor can read it only through the audited path', async () => {
    const rows = await as('authenticated', sup, () => q('select * from public.staff_read_session_messages($1,$2)', [s2, 'Reviewing after pausing a volunteer']))
    eq(rows.length, 1)
    eq((await q(`select count(*)::int c from public.audit_logs where action='support.messages_read_by_staff' and entity_id=$1`, [s2]))[0].c, 1)
  })
}

console.log('\nPhase 7: professionals onboarding, referrals, re-review')
{
  const pro = uid(), patient = uid(), pro2 = uid()
  for (const id of [pro, patient, pro2]) await db.query('insert into auth.users (id) values ($1)', [id])
  await denied('cannot apply as verified', () => as('authenticated', pro, () => q(`insert into public.professionals (user_id,display_name,kind,verification,verified_at) values ($1,'Dr A','psychologist','verified',current_date)`, [pro])), 'row-level security')
  await denied('cannot apply as published', () => as('authenticated', pro, () => q(`insert into public.professionals (user_id,display_name,kind,published) values ($1,'Dr A','psychologist',true)`, [pro])), 'row-level security|violates check')
  await denied('cannot apply on behalf of someone else', () => as('authenticated', pro, () => q(`insert into public.professionals (user_id,display_name,kind) values ($1,'Dr B','psychologist')`, [pro2])), 'row-level security')
  const pid2 = (await as('authenticated', pro, () => q(`insert into public.professionals (user_id,display_name,kind,accepts_referrals,bio) values ($1,'Dr A','psychologist',true,'Original bio') returning id`, [pro])))[0].id
  await denied('one profile per account', () => as('authenticated', pro, () => q(`insert into public.professionals (user_id,display_name,kind) values ($1,'Dr A2','counsellor')`, [pro])), 'duplicate key')
  await denied('referral to an unpublished professional is refused', () => as('authenticated', patient, () => q(`insert into public.referral_requests (user_id,professional_id,consent_to_share) values ($1,$2,true)`, [patient, pid2])), 'row-level security')
  await as('authenticated', pro, () => q(`insert into public.professional_verifications (professional_id, submitted_by, evidence_type, licence_number) values ($1,$2,'licence','PK-123')`, [pid2, pro]))
  await ok('professional cannot self-approve the evidence (update is a no-op)', async () => {
    await as('authenticated', pro, () => q(`update public.professional_verifications set status='verified'`))
    eq((await q(`select status from public.professional_verifications where professional_id=$1`, [pid2]))[0].status, 'pending')
  })
  await as('authenticated', adm, () => q(`select public.approve_professional($1)`, [pid2]))
  await ok('approval grants the professional role', async () => eq((await q(`select count(*)::int c from public.user_roles where user_id=$1 and role='professional'`, [pro]))[0].c, 1))
  await as('authenticated', adm, () => q(`update public.professionals set published=true where id=$1`, [pid2]))
  await denied('referral needs consent', () => as('authenticated', patient, () => q(`insert into public.referral_requests (user_id,professional_id,consent_to_share) values ($1,$2,false)`, [patient, pid2])), 'violates check|row-level')
  await denied('organizations cannot receive referrals (no inbox)', () => as('authenticated', patient, async () => { const o = (await q(`insert into public.organizations (name,kind) values ('Org','clinic') returning id`))[0].id; return q(`insert into public.referral_requests (user_id,organization_id,consent_to_share) values ($1,$2,true)`, [patient, o]) }), 'row-level security|permission denied|violates')
  const rid = (await as('authenticated', patient, () => q(`insert into public.referral_requests (user_id,professional_id,message,consent_to_share) values ($1,$2,'Exam anxiety',true) returning id`, [patient, pid2])))[0].id
  await ok('the addressed professional sees the referral and the message the user chose to share', async () => { const r = await as('authenticated', pro, () => q('select message from public.referral_requests')); eq(r.length, 1); eq(r[0].message, 'Exam anxiety') })
  await ok('other professionals see nothing', async () => eq((await as('authenticated', pro2, () => q('select * from public.referral_requests'))).length, 0))
  await ok('professional cannot read the patient profile', async () => eq((await as('authenticated', pro, () => q('select * from public.profiles where id=$1', [patient]))).length, 0))
  await as('authenticated', pro, () => q(`update public.referral_requests set status='accepted' where id=$1`, [rid]))
  await denied('professional cannot rewrite the message', () => as('authenticated', pro, () => q(`update public.referral_requests set message='changed' where id=$1`, [rid])), 'permission denied')
  for (let i = 0; i < 5; i++) await as('authenticated', patient, () => q(`insert into public.referral_requests (user_id,professional_id,consent_to_share) values ($1,$2,true)`, [patient, pid2]))
  await denied('open referrals are capped', () => as('authenticated', patient, () => q(`insert into public.referral_requests (user_id,professional_id,consent_to_share) values ($1,$2,true)`, [patient, pid2])), 'too_many_open_referrals')
  await ok('editing a published listing takes it offline until re-reviewed', async () => {
    await as('authenticated', pro, () => q(`update public.professionals set bio='Now claims to cure everything' where id=$1`, [pid2]))
    const r = (await q('select published, verification from public.professionals where id=$1', [pid2]))[0]; eq(r.published, false); eq(r.verification, 'verified')
    eq((await as('anon', null, () => q('select * from public.professionals'))).filter(x => x.id === pid2).length, 0)
  })
  await denied('the professional cannot republish themselves', () => as('authenticated', pro, () => q(`update public.professionals set published=true where id=$1`, [pid2])), 'forbidden_field')
  await as('authenticated', adm, () => q(`update public.professionals set published=true where id=$1`, [pid2]))
  await ok('admin can republish after review', async () => eq((await as('anon', null, () => q('select * from public.professionals'))).filter(x => x.id === pid2).length, 1))
  await ok('non-content edits (accepts_referrals) do not take the listing offline', async () => {
    await as('authenticated', pro, () => q(`update public.professionals set accepts_referrals=false where id=$1`, [pid2]))
    eq((await q('select published from public.professionals where id=$1', [pid2]))[0].published, true)
  })
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
