// Browser tests for Phase 3 (signed-in area + guidance flows) against a built app and an in-memory fake API.
// Run: npm run test:e2e:wellbeing
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, HOST, USER } from './fake-supabase.mjs'

const require = createRequire(import.meta.url)
const axePath = require.resolve('axe-core')
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const PORT = 4174, base = `http://localhost:${PORT}`

const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? '  ok  ' : '  FAIL', name, cond ? '' : `-> ${extra}`) }
const section = t => console.log(`\n${t}`)
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })()
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

async function open({ signedIn = true, viewport = { width: 1100, height: 900 }, mobile = false, fake = createFake() } = {}) {
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, acceptDownloads: true })
  await fake.install(ctx, { signedIn })
  const page = await ctx.newPage(), errors = [], hosts = new Set()
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('request', r => hosts.add(new URL(r.url()).host))
  return { ctx, page, errors, hosts, fake }
}
const go = async (page, path, sel = 'h1') => { await page.goto(`${base}${path}`); await page.waitForSelector(sel) }
const text = page => page.locator('body').innerText()
const dialogBtn = (page, name) => page.locator('dialog[open]').getByRole('button', { name })

// ------------------------------------------------------------------ guest-facing
section('Signed-out visitors')
{
  const { ctx, page } = await open({ signedIn: false })
  for (const p of ['/mood', '/journal', '/safe-plan', '/trusted-contacts', '/saved', '/settings', '/dashboard', '/journal/new']) {
    await page.goto(`${base}${p}`); await page.waitForURL(/sign-in/, { timeout: 5000 }).catch(() => {})
    ok(`${p} redirects to sign-in`, page.url().includes('/sign-in'), page.url())
  }
  await ctx.close()
}

