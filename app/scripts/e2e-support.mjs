// Browser tests for Phase 6: peer chat, volunteer queue, supervision, safeguarding, reporting, and the admin switch.
// Several people use the app at once (separate browser contexts, one fake API). Run: npm run test:e2e:support
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, mkUser, HOST } from './fake-supabase.mjs'

const require = createRequire(import.meta.url)
const axePath = require.resolve('axe-core')
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const PORT = 4177, base = `http://localhost:${PORT}`
const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? '  ok  ' : '  FAIL', name, cond ? '' : `-> ${extra}`) }
const section = t => console.log(`\n${t}`)
const text = page => page.locator('body').innerText()
const go = async (page, path, sel = 'h1') => { await page.goto(`${base}${path}`); await page.waitForSelector(sel) }

const U = mkUser(1), V = mkUser(2), S = mkUser(3), G = mkUser(4), A = mkUser(5)
const fake = createFake(), db = fake.db
const iso = '2026-10-01T00:00:00Z'
for (const [u, name] of [[U, null], [V, 'Vol'], [S, 'Sara Supervisor'], [G, 'Gina Safeguarding'], [A, 'Ali Admin']]) db.profiles.push({ id: u.id, display_name: name, preferred_language: 'en', country_code: null })
db.user_roles.push({ user_id: V.id, role: 'volunteer' }, { user_id: S.id, role: 'supervisor' }, { user_id: G.id, role: 'safeguarding_admin' }, { user_id: A.id, role: 'admin' })
db.volunteers.push({ user_id: V.id, display_name: 'Sam', bio: null, experience: null, interests: [], languages: ['en'], status: 'available', verification: 'verified', safeguarding_agreed_at: iso, code_of_conduct_agreed_at: iso, approved_at: iso, created_at: iso })
db.volunteer_supervisors.push({ volunteer_id: V.id, supervisor_id: S.id })
db.volunteer_training_modules.push({ id: 'm1', slug: 'listening', title: 'Active listening', description: null, content_md: null, required: true, sort_order: 1, status: 'published' })
db.volunteer_training.push({ user_id: V.id, module_id: 'm1', status: 'completed', reviewer_id: null })

const ctxs = []
async function who(user, opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.mobile ? { width: 390, height: 844 } : { width: 1100, height: 900 }, isMobile: !!opts.mobile, hasTouch: !!opts.mobile })
  await fake.install(ctx, { user, signedIn: opts.signedIn ?? true })
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) errors.push(m.text()) })
  ctxs.push(ctx); return { ctx, page, errors }
}
const confirm = (page, name) => page.locator('dialog[open]').getByRole('button', { name })
const dialogFill = (page, v) => page.locator('dialog[open] textarea').fill(v)

