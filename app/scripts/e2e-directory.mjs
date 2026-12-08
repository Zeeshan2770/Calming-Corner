// Browser tests for Phase 7: directory, professional portal, verification, referrals. Run: npm run test:e2e:directory
import { createRequire } from 'node:module'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, mkUser } from './fake-supabase.mjs'

const require = createRequire(import.meta.url)
const axePath = require.resolve('axe-core')
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const PORT = 4178, base = `http://localhost:${PORT}`
const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? '  ok  ' : '  FAIL', name, cond ? '' : `-> ${extra}`) }
const section = t => console.log(`\n${t}`)
const text = page => page.locator('body').innerText()
const go = async (page, path, sel = 'h1') => { await page.goto(`${base}${path}`); await page.waitForSelector(sel) }
const iso = new Date().toISOString().slice(0, 10)

const P = mkUser(1), U = mkUser(2), A = mkUser(3), R = mkUser(4)
const fake = createFake(), db = fake.db
for (const [u, n] of [[P, 'Pro'], [U, null], [A, 'Ali Admin'], [R, 'Rejectee']]) db.profiles.push({ id: u.id, display_name: n, preferred_language: 'en', country_code: null })
db.user_roles.push({ user_id: A.id, role: 'admin' })
const dir = mkdtempSync(join(tmpdir(), 'sh-')), pdf = join(dir, 'licence.pdf'), txt = join(dir, 'notes.txt')
writeFileSync(pdf, '%PDF-1.4 fake'); writeFileSync(txt, 'not allowed')

const ctxs = []
async function who(user, opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.mobile ? { width: 390, height: 844 } : { width: 1100, height: 900 }, isMobile: !!opts.mobile, hasTouch: !!opts.mobile })
  await fake.install(ctx, { user, signedIn: opts.signedIn ?? true })
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) errors.push(m.text()) })
  ctxs.push(ctx); return { ctx, page, errors }
}
const confirm = (page, name) => page.locator('dialog[open]').getByRole('button', { name })
const pub = async (page, path) => { await go(page, path); await page.waitForTimeout(400); return text(page) }
const anon = await who(P, { signedIn: false }), p = await who(P), u = await who(U), a = await who(A), r = await who(R)

section('An empty directory is honest')
{
  const t = await pub(anon.page, '/professional-help')
  ok('says no verified listings yet', /No verified listings yet/.test(t))
  ok('states listing is not an endorsement', /not an endorsement/.test(t))
  ok('has a not-for-emergencies notice', /Not for emergencies/.test(t))
  await go(anon.page, '/professional-help/p/00000000-0000-4000-8000-000000000000', 'main'); await anon.page.waitForSelector("text=couldn't find that listing")
  ok('unknown listing is a clear not-found', true)
}

