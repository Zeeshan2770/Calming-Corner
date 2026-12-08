// Browser tests for Phase 5 (volunteer application, training, availability, approval) against a built app and the fake API.
// Run: npm run test:e2e:content   (the fake API does NOT enforce RLS; test:db and the schema test do)
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, USER } from './fake-supabase.mjs'

const require = createRequire(import.meta.url)
const axePath = require.resolve('axe-core')
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const PORT = 4176, base = `http://localhost:${PORT}`
const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? '  ok  ' : '  FAIL', name, cond ? '' : `-> ${extra}`) }
const section = t => console.log(`\n${t}`)
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })()
const iso = new Date().toISOString().slice(0, 10)

async function open({ signedIn = true, viewport = { width: 1100, height: 900 }, mobile = false, fake = base_() } = {}) {
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile })
  await fake.install(ctx, { signedIn })
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/404|400|409/.test(m.text())) errors.push(m.text()) })
  return { ctx, page, errors, fake }
}
const go = async (page, path, sel = 'h1') => { await page.goto(`${base}${path}`); await page.waitForSelector(sel) }
const text = page => page.locator('body').innerText()


const SUP = '22222222-2222-4222-8222-222222222222'
function base_({ admin = false, modules = false } = {}) {
  const fake = createFake()
  if (admin) fake.db.user_roles.push({ user_id: USER.id, role: 'admin' })
  fake.db.user_roles.push({ user_id: SUP, role: 'supervisor' })
  fake.db.profiles.push({ id: SUP, display_name: 'Sara Supervisor', preferred_language: 'en', country_code: null })
  if (modules) fake.db.volunteer_training_modules.push(
    { id: 'm1', slug: 'active-listening', title: 'Active listening', description: 'Listen well.', content_md: '## Listen\n\nLet people finish.', required: true, sort_order: 1, status: 'published' },
    { id: 'm2', slug: 'self-care', title: 'Self-care', description: null, content_md: null, required: false, sort_order: 2, status: 'published' },
    { id: 'm3', slug: 'hidden', title: 'HIDDEN DRAFT MODULE', description: null, content_md: null, required: true, sort_order: 3, status: 'draft' })
  return fake
}

section('Public information and access control')
{
  const { ctx, page } = await open({ signedIn: false })
  await go(page, '/volunteer')
  const t = await text(page)
  ok('says volunteers are not therapists', /not therapists/.test(t))
  ok('says live chat is not open yet', /Live chat is not open yet/.test(t))
  ok('uses the approved term', /Trained Peer Support Volunteer/.test(t))
  ok('signed out: offers sign in to apply', await page.getByRole('link', { name: 'Sign in to apply' }).isVisible())
  for (const p of ['/volunteer/apply', '/volunteer/dashboard', '/admin/volunteers']) { await page.goto(`${base}${p}`); await page.waitForURL(/sign-in/, { timeout: 5000 }).catch(() => {}); ok(`${p} needs sign in`, page.url().includes('/sign-in')) }
  await ctx.close()
}
{
  const { ctx, page } = await open()
  await go(page, '/volunteer/dashboard', 'main'); await page.waitForURL(/\/volunteer$/, { timeout: 5000 })
  ok('non-volunteer is sent to the info page', page.url().endsWith('/volunteer'))
  await page.getByRole('link', { name: 'Apply to volunteer' }).waitFor({ timeout: 5000 }).catch(() => {})
  ok('info page offers to apply', await page.getByRole('link', { name: 'Apply to volunteer' }).isVisible())
  await go(page, '/admin/volunteers', 'h1'); await page.waitForSelector('text=for administrators')
  ok('non-admin cannot open volunteer admin', true)
  await ctx.close()
}