section('Peer chat is OFF by default')
const u = await who(U), v = await who(V), s = await who(S), g = await who(G), a = await who(A)
{
  await go(u.page, '/talk'); await u.page.waitForSelector('text=Peer chat isn')
  const t = await text(u.page)
  ok('says peer chat is not open, with real alternatives', /Peer chat isn't open yet/.test(t) && (await u.page.locator('main a[href="/get-help"]').count()) >= 1 && (await u.page.locator('main a[href="/trusted-contacts"]').count()) === 1)
  ok('no request form is offered', (await u.page.getByRole('button', { name: 'Ask for a volunteer' }).count()) === 0)
  ok('states volunteers are not therapists', /not therapists/.test(t))
  await go(v.page, '/volunteer/queue'); await v.page.waitForSelector('text=switched off')
  ok('volunteer queue says chat is switched off', true)
  await go(u.page, '/supervisor', 'h1'); await u.page.waitForSelector('text=authorised team members')
  ok('ordinary user cannot open supervisor area', true)
  await go(u.page, '/safeguarding', 'h1'); await u.page.waitForSelector('text=authorised team members')
  ok('ordinary user cannot open safeguarding area', true)
}

section('Admin switch is gated on readiness')
{
  db.emergency_resources[0].published = false
  await go(a.page, '/admin/chat'); await a.page.waitForSelector('text=Readiness')
  ok('with no published verified hotline the switch is locked', await a.page.getByRole('button', { name: 'Switch peer chat on' }).isDisabled())
  ok('missing item is named', /Not ready: Verified emergency numbers/.test(await a.page.locator('main').innerText().catch(() => '')) || (await text(a.page)).includes('Verified emergency numbers are published'))
  db.emergency_resources[0].published = true
  await go(a.page, '/admin/chat'); await a.page.waitForSelector('text=Readiness')
  const on = a.page.getByRole('button', { name: 'Switch peer chat on' }); await a.page.waitForFunction(() => !document.querySelector('main button')?.disabled)
  ok('ready: switch unlocked', await on.isEnabled())
  await on.click(); ok('needs explicit confirmation', await confirm(a.page, 'Switch on').isDisabled())
  await a.page.locator('dialog[open] input[type=checkbox]').check(); await confirm(a.page, 'Switch on').click()
  await a.page.waitForSelector('text=ON')
  ok('peer chat is now on', db.system_settings[0].value === true)
}

section('A person asks for support; a volunteer takes it')
let sid
{
  await go(u.page, '/talk'); await u.page.getByRole('button', { name: 'Ask for a volunteer' }).waitFor()
  await u.page.selectOption('#t-cat', 'academic_pressure'); await u.page.getByRole('button', { name: 'Ask for a volunteer' }).click()
  await u.page.waitForSelector('text=Waiting for a volunteer')
  ok('request stored for this user only', db.support_requests.length === 1 && db.support_requests[0].user_id === U.id && db.support_requests[0].category === 'academic_pressure')
  await go(v.page, '/volunteer/queue'); await v.page.waitForSelector('text=Study or exam pressure')
  const qt = await text(v.page)
  ok('volunteer sees the topic, never the person', !qt.includes(U.id) && !qt.includes(U.email) && qt.includes('Study or exam pressure'))
  await v.page.getByRole('button', { name: /Take this conversation/ }).click(); await v.page.waitForURL(/\/chat\//)
  sid = db.support_sessions[0].id
  ok('session created with the volunteer\'s supervisor and alias', db.support_sessions[0].supervisor_id === S.id && db.support_sessions[0].volunteer_alias === 'Sam')
  await v.page.getByRole('button', { name: 'Start conversation' }).click(); await v.page.waitForSelector('text=Conversation in progress')
  await v.page.fill('#t-your-message', "Hello, I'm Sam. I'm here to listen."); await v.page.getByRole('button', { name: 'Send', exact: true }).click()
  await v.page.waitForSelector("text=I'm here to listen")
  ok('message stored with the sender', db.support_messages[0]?.sender_id === V.id)
  ok('volunteer page shows the not-a-therapist reminder', /peer supporter/i.test(await text(v.page)))
  await go(u.page, '/talk'); await u.page.getByRole('link', { name: 'Open conversation' }).click(); await u.page.waitForURL(/\/chat\//)
  await u.page.waitForSelector("text=I'm here to listen", { timeout: 15000 })
  const ut = await text(u.page)
  ok('user sees the volunteer alias and message', ut.includes('Conversation with Sam') && ut.includes("I'm here to listen"))
  ok('user sees peer-support-not-therapy + get-help link', /not therapy or an emergency service/.test(ut) && (await u.page.locator('main a[href="/get-help"]').count()) >= 1)
  await u.page.fill('#t-your-message', 'Thank you. Exams are stressing me out.'); await u.page.getByRole('button', { name: 'Send', exact: true }).click()
  await v.page.waitForSelector('text=Exams are stressing me out', { timeout: 15000 })
  ok('volunteer receives the reply', true)
  ok('messages are immutable in the UI (no edit or delete controls)', (await u.page.getByRole('button', { name: /edit|delete/i }).count()) === 0)
}

section('Private by design: staff cannot read messages directly')
{
  await go(s.page, '/supervisor'); await s.page.waitForSelector('text=Your volunteers')
  const tok = await s.page.evaluate(() => JSON.parse(localStorage.getItem('sb-fake-auth-token')).access_token)
  const direct = await s.page.evaluate(async ([h, t]) => (await (await fetch(`${h}/rest/v1/support_messages`, { headers: { authorization: `Bearer ${t}`, apikey: 'x' } })).json()), [HOST, tok])
  ok('supervisor reading the messages table directly gets nothing', Array.isArray(direct) && direct.length === 0)
  await go(s.page, '/supervisor'); await s.page.waitForSelector('text=Your volunteers')
  ok('supervisor page shows no conversation text', !(await text(s.page)).includes('Exams are stressing me out'))
  ok('supervisor sees their volunteer', (await text(s.page)).includes('Sam'))
  ok('training awaiting review is flagged', (await text(s.page)).includes('awaiting your review'))
  await s.page.getByRole('button', { name: /Confirm Active listening for Sam/ }).click()
  await s.page.waitForSelector('text=Complete and reviewed')
  ok('supervisor review recorded with their id', db.volunteer_training[0].reviewer_id === S.id)
}

section('Escalation, audited reading, resolution')
{
  await u.page.getByRole('button', { name: 'I need urgent help' }).click()
  ok('alert needs a reason', await confirm(u.page, 'Send alert').isDisabled())
  ok('dialog says it does not call emergency services', /does not call emergency services/.test(await u.page.locator('dialog[open]').innerText()))
  await dialogFill(u.page, 'I feel unsafe tonight'); await confirm(u.page, 'Send alert').click()
  await u.page.waitForSelector('text=A team member is looking after this conversation')
  ok('escalation stored, severity urgent, session escalated', db.support_escalations.length === 1 && db.support_escalations[0].severity === 'urgent' && db.support_sessions[0].status === 'escalated')
  ok('user is reassured and can keep writing', (await u.page.locator('#t-your-message').count()) === 1 && /not in trouble/.test(await text(u.page)))
  await v.page.waitForSelector('text=A team member is looking after this conversation', { timeout: 15000 })
  ok('volunteer sees the hand-over', true)

  await go(s.page, '/supervisor'); await s.page.waitForSelector('text=I feel unsafe tonight')
  await s.page.getByRole('button', { name: 'Read conversation' }).first().click()
  ok('reading needs a stated reason', await confirm(s.page, 'Open conversation').isDisabled())
  await dialogFill(s.page, 'x'.repeat(5)); ok('too-short reason still blocked', await confirm(s.page, 'Open conversation').isDisabled())
  await dialogFill(s.page, 'Checking on a user who says they feel unsafe'); await confirm(s.page, 'Open conversation').click()
  await s.page.waitForSelector('[aria-label="Conversation (staff view)"]')
  const view = await s.page.locator('[aria-label="Conversation (staff view)"]').innerText()
  ok('staff view labels roles, not identities', view.includes('Person supported') && view.includes('Volunteer (Sam)') && !view.includes(U.email))
  ok('access was audit-logged with the reason', fake.calls.audit.some(x => x.action === 'support.messages_read_by_staff' && /feel unsafe/.test(x.reason) && x.by === S.id))
  await s.page.getByRole('button', { name: 'Acknowledge' }).click(); await s.page.waitForSelector('text=acknowledged')
  ok('acknowledged', db.support_escalations[0].status === 'acknowledged')
  await s.page.getByRole('button', { name: 'Resolve', exact: true }).click()
  ok('resolving needs a note', await confirm(s.page, 'Resolve').isDisabled())
  await dialogFill(s.page, 'Spoke to the volunteer; user is safe and has the hotline.'); await confirm(s.page, 'Resolve').click()
  await s.page.waitForFunction(() => document.body.innerText.includes('Resolution:'))
  ok('resolved, conversation continues', db.support_escalations[0].status === 'resolved' && db.support_sessions[0].status === 'active')
}

section('Reporting a concern and safeguarding case handling')
{
  await go(u.page, `/report?session=${sid}`)
  ok('report page says it is not an emergency line', /not an emergency line/.test(await text(u.page)))
  const send = u.page.getByRole('button', { name: 'Send report' }); ok('cannot send an empty report', await send.isDisabled())
  await u.page.selectOption('#r-c', 'volunteer_conduct'); await u.page.selectOption('#r-s', 'high')
  await u.page.getByLabel('What happened?').fill('The volunteer asked for my phone number.'); await send.click(); await u.page.waitForSelector('text=Your report was received')
  ok('incident stored: reporter, severity, linked session, status open', db.safeguarding_incidents.length === 1 && db.safeguarding_incidents[0].reported_by === U.id && db.safeguarding_incidents[0].severity === 'high' && db.safeguarding_incidents[0].session_id === sid && db.safeguarding_incidents[0].status === 'open')
  await go(u.page, '/safeguarding', 'h1'); await u.page.waitForSelector('text=authorised team members')
  ok('the reporter cannot open the case area', true)
  await go(g.page, '/safeguarding'); await g.page.waitForSelector("text=A volunteer's conduct")
  ok('safeguarding staff see the report', (await text(g.page)).includes('asked for my phone number'))
  await g.page.getByRole('link', { name: /A volunteer's conduct/ }).click(); await g.page.waitForSelector('text=Case notes')
  await g.page.getByRole('button', { name: 'Assign to me' }).click(); await g.page.waitForSelector('text=Assigned to you')
  await g.page.getByRole('button', { name: 'Start triage' }).click(); await g.page.waitForFunction(() => document.body.innerText.includes('triage'))
  ok('assigned and in triage', db.safeguarding_incidents[0].assigned_to === G.id && db.safeguarding_incidents[0].status === 'triage')
  await g.page.fill('#t-add-a-note', 'Reviewed. Contacting the volunteer\'s supervisor.'); await g.page.getByRole('button', { name: 'Add note' }).click(); await g.page.waitForSelector('text=Contacting the volunteer')
  ok('note stored with author; no edit/delete controls', db.incident_notes[0].author_id === G.id && (await g.page.getByRole('button', { name: /edit|delete/i }).count()) === 0)
  const mark = g.page.getByRole('button', { name: 'Mark resolved' }); ok('resolving needs a resolution', await mark.isDisabled())
  await g.page.getByLabel('Resolution (what was decided or done)').fill('Volunteer reminded of boundaries; supervisor monitoring.'); await mark.click()
  await g.page.waitForFunction(() => document.body.innerText.includes('Resolution:'))
  ok('resolved with a recorded resolution', db.safeguarding_incidents[0].status === 'resolved' && /boundaries/.test(db.safeguarding_incidents[0].resolution))
  const tok = await u.page.evaluate(() => JSON.parse(localStorage.getItem('sb-fake-auth-token')).access_token)
  const notes = await u.page.evaluate(async ([h, t]) => (await (await fetch(`${h}/rest/v1/incident_notes`, { headers: { authorization: `Bearer ${t}`, apikey: 'x' } })).json()), [HOST, tok])
  ok('the reporter cannot read case notes', Array.isArray(notes) && notes.length === 0)
}

section('Pausing a volunteer mid-conversation')
{
  await go(s.page, '/supervisor'); await s.page.waitForSelector('text=Your volunteers')
  await s.page.getByRole('button', { name: /Pause access for Sam/ }).click(); await dialogFill(s.page, 'Boundary concern confirmed'); await confirm(s.page, 'Pause access').click()
  await s.page.waitForFunction(() => document.body.innerText.includes('Paused by the team'))
  ok('volunteer paused', db.volunteers[0].status === 'suspended')
  ok('their open conversation was handed to staff', db.support_sessions[0].status === 'escalated' && db.support_escalations.filter(e => e.status === 'open').length === 1)
  await go(v.page, `/chat/${sid}`); await v.page.waitForSelector('#t-your-message')
  const before = db.support_messages.length
  await v.page.fill('#t-your-message', 'Can you text me?'); await v.page.getByRole('button', { name: 'Send', exact: true }).click(); await v.page.waitForSelector("text=isn't allowed right now")
  ok('a paused volunteer can no longer send', db.support_messages.length === before)
  await go(s.page, '/supervisor'); await s.page.waitForSelector('text=Volunteer access was paused')
  await s.page.getByRole('button', { name: 'Resolve', exact: true }).first().click(); await s.page.locator('dialog[open] select').selectOption('completed'); await dialogFill(s.page, 'Conversation ended; user supported by staff.'); await confirm(s.page, 'Resolve').click()
  await s.page.waitForFunction(() => document.body.innerText.includes('Resolved'))
  await go(u.page, `/chat/${sid}`); await u.page.waitForSelector('text=This conversation has ended')
  ok('the person sees a gentle ending, and no composer', (await u.page.locator('#t-your-message').count()) === 0)
  ok('volunteer queue is closed to a paused volunteer', (await (async () => { await go(v.page, '/volunteer/queue'); await v.page.waitForSelector("text=not set as available"); return true })()))
}

section('Accessibility (axe WCAG 2.1 AA) and mobile')
for (const mobile of [false, true]) {
  // fresh state each pass so every screen has realistic content
  db.volunteers[0].status = 'available'
  db.support_sessions[0].status = 'active'
  for (const [who_, paths] of [[U, ['/talk', `/chat/${sid}`, `/report?session=${sid}`]], [V, ['/volunteer/queue']], [S, ['/supervisor']], [G, ['/safeguarding', `/safeguarding/incidents/${db.safeguarding_incidents[0].id}`]], [A, ['/admin/chat']]]) {
    const w = await who(who_, { mobile })
    for (const p of paths) await check(w.page, p, mobile)
  }
}
async function check(page, p, mobile) {
  await go(page, p, 'h1'); await page.waitForTimeout(700)
  await page.addScriptTag({ path: axePath })
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }))
  const bad = res.violations.filter(v => ['serious', 'critical'].includes(v.impact))
  ok(`axe ${mobile ? 'mobile ' : ''}${p.replace(/[0-9a-f-]{36}/, ':id')}`, bad.length === 0, bad.map(v => `${v.id}(${v.nodes.length}): ${v.nodes[0].html.slice(0, 100)}`).join(' | '))
  if (mobile) {
    const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
    ok(`no horizontal scroll ${p.replace(/[0-9a-f-]{36}/, ':id')}`, sw <= iw + 1, `${sw} > ${iw}`)
    const small = await page.evaluate(() => [...document.querySelectorAll('a,button,select,input:not([type=checkbox]):not([type=radio]),summary')].filter(e => {
      const inline = e.tagName === 'A' && e.parentElement && [...e.parentElement.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (inline || e.closest('.sr-only') || e.closest('svg')) return false
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height < 40
    }).map(e => (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 30)))
    ok(`touch targets >= 40px ${p.replace(/[0-9a-f-]{36}/, ':id')}`, small.length === 0, small.join(', '))
  }
}
const errs = [u, v, s, g, a].flatMap(x => x.errors)
ok('no page errors in any session', errs.length === 0, errs.slice(0, 3).join(' | '))

for (const c of ctxs) await c.close().catch(() => {})
await browser.close(); await server.close()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