section('A professional applies')
{
  await go(p.page, '/pro'); await p.page.getByRole('button', { name: 'Create my profile' }).waitFor()
  ok('says nothing is public until verified', /Nothing is public until the team has verified/.test(await text(p.page)))
  await p.page.getByLabel('Name as shown to the public').fill('Dr Ayesha Khan')
  await p.page.getByLabel('Website (optional, https only)').fill('http://insecure.example'); ok('http website blocked in the form', await p.page.getByRole('button', { name: 'Create my profile' }).isDisabled())
  await p.page.getByLabel('Website (optional, https only)').fill('https://ayesha.example.org')
  await p.page.getByLabel('About you').fill('I support students with exam stress.')
  await p.page.getByRole('button', { name: 'Teens' }).click(); await p.page.getByRole('button', { name: 'Urdu', exact: true }).click()
  await p.page.getByLabel('Specialties').fill('exam stress'); await p.page.getByRole('button', { name: 'Add', exact: true }).click()
  await p.page.getByLabel('Cost (optional)').fill('PKR 3000 per session'); await p.page.getByLabel('Contact email (optional, public)').fill('ayesha@example.org')
  await p.page.getByLabel(/People can send me a request/).check()
  await p.page.getByRole('button', { name: 'Create my profile' }).click(); await p.page.waitForSelector('text=Waiting to be checked')
  const row = db.professionals[0]
  ok('created pending and unpublished, owned by the applicant', row.user_id === P.id && row.verification === 'pending' && row.published === false && row.verified_at == null)
  ok('portal says not visible', /Not visible in the directory/.test(await text(p.page)))
  ok('not in the public directory', /No verified listings yet/.test(await pub(anon.page, '/professional-help')))
  // location + evidence
  await p.page.getByLabel('City').fill('Lahore'); await p.page.getByLabel('Online').check(); await p.page.getByRole('button', { name: 'Add place' }).click(); await p.page.waitForSelector('text=Lahore, PK')
  ok('place saved against the professional', db.locations.length === 1 && db.locations[0].professional_id === row.id && db.locations[0].online === true)
  await p.page.getByLabel(/Document \(PDF/).setInputFiles(txt); await p.page.waitForSelector('text=Please choose a PDF, JPG or PNG file.')
  ok('wrong file type is refused before upload', await p.page.getByRole('button', { name: 'Submit evidence' }).isDisabled())
  await p.page.getByLabel(/Document \(PDF/).setInputFiles(pdf); await p.page.getByLabel('Licence or registration number').fill('PK-PSY-4471'); await p.page.getByLabel(/Issued by/).fill('Pakistan Psychological Association')
  await p.page.getByRole('button', { name: 'Submit evidence' }).click(); await p.page.waitForSelector('text=file attached')
  ok('evidence stored with a file path inside the user\'s own folder', db.professional_verifications.length === 1 && db.professional_verifications[0].document_path.startsWith(`${P.id}/`) && db.professional_verifications[0].status === 'pending')
  ok('document was uploaded to the private bucket', fake.calls.uploads.some(x => x.path.includes('/verification-docs/') && x.uid === P.id))
}

section('Verification by an admin')
{
  await go(a.page, '/admin/professionals'); await a.page.waitForSelector('text=Dr Ayesha Khan')
  ok('admin sees the applicant and the evidence', /Professional licence, no\. PK-PSY-4471/.test(await text(a.page)))
  ok('Publish is not offered before approval', (await a.page.getByRole('button', { name: /Publish listing/ }).count()) === 0)
  ok('private document can be opened by admin', (await a.page.getByRole('button', { name: /Open document/ }).count()) === 1)
  await a.page.getByRole('button', { name: /^Approve/ }).click(); await a.page.waitForSelector('text=Publish listing')
  ok('approved: verified date + professional role', db.professionals[0].verification === 'verified' && db.professionals[0].verified_at === iso && db.user_roles.some(x => x.user_id === P.id && x.role === 'professional') && db.professional_verifications[0].status === 'verified')
  ok('still not public until published', /No verified listings yet/.test(await pub(anon.page, '/professional-help')))
  await a.page.getByRole('button', { name: /Publish listing/ }).click(); await a.page.waitForSelector('text=Take offline')
  ok('published', db.professionals[0].published === true)
  // organization through the generic editor, with a place
  await go(a.page, '/admin/content/organizations/new'); await a.page.waitForSelector('#f-name')
  await a.page.fill('#f-name', 'Calm Clinic'); await a.page.fill('#f-description', 'A community mental health clinic.'); await a.page.fill('#f-contact_phone', '042-111-000-000')
  await a.page.getByRole('button', { name: 'Save', exact: true }).click(); await a.page.waitForURL(u => /organizations\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/new'))
  await a.page.getByLabel('City').fill('Karachi'); await a.page.getByRole('button', { name: 'Add place' }).click(); await a.page.waitForSelector('text=Karachi, PK')
  ok('organization saved unpublished with its place', db.organizations[0].published === false && db.locations.some(l => l.organization_id === db.organizations[0].id))
  ok('unpublished organization is not public', !(await pub(anon.page, '/professional-help')).includes('Calm Clinic'))
  await a.page.getByRole('button', { name: 'Verify and publish' }).click(); ok('org verification needs confirmation', await confirm(a.page, 'Publish').isDisabled())
  await a.page.locator('dialog[open] input[type=checkbox]').check(); await confirm(a.page, 'Publish').click(); await a.page.waitForSelector('text=Published.')
  ok('organization verified and published together', db.organizations[0].published && db.organizations[0].verification === 'verified' && db.organizations[0].verified_at === iso)
}

section('The public directory')
{
  const t = await pub(anon.page, '/professional-help')
  ok('professional and organization are listed', t.includes('Dr Ayesha Khan') && t.includes('Calm Clinic'))
  ok('verification wording is precise', t.includes(`Licence or registration checked by Calming Corner on ${iso}`))
  ok('unchecked cost is labelled as such', /reported by the professional, not checked by Calming Corner/.test(t))
  ok('no private evidence leaks', !t.includes('PK-PSY-4471') && !t.includes('Pakistan Psychological'))
  await anon.page.selectOption('#d-k', 'counsellor'); await anon.page.waitForFunction(() => !document.body.innerText.includes('Dr Ayesha Khan'), null, { timeout: 5000 }).catch(() => {}); ok('type filter hides non-matching', !(await text(anon.page)).includes('Dr Ayesha Khan'))
  await anon.page.selectOption('#d-k', ''); await anon.page.fill('#d-city', 'karachi'); await anon.page.waitForTimeout(200)
  ok('city filter: organization stays, professional (Lahore) goes', (await text(anon.page)).includes('Calm Clinic') && !(await text(anon.page)).includes('Dr Ayesha Khan'))
  await anon.page.fill('#d-city', ''); await anon.page.selectOption('#d-m', 'online'); await anon.page.waitForTimeout(200)
  ok('online filter finds the online professional', (await text(anon.page)).includes('Dr Ayesha Khan') && !(await text(anon.page)).includes('Calm Clinic'))
  await anon.page.selectOption('#d-m', ''); await anon.page.getByLabel('Accepts requests through Calming Corner').click(); await anon.page.waitForTimeout(200)
  ok('referral filter keeps only those who accept', (await text(anon.page)).includes('Dr Ayesha Khan') && !(await text(anon.page)).includes('Calm Clinic'))
  await go(anon.page, `/professional-help/p/${db.professionals[0].id}`)
  const d = await text(anon.page)
  ok('detail shows contact + cost + sign-in prompt for requests', d.includes('ayesha@example.org') && d.includes('PKR 3000') && /Sign in/.test(d))
  ok('website link is safe', /noopener/.test(await anon.page.locator('a[href="https://ayesha.example.org"]').getAttribute('rel')))
  await go(anon.page, `/professional-help/o/${db.organizations[0].id}`)
  ok('organization page says requests are not passed on', /does not pass messages to organizations/.test(await text(anon.page)))
}

section('A referral request')
{
  await go(u.page, `/professional-help/p/${db.professionals[0].id}`); await u.page.getByRole('button', { name: 'Send request' }).waitFor()
  ok('cannot send without consent', await u.page.getByRole('button', { name: 'Send request' }).isDisabled())
  ok('consent text names who sees the message', /They won't see your journal, mood/.test(await text(u.page)))
  await u.page.getByLabel(/What would you like them to know/).fill('I am struggling with exam anxiety.'); await u.page.getByLabel(/I agree that Calming Corner shares this message/).check()
  await u.page.getByRole('button', { name: 'Send request' }).click(); await u.page.waitForSelector('text=Your request was sent')
  ok('stored with consent', db.referral_requests.length === 1 && db.referral_requests[0].consent_to_share === true && db.referral_requests[0].user_id === U.id)
  await go(u.page, '/referrals'); await u.page.waitForSelector('text=Waiting for a reply')
  ok('patient sees it as waiting', (await text(u.page)).includes('Dr Ayesha Khan'))
  await go(p.page, '/pro'); await p.page.waitForSelector('text=exam anxiety')
  const pt = await text(p.page)
  ok('professional sees the message but not who sent it', pt.includes('I am struggling with exam anxiety.') && !pt.includes(U.id) && !pt.includes(U.email))
  await p.page.getByRole('button', { name: /^Accept/ }).click(); await p.page.waitForSelector('text=Accepted: they are happy')
  ok('accepted', db.referral_requests[0].status === 'accepted')
  await go(u.page, '/referrals'); await u.page.waitForSelector('text=Accepted: they are happy to hear from you')
  ok('patient is pointed to the listing for contact details, none are shared', /doesn't share your contact details/.test(await text(u.page)) && (await u.page.locator(`a[href="/professional-help/p/${db.professionals[0].id}"]`).count()) === 1)
  await p.page.getByRole('button', { name: 'Mark completed' }).click(); await p.page.waitForSelector('text=Completed')
  ok('completed', db.referral_requests[0].status === 'completed')
}

section('Editing a public listing triggers re-review')
{
  await go(p.page, '/pro'); await p.page.waitForSelector('text=Editing a public profile')
  await p.page.getByLabel('About you').fill('I now claim to cure everything.'); await p.page.getByRole('button', { name: 'Save changes' }).click(); await p.page.waitForSelector('text=Saved.')
  ok('listing went offline and cost check was reset', db.professionals[0].published === false && db.professionals[0].verification === 'verified' && db.professionals[0].cost_verified === false)
  ok('no longer in the public directory', !(await pub(anon.page, '/professional-help')).includes('Dr Ayesha Khan'))
  ok('professional is told', /Not visible in the directory/.test(await text(p.page)))
  await go(a.page, '/professional-help'); await a.page.waitForTimeout(400)
  ok('even an admin does not see unpublished listings on public pages', !(await text(a.page)).includes('Dr Ayesha Khan'))
  await go(a.page, '/admin/professionals'); await a.page.waitForSelector('text=Dr Ayesha Khan'); await a.page.getByRole('button', { name: /Publish listing/ }).click(); await a.page.waitForSelector('text=Take offline')
  ok('admin re-publishes after review', (await pub(anon.page, '/professional-help')).includes('Dr Ayesha Khan'))
  await a.page.getByRole('button', { name: /Mark cost as checked/ }).click(); await a.page.waitForSelector('text=Cost no longer verified')
  ok('cost marked as checked by admin', db.professionals[0].cost_verified === true && db.professionals[0].published === true)
  ok('public page now shows the cost without the warning', !/not checked by Calming Corner/.test(await pub(anon.page, '/professional-help')))
  await go(p.page, '/pro'); await p.page.getByLabel(/People can send me a request/).uncheck(); await p.page.getByRole('button', { name: 'Save changes' }).click(); await p.page.waitForSelector('text=Saved.')
  ok('changing "accepts requests" does not take the listing offline', db.professionals[0].published === true && db.professionals[0].accepts_referrals === false)
  await go(p.page, '/pro'); await p.page.getByLabel(/People can send me a request/).check(); await p.page.getByRole('button', { name: 'Save changes' }).click(); await p.page.waitForSelector('text=Saved.')
}

section('Rejection')
{
  await go(r.page, '/pro'); await r.page.getByLabel('Name as shown to the public').fill('Someone Unverifiable'); await r.page.getByRole('button', { name: 'Create my profile' }).click(); await r.page.waitForSelector('text=Waiting to be checked')
  await go(a.page, '/admin/professionals'); await a.page.waitForSelector('text=Someone Unverifiable')
  await a.page.getByRole('button', { name: /^Reject/ }).click(); ok('rejecting needs a reason', await confirm(a.page, 'Reject').isDisabled())
  await a.page.locator('dialog[open] textarea').fill('No matching registration found.'); await confirm(a.page, 'Reject').click(); await a.page.waitForFunction(() => document.body.innerText.includes('rejected'))
  ok('rejected and not public', db.professionals[1].verification === 'rejected' && db.professionals[1].published === false)
  await go(r.page, '/pro'); await r.page.waitForSelector('text=Not verified'); ok('applicant is told plainly', /could not verify this profile/.test(await text(r.page)))
}

section('Accessibility (axe WCAG 2.1 AA) and mobile')
for (const mobile of [false, true]) {
  const pid = db.professionals[0].id, oid = db.organizations[0].id
  const cases = [[P, ['/professional-help', `/professional-help/p/${pid}`, `/professional-help/o/${oid}`, '/pro']], [U, ['/referrals']], [A, ['/admin/professionals', '/admin/content/organizations/new']]]
  for (const [user, paths] of cases) { const w = await who(user, { mobile }); for (const path of paths) await check(w.page, path, mobile) }
}
async function check(page, path, mobile) {
  await go(page, path, 'h1'); await page.waitForTimeout(700)
  await page.addScriptTag({ path: axePath })
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }))
  const bad = res.violations.filter(v => ['serious', 'critical'].includes(v.impact))
  const nm = path.replace(/[0-9a-f-]{36}/, ':id')
  ok(`axe ${mobile ? 'mobile ' : ''}${nm}`, bad.length === 0, bad.map(v => `${v.id}(${v.nodes.length}): ${v.nodes[0].html.slice(0, 100)}`).join(' | '))
  if (mobile) {
    const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
    ok(`no horizontal scroll ${nm}`, sw <= iw + 1, `${sw} > ${iw}`)
    const small = await page.evaluate(() => [...document.querySelectorAll('a,button,select,input:not([type=checkbox]):not([type=radio]):not([type=file]),summary')].filter(e => {
      const inline = e.tagName === 'A' && e.parentElement && [...e.parentElement.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (inline || e.closest('.sr-only') || e.closest('svg')) return false
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height < 40
    }).map(e => (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 30)))
    ok(`touch targets >= 40px ${nm}`, small.length === 0, small.join(', '))
  }
}
const errs = [anon, p, u, a, r].flatMap(x => x.errors)
ok('no page errors in any session', errs.length === 0, errs.slice(0, 3).join(' | '))
for (const c of ctxs) await c.close().catch(() => {})
await browser.close(); await server.close()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