section('Applying')
{
  const fake = base_({ modules: true })
  const { ctx, page, errors } = await open({ fake })
  await go(page, '/volunteer/apply')
  const send = page.getByRole('button', { name: 'Send application' })
  ok('cannot send an empty application', await send.isDisabled())
  await page.fill('#f-alias-shown-to-people-you-support', 'Sam'); ok('still disabled without agreements', await send.isDisabled())
  await page.getByLabel('I agree to follow the volunteer code of conduct.').check(); ok('still disabled with one agreement', await send.isDisabled())
  await page.getByLabel('I agree to the safeguarding commitments above.').check(); ok('enabled when complete', await send.isEnabled())
  await page.getByRole('button', { name: /Loneliness/ }).click()
  await send.click(); await page.waitForURL(/volunteer\/dashboard/, { timeout: 5000 })
  const row = fake.db.volunteers[0]
  ok('stored as under_review + pending, with both agreements timestamped', row.status === 'under_review' && row.verification === 'pending' && !!row.safeguarding_agreed_at && !!row.code_of_conduct_agreed_at && row.user_id === USER.id, JSON.stringify(row))
  ok('interests saved', row.interests.includes('loneliness'))
  await page.waitForSelector('text=Application under review')
  const t = await text(page)
  ok('dashboard shows under review', t.includes('Application under review'))
  ok('draft training module is not shown', !t.includes('HIDDEN DRAFT MODULE') && t.includes('Active listening'))
  ok('every status button is disabled while under review', (await page.locator('[aria-label="My status"] button:not([disabled])').count()) === 0)
  ok('checklist explains what is missing', t.includes('Application approved by the Calming Corner team') && /Not yet:/.test(await page.locator('main').innerHTML().then(h => h.replace(/<[^>]+>/g, ''))))
  await go(page, '/volunteer/apply', 'main'); await page.waitForURL(/dashboard/, { timeout: 5000 })
  ok('applying twice redirects to the dashboard', true)
  ok('no page errors', errors.length === 0, errors.join('|'))
  await ctx.close()
}