section('"How are you feeling?" and "I don\'t know what I need" (no login needed)')
{
  const { ctx, page, errors } = await open({ signedIn: false })
  await go(page, '/feeling')
  ok('shows all 11 feelings', (await page.locator('[role=group][aria-label=Feelings] button').count()) === 11)
  await page.getByRole('button', { name: "I'm overwhelmed" }).click()
  ok('overwhelmed -> 2-minute reset suggested', await page.getByRole('link', { name: /2-minute reset/ }).isVisible())
  await page.getByRole('button', { name: 'I need someone to talk to' }).click()
  ok('needs someone -> talk + get help now offered', (await page.getByRole('link', { name: /Talk to someone/ }).isVisible()) && (await page.locator('main a[href="/get-help"]').count()) >= 1)
  const t = await text(page)
  ok('states it is not an assessment', /isn't a test or an assessment/.test(t))
  await go(page, '/not-sure')
  await page.getByRole('button', { name: 'I feel alone' }).click()
  await page.getByRole('button', { name: 'Help me talk to someone' }).click()
  ok('not-sure flow ends with a recommendation', await page.getByRole('heading', { name: /where we'd start/i }).isVisible())
  await page.getByRole('link', { name: /Talk to someone/ }).first().click()
  ok('recommendation links work', page.url().endsWith('/talk'))
  ok('no console errors', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

// ------------------------------------------------------------------ signed-in flows
section('Dashboard overview')
{
  const { ctx, page, errors } = await open({ viewport: { width: 1366, height: 900 } })
  await go(page, '/dashboard')
  ok('signed-in nav shows "Your space"', await page.getByRole('link', { name: 'Your space' }).first().isVisible())
  ok('9 sections, calm and uncluttered', (await page.locator('main ul.grid > li > a').count()) === 9)
  ok('private-space message', /private to you/.test(await text(page)))
  ok('no console errors', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

section('Mood: log, summary, chart, calendar, delete')
{
  const { ctx, page, errors, fake } = await open()
  await go(page, '/mood')
  await page.getByRole('button', { name: 'Save check-in' }).click()
  ok('requires a mood choice', /choose how your mood is/i.test(await text(page)))
  await page.getByRole('button', { name: /4 · Good/ }).click()
  await page.getByRole('group', { name: 'Stress from 1 to 5' }).getByRole('button', { name: /2 · Low/ }).click()
  await page.getByRole('button', { name: 'Calm', exact: true }).click(); await page.getByRole('button', { name: 'Tired', exact: true }).click()
  await page.getByLabel('Date').fill(daysAgo(-2)); await page.getByRole('button', { name: 'Save check-in' }).click()
  ok('future dates are refused', /can not be in the future/.test(await text(page)))
  await page.getByLabel('Date').fill(today); await page.getByRole('button', { name: 'Save check-in' }).click()
  await page.getByText('Saved. Thank you').waitFor()
  ok('saved row has the chosen values', JSON.stringify([fake.db.mood_entries[0]?.mood, fake.db.mood_entries[0]?.stress, fake.db.mood_entries[0]?.emotions]) === JSON.stringify([4, 2, ['Calm', 'Tired']]), JSON.stringify(fake.db.mood_entries))
  ok('row is attached to the signed-in user', fake.db.mood_entries[0]?.user_id === USER.id)
  await page.getByText(/1 entry on 1 day/).first().waitFor()
  ok('summary is descriptive (no score)', /Average mood: Good/.test(await text(page)) && !/score|streak/i.test((await text(page)).replace('no scores or streaks', '')))
  ok('chart is drawn with an accessible name', /Daily average mood over the last 30 days/.test(await page.getAttribute('[data-testid=mood-chart]', 'aria-label')))
  await page.locator('summary', { hasText: 'View as a table' }).click()
  ok('table alternative lists the day', await page.locator('table td', { hasText: 'Good' }).first().isVisible())
  const cell = page.locator('table button[aria-label$=": Good"]')
  ok('calendar marks today with its day number, a word label and 4 dots', (await cell.count()) === 1 && (await cell.locator('span[aria-hidden] span').count()) === 4)
  await cell.click()
  ok('selecting a day lists its entries', /Mood: Good/.test(await text(page)))
  await page.getByRole('button', { name: /Delete entry for/ }).click()
  await dialogBtn(page, 'Cancel').click()
  ok('cancel keeps the entry', fake.db.mood_entries.length === 1)
  await page.getByRole('button', { name: /Delete entry for/ }).click(); await dialogBtn(page, 'Delete').click()
  await page.getByText('No entries this day.').waitFor()
  ok('delete removes the entry', fake.db.mood_entries.length === 0)
  ok('empty chart explains itself kindly', /No entries in this period yet/.test(await text(page)))
  ok('no console errors', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

section('Journal: write, privacy, edit, delete')
{
  const { ctx, page, errors, fake } = await open()
  const SECRET = 'my very private sentence 12345'
  await go(page, '/journal')
  ok('empty state invites the first entry', /Nothing here yet/.test(await text(page)))
  await page.getByRole('link', { name: 'New entry' }).first().click(); await page.waitForSelector('h1')
  await page.getByRole('button', { name: 'Save' }).click()
  ok('empty entry is refused', /at least one box/.test(await text(page)))
  await page.getByLabel('What happened?').fill(SECRET)
  const stored = await page.evaluate(() => JSON.stringify({ l: { ...localStorage }, s: { ...sessionStorage } }))
  ok('typing does NOT save drafts in the browser', !stored.includes('private sentence'))
  await page.getByLabel('What helped?').fill('a walk'); await page.getByRole('button', { name: 'Save' }).click()
  await page.waitForURL(/\/journal$/); await page.waitForFunction(s => document.body.innerText.includes(s), SECRET, { timeout: 10000 })
  ok('entry saved and listed with preview', (await text(page)).includes(SECRET) && fake.db.journal_entries.length === 1)
  ok('entry belongs to the user', fake.db.journal_entries[0].user_id === USER.id)
  ok('still nothing sensitive in browser storage', !(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).includes('private sentence'))
  await page.getByText(SECRET).first().click(); await page.waitForSelector('textarea')
  ok('editing loads the saved text', (await page.getByLabel('What happened?').inputValue()) === SECRET)
  await page.getByLabel('What happened?').fill('edited text'); await page.getByRole('button', { name: 'Save' }).click(); await page.waitForURL(/\/journal$/)
  ok('edit persisted', fake.db.journal_entries[0].what_happened === 'edited text')
  await page.getByText('edited text').first().click(); await page.waitForSelector('textarea')
  await page.getByRole('button', { name: 'Delete entry' }).click(); await dialogBtn(page, 'Delete').click(); await page.waitForURL(/\/journal$/)
  ok('delete removes it', fake.db.journal_entries.length === 0)
  await go(page, '/journal/does-not-exist', 'main')
  ok('unknown entry shows a friendly message', /couldn't find that entry/.test(await text(page)))
  ok('no console errors', errors.filter(e => !/406|Failed to load resource/.test(e)).length === 0, errors.join(' | '))
  await ctx.close()
}

section('Safe plan')
{
  const { ctx, page, errors, fake } = await open()
  await go(page, '/safe-plan')
  ok('explains privacy and that nobody is contacted automatically', /never contacts anyone for you/.test(await text(page)))
  await page.getByLabel('Things that usually help me').fill('a short walk'); await page.keyboard.press('Enter')
  await page.getByLabel('Things that usually help me').fill('A SHORT WALK'); await page.keyboard.press('Enter')
  ok('duplicates are ignored (case-insensitive)', (await page.getByRole('button', { name: /Remove a short walk/i }).count()) === 1)
  await page.getByLabel('Places where I feel safe').fill('the library'); await page.getByRole('button', { name: 'Add' }).nth(2).click()
  await page.getByRole('button', { name: 'A trusted person' }).click()
  await page.getByRole('button', { name: 'Save my plan' }).click(); await page.getByText('Your safe plan is saved.').waitFor()
  ok('saved to the user row', fake.db.safe_plans[0]?.user_id === USER.id && fake.db.safe_plans[0].helps_me.length === 1 && fake.db.safe_plans[0].support_preferences[0] === 'trusted_person', JSON.stringify(fake.db.safe_plans))
  await page.reload(); await page.waitForSelector('h1'); await page.getByText('a short walk').waitFor()
  ok('plan is still there after reload', (await text(page)).includes('the library') && (await page.getByRole('button', { name: 'A trusted person' }).getAttribute('aria-pressed')) === 'true')
  await page.getByRole('button', { name: /Remove a short walk/i }).click(); await page.getByRole('button', { name: 'Save my plan' }).click(); await page.getByText('Your safe plan is saved.').waitFor()
  ok('removing an item saves', fake.db.safe_plans[0].helps_me.length === 0)
  ok('no console errors', errors.filter(e => !/406|Failed to load resource/.test(e)).length === 0, errors.join(' | '))
  await ctx.close()
}

section('Trusted contacts: nothing is ever sent automatically')
{
  const { ctx, page, errors, fake, hosts } = await open()
  await go(page, '/trusted-contacts')
  await page.getByRole('button', { name: 'Add a contact' }).first().click()
  await page.getByLabel('Name', { exact: true }).fill('Sam'); await page.getByRole('button', { name: 'Save contact' }).click()
  ok('needs a phone or email', /phone number or an email/.test(await text(page)))
  await page.getByLabel('Email').fill('not-an-email'); await page.getByRole('button', { name: 'Save contact' }).click()
  ok('bad email is explained', /does not look right/.test(await text(page)))
  await page.getByLabel('Email').fill(''); await page.getByLabel('Phone').fill('+92 300 1234567')
  await page.getByLabel('Who are they to you?').selectOption('friend'); await page.getByRole('button', { name: 'Save contact' }).click()
  await page.getByText('Sam', { exact: true }).waitFor()
  ok('contact saved for the user', fake.db.trusted_contacts[0]?.name === 'Sam' && fake.db.trusted_contacts[0].user_id === USER.id)
  await page.getByRole('button', { name: 'Reach out' }).click()
  const msgBox = page.getByLabel(/Your message/)
  ok('prefilled with a gentle default message', (await msgBox.inputValue()).includes("I don't just want to be alone".replace("don't just", "just don't")) || (await msgBox.inputValue()).length > 20)
  await msgBox.fill('Hi Sam, can we talk tonight?')
  const sms = await page.getByRole('link', { name: 'Open in Messages' }).getAttribute('href')
  ok('sms link uses the cleaned number and the edited message', sms === `sms:+923001234567?body=${encodeURIComponent('Hi Sam, can we talk tonight?')}`, sms)
  ok('call link is a plain tel: link', (await page.getByRole('link', { name: 'Call' }).getAttribute('href')) === 'tel:+923001234567')
  ok('says nothing is sent for you', /never sends anything for you/.test(await text(page)))
  ok('no outbound request was made to send anything', [...hosts].every(h => h === `localhost:${PORT}` || h === 'fake.supabase.test'), [...hosts].join(','))
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Edit Sam' }).click(); await page.getByLabel('Email').fill('sam@example.com'); await page.getByRole('button', { name: 'Save contact' }).click()
  await page.getByText(/sam@example.com/).first().waitFor()
  ok('edit persisted', fake.db.trusted_contacts[0].email === 'sam@example.com')
  await page.getByRole('button', { name: 'Remove Sam' }).click(); await dialogBtn(page, 'Remove').click()
  await page.getByText('No one added yet').first().waitFor()
  ok('remove deletes the contact', fake.db.trusted_contacts.length === 0)
  ok('no console errors', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

section('Saved resources')
{
  const { ctx, page, fake } = await open()
  await go(page, '/saved'); await page.getByText('Nothing saved yet').waitFor()
  ok('honest empty state (nothing saved yet)', /Nothing saved yet/.test(await text(page)) && /Save button/.test(await text(page)))
  fake.db.resources.push({ id: 'r1', title: 'A helpful site', url: 'https://example.org', description: 'desc' })
  fake.db.saved_resources.push({ id: 's1', resource_id: 'r1', article_id: null, created_at: new Date().toISOString() })
  await page.reload(); await page.getByRole('link', { name: 'A helpful site' }).waitFor()
  ok('external links open safely', (await page.getByRole('link', { name: 'A helpful site' }).getAttribute('rel')) === 'noopener noreferrer')
  await page.getByRole('button', { name: /Remove A helpful site/ }).click(); await page.getByText('Nothing saved yet').waitFor()
  ok('unsave works', fake.db.saved_resources.length === 0)
  await ctx.close()
}

section('Settings: profile, notifications, export, delete account')
{
  const { ctx, page, errors, fake } = await open()
  await go(page, '/settings')
  await page.getByLabel(/Name or nickname/).fill('  Aisha  '); await page.getByLabel(/^Country/).selectOption('PK')
  await page.getByLabel('New message alerts').uncheck(); await page.getByLabel('Also send by email').check()
  await page.getByRole('button', { name: 'Save settings' }).click(); await page.getByText('Settings saved.').waitFor()
  ok('profile saved (trimmed)', fake.db.profiles[0].display_name === 'Aisha' && fake.db.profiles[0].country_code === 'PK')
  ok('notification prefs saved', fake.db.notification_preferences[0]?.new_message_alerts === false && fake.db.notification_preferences[0].email_enabled === true && fake.db.notification_preferences[0].user_id === USER.id)
  await page.reload(); await page.waitForSelector('h1')
  ok('settings persist across reload', (await page.getByLabel(/Name or nickname/).inputValue()) === 'Aisha' && !(await page.getByLabel('New message alerts').isChecked()))
  await go(page, '/dashboard'); ok('overview greets by name', /Welcome, Aisha/.test(await text(page)))

  fake.db.mood_entries.push({ id: 'm1', entry_date: today, mood: 3, stress: null, emotions: [], created_at: 'x' })
  fake.db.journal_entries.push({ id: 'j1', entry_date: today, what_happened: 'x', what_helped: null, what_made_harder: null, notes: null, created_at: 'x', updated_at: 'x' })
  await go(page, '/settings')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download my data' }).click()])
  const data = JSON.parse(await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8'))
  ok('export is a JSON copy of the user\'s own data', dl.suggestedFilename() === 'calming-corner-my-data.json' && data.mood_entries.length === 1 && data.journal_entries.length === 1 && 'safe_plan' in data && 'trusted_contacts' in data && data.profile.display_name === 'Aisha')

  await page.getByRole('button', { name: 'Delete my account' }).click()
  ok('delete is disabled until DELETE is typed', await dialogBtn(page, 'Delete everything').isDisabled())
  await page.locator('dialog[open]').getByLabel(/Type DELETE/).fill('delete'); ok('lowercase does not unlock it', await dialogBtn(page, 'Delete everything').isDisabled())
  fake.flags.deleteError = 'last_super_admin'
  await page.locator('dialog[open]').getByLabel(/Type DELETE/).fill('DELETE'); await dialogBtn(page, 'Delete everything').click()
  await page.getByText(/only super admin/).waitFor()
  ok('blocked deletion explains why, account kept', fake.calls.functions.length === 1 && page.url().includes('/settings'))
  fake.flags.deleteError = null; await dialogBtn(page, 'Delete everything').click(); await page.waitForURL(`${base}/`)
  ok('confirmed deletion calls the function with the confirmation and signs out', JSON.stringify(fake.calls.functions[1].body) === '{"confirm":"DELETE"}' && (await page.evaluate(() => localStorage.getItem('sb-fake-auth-token'))) === null)
  ok('no console errors', errors.filter(e => !/409|Failed to load resource/.test(e)).length === 0, errors.join(' | '))
  await ctx.close()
}

// ------------------------------------------------------------------ accessibility + mobile on every page with real data
section('Automated accessibility (axe, WCAG 2.1 A/AA) + 390px mobile on populated pages')
{
  const fake = createFake()
  for (let i = 0; i < 12; i++) fake.db.mood_entries.push({ id: 'm' + i, entry_date: daysAgo(i * 2), mood: 1 + (i % 5), stress: 1 + (i % 4), emotions: ['Calm', 'Tired'], created_at: String(i) })
  fake.db.journal_entries.push({ id: 'j1', entry_date: today, what_happened: 'A day', what_helped: 'Tea', what_made_harder: null, notes: null, created_at: 'x', updated_at: 'x' })
  fake.db.safe_plans.push({ user_id: USER.id, helps_me: ['walk'], makes_harder: ['noise'], safe_places: ['room'], support_preferences: ['text'], created_at: 'x', updated_at: 'x' })
  fake.db.trusted_contacts.push({ id: 'c1', name: 'Sam', relationship: 'friend', phone: '123', email: null, notes: null, message_template: 'hi' })
  fake.db.resources.push({ id: 'r1', title: 'A helpful site', url: 'https://example.org', description: 'desc' })
  fake.db.saved_resources.push({ id: 's1', resource_id: 'r1', article_id: null, created_at: 'x' })
  const pages = ['/dashboard', '/mood', '/journal', '/journal/new', '/journal/j1', '/safe-plan', '/trusted-contacts', '/saved', '/settings', '/feeling', '/not-sure']
  for (const mobile of [false, true]) {
    const { ctx, page } = await open({ fake, mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1100, height: 900 } })
    for (const p of pages) {
      await go(page, p, 'h1'); await page.waitForTimeout(500)
      if (p === '/mood') { await page.locator('table button:not([disabled])').nth(2).click().catch(() => {}) }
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
    await ctx.close()
  }
}

await browser.close(); await server.close()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