section('Approval, training, supervisor, availability, then available')
{
  const fake = base_({ admin: true })
  fake.db.volunteers.push({ user_id: USER.id, display_name: 'Sam', bio: null, experience: 'Peer mentor', interests: [], languages: ['en'], status: 'under_review', verification: 'pending', safeguarding_agreed_at: '2026-10-01T00:00:00Z', code_of_conduct_agreed_at: '2026-10-01T00:00:00Z', approved_at: null, created_at: '2026-10-01T00:00:00Z' })
  const { ctx, page } = await open({ fake })
  // admin creates + publishes the training module through the editor
  await go(page, '/admin/content/volunteer_training_modules/new'); await page.waitForSelector('#f-title')
  await page.fill('#f-title', 'Active listening'); await page.fill('#f-slug', 'active-listening'); await page.fill('#f-content_md', '## Listen\n\nLet people finish.')
  await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForURL(u => /volunteer_training_modules\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/new'))
  ok('training module saved as draft', fake.db.volunteer_training_modules[0].status === 'draft' && fake.db.volunteer_training_modules[0].required === true)
  await page.getByRole('button', { name: 'Publish', exact: true }).click(); await page.locator('dialog[open] input[type=checkbox]').check(); await page.locator('dialog[open]').getByRole('button', { name: 'Publish' }).click(); await page.waitForSelector('text=Published.')
  ok('training module published', fake.db.volunteer_training_modules[0].status === 'published')

  await go(page, '/admin/volunteers'); await page.waitForSelector('text=Sam')
  ok('admin sees the applicant', (await text(page)).includes('Not approved'))
  ok('supervisors listed by name', (await page.locator('select option', { hasText: 'Sara Supervisor' }).count()) === 1)
  await page.getByRole('button', { name: /Approve/ }).click(); await page.waitForSelector('text=Approved')
  ok('approved: verified + volunteer role + offline', fake.db.volunteers[0].verification === 'verified' && fake.db.volunteers[0].status === 'offline' && fake.db.user_roles.some(r => r.role === 'volunteer'))
  await page.locator('select[id^="s-"]').selectOption(SUP); await page.waitForSelector('text=Sara Supervisor', { timeout: 5000 }).catch(() => {})
  await page.waitForFunction(() => document.body.innerText.includes('Supervisor: Sara'))
  ok('supervisor assigned', fake.db.volunteer_supervisors[0]?.supervisor_id === SUP)

  await go(page, '/volunteer/dashboard'); await page.waitForSelector('text=Active listening')
  const avail = page.getByRole('button', { name: /Available/ })
  ok('available still locked: training not done', await avail.isDisabled())
  await page.getByRole('button', { name: /Start Active listening/ }).click(); await page.waitForSelector('text=In progress')
  await page.getByRole('button', { name: /Mark complete.*Active listening/ }).click(); await page.waitForSelector('text=Completed')
  ok('training progress saved for this user', fake.db.volunteer_training[0]?.status === 'completed' && fake.db.volunteer_training[0].user_id === USER.id)
  await page.locator('summary', { hasText: 'Read this module' }).click()
  ok('module content renders', (await text(page)).includes('Let people finish.'))
  await page.waitForFunction(() => ![...document.querySelectorAll('[aria-label="My status"] button')].find(b => /Available/.test(b.textContent)).disabled)
  ok('available unlocked once every check is done', true)
  // availability
  await page.fill('#sl-f', '20:00'); await page.fill('#sl-t', '19:00'); await page.getByRole('button', { name: 'Add time' }).click()
  ok('end before start is refused', (await text(page)).includes('end time must be after'))
  await page.fill('#sl-t', '21:00'); await page.selectOption('#sl-d', '2'); await page.getByRole('button', { name: 'Add time' }).click(); await page.waitForSelector('text=Tuesday, 20:00 to 21:00')
  ok('availability saved', fake.db.volunteer_availability.length === 1 && fake.db.volunteer_availability[0].user_id === USER.id)
  await page.getByRole('button', { name: /^Available/ }).click(); await page.waitForSelector('button[aria-pressed=true]')
  ok('now available (database rule satisfied)', fake.db.volunteers[0].status === 'available')
  ok('page still says chat is not open', (await text(page)).includes('Live chat is not open yet'))
  await page.getByRole('button', { name: /^Away/ }).click(); await page.waitForFunction(() => document.querySelector('[aria-label="My status"] [aria-pressed=true]')?.textContent.includes('Away'))
  ok('can switch to away', fake.db.volunteers[0].status === 'away')
  await page.getByRole('button', { name: /Remove Tuesday/ }).click(); await page.waitForSelector('text=No times added yet')
  ok('can remove availability', fake.db.volunteer_availability.length === 0)

  // pause
  await go(page, '/admin/volunteers'); await page.waitForSelector('text=Sam')
  await page.getByRole('button', { name: /Pause access/ }).click()
  const confirm = page.locator('dialog[open]').getByRole('button', { name: 'Pause access' })
  ok('pausing needs a reason', await confirm.isDisabled())
  await page.locator('dialog[open] textarea').fill('Concern raised'); await confirm.click()
  await page.waitForFunction(() => document.body.innerText.includes('Paused by the team'))
  ok('paused', fake.db.volunteers[0].status === 'suspended')
  await go(page, '/volunteer/dashboard'); await page.waitForSelector('text=Your volunteer access is paused')
  ok('volunteer is told, and cannot change status', (await page.locator('[aria-label="My status"] button:not([disabled])').count()) === 0)
  await ctx.close()
}

section('Accessibility (axe WCAG 2.1 AA) and mobile')
for (const mobile of [false, true]) {
  const fake = base_({ admin: true, modules: true })
  const { ctx, page } = await open({ fake, mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1100, height: 900 } })
  const pages = ['/volunteer', '/volunteer/apply']
  for (const p of pages) await check(page, p, mobile)
  fake.db.volunteers.push({ user_id: USER.id, display_name: 'Sam', bio: null, experience: 'Peer mentor', interests: [], languages: ['en'], status: 'offline', verification: 'verified', safeguarding_agreed_at: 'x', code_of_conduct_agreed_at: 'x', approved_at: 'x', created_at: 'x' })
  fake.db.volunteer_availability.push({ id: 'av1', user_id: USER.id, weekday: 1, start_time: '18:00:00', end_time: '20:00:00', timezone: 'Asia/Karachi' })
  for (const p of ['/volunteer/dashboard', '/admin/volunteers', '/admin/content/volunteer_training_modules/new']) await check(page, p, mobile)
  await ctx.close()
}
async function check(page, p, mobile) {
  await go(page, p, 'h1'); await page.waitForTimeout(500)
  await page.addScriptTag({ path: axePath })
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }))
  const bad = res.violations.filter(v => ['serious', 'critical'].includes(v.impact))
  ok(`axe ${mobile ? 'mobile ' : ''}${p}`, bad.length === 0, bad.map(v => `${v.id}(${v.nodes.length}): ${v.nodes[0].html.slice(0, 90)}`).join(' | '))
  if (mobile) {
    const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
    ok(`no horizontal scroll ${p}`, sw <= iw + 1, `${sw} > ${iw}`)
    const small = await page.evaluate(() => [...document.querySelectorAll('a,button,select,input:not([type=checkbox]),summary')].filter(e => {
      const inline = e.tagName === 'A' && e.parentElement && [...e.parentElement.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (inline || e.closest('.sr-only') || e.closest('svg')) return false
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height < 40
    }).map(e => (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 30)))
    ok(`touch targets >= 40px ${p}`, small.length === 0, small.join(', '))
  }
}

await browser.close(); await server.close()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
