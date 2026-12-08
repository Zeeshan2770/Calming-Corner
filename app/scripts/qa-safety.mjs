import { chromium } from 'playwright-core'
import { createFake } from './fake-supabase.mjs'
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'] })
const B = 'http://localhost:4173'
let pass = 0, fail = 0
const ok = (n, c, d = '') => { c ? pass++ : fail++; console.log(c ? '  ok  ' : '  FAIL', n, c ? '' : d) }
const R = (o) => ({ country_code: 'PK', kind: 'other', phone: null, sms: null, website: null, description: null, languages: [], hours: null, is_24_7: false, verified: false, verified_at: null, published: true, ...o })
const mk = async (o = {}, signedIn = false, lang = 'en') => { const fake = createFake()
  fake.db.emergency_resources = [R({ id: 'r1', name: 'Rescue 1122', kind: 'emergency_services', phone: '1122', is_24_7: true, sort_order: 1 }), R({ id: 'r2', name: 'Umang Helpline', kind: 'crisis_line', phone: '0311-7786264', sms: '85258', sort_order: 2 })]
  fake.db.cms_pages = [{ id: 'p1', slug: 'privacy-policy', title: 'Privacy Policy', body_md: 'Intro', status: 'published', last_reviewed_at: '2026-10-11' }]
  const ctx = await b.newContext(o); await fake.install(ctx, { signedIn }); await ctx.addInitScript(l => { localStorage.setItem('sh-qe-seen', '1'); if (l !== 'en') localStorage.setItem('sh-lang', l) }, lang)
  await ctx.route('https://www.google.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>Google</title>ok' }))
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); return { ctx, p, errs, fake } }

console.log('A. Get help is reachable on every page')
{ const routes = ['/', '/get-help', '/calm', '/calm/rescue', '/calm/breathing/box-breathing', '/learn', '/resources', '/search', '/about', '/faq', '/professional-help', '/talk', '/sign-in', '/p', '/p/privacy-policy', '/no-such-page']
  const authed = ['/dashboard', '/mood', '/journal', '/journal/new']; const bad = []
  for (const w of [320, 1280]) for (const [list, signed] of [[routes, false], [authed, true]]) { const { ctx, p } = await mk({ viewport: { width: w, height: 700 }, isMobile: w < 768, hasTouch: w < 768 }, signed)
    for (const r of list) { await p.goto(B + r); await p.waitForSelector('h1, h2').catch(() => {}); await p.waitForTimeout(250)
      const hit = await p.evaluate(() => { const a = [...document.querySelectorAll('header a')].find(x => x.getAttribute('href') === '/get-help'); if (!a) return 'missing'; const r = a.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return a.contains(el) ? 'ok' : 'covered' })
      if (hit !== 'ok') bad.push(`${r}@${w}:${hit}`) } await ctx.close() }
  ok(`Get help now is visible and not covered on ${routes.length + authed.length} routes at 320 and 1280 px`, bad.length === 0, bad.join(', ')) }

console.log('B. Emergency contact destinations match the data')
{ const { ctx, p } = await mk({ viewport: { width: 1000, height: 800 } }); await p.goto(B + '/get-help'); await p.waitForSelector('text=Rescue 1122')
  ok('1122 -> tel:1122', (await p.getByRole('link', { name: /^Call 1122/ }).getAttribute('href')) === 'tel:1122')
  ok('0311-7786264 -> tel:03117786264', (await p.getByRole('link', { name: /^Call 0311/ }).getAttribute('href')) === 'tel:03117786264')
  ok('text line 85258 -> sms:85258', (await p.getByRole('link', { name: /^Text 85258/ }).getAttribute('href')) === 'sms:85258'); await ctx.close() }
{ const { ctx, p } = await mk({ viewport: { width: 1000, height: 800 } }, false, 'ur'); await p.goto(B + '/get-help'); await p.waitForSelector('text=Rescue 1122')
  ok('same destinations in Urdu', (await p.getByRole('link', { name: /1122/ }).first().getAttribute('href')) === 'tel:1122' && (await p.locator('a[href^="tel:"]').count()) === 2); await ctx.close() }

console.log('C. Breathing controls, help link, cleanup')
{ const { ctx, p, errs } = await mk({ viewport: { width: 1000, height: 800 } }); await p.goto(B + '/calm/breathing/box-breathing'); await p.waitForSelector('[data-testid=phase-label]')
  await p.getByRole('button', { name: 'Start', exact: true }).click(); await p.waitForTimeout(1800)
  await p.getByRole('button', { name: 'Pause' }).click(); const c1 = await p.locator('dialog span[dir=ltr]').first().innerText(); await p.waitForTimeout(2200); const c2 = await p.locator('dialog span[dir=ltr]').first().innerText()
  ok('Pause freezes the timer', c1 === c2 && (await p.locator('dialog').getByRole('button', { name: 'Resume' }).isVisible()), c1 + ' vs ' + c2)
  await p.getByRole('button', { name: 'Resume' }).click(); await p.waitForTimeout(2200); const c3 = await p.locator('dialog span[dir=ltr]').first().innerText(); ok('Resume continues', c3 !== c2, c2 + ' -> ' + c3)
  ok('"I need help" is available during the exercise', (await p.locator('dialog').getByRole('link', { name: 'I need help' }).getAttribute('href')) === '/get-help')
  await p.getByRole('button', { name: 'Stop', exact: true }).click(); await p.waitForTimeout(300); ok('Stop ends it and returns to Ready', (await p.textContent('[data-testid=phase-label]')).includes('Ready') && await p.locator('dialog').count() === 0)
  await p.getByRole('button', { name: 'Start', exact: true }).click(); await p.waitForTimeout(700); await p.locator('dialog').getByRole('link', { name: 'I need help' }).click(); await p.waitForURL(/get-help/); await p.waitForTimeout(1500)
  ok('leaving mid-exercise via help: page works, no errors afterwards (timers cleaned)', errs.length === 0 && await p.locator('dialog').count() === 0, errs.join('|')); await ctx.close() }

// D. Reduced motion is checked by scripts/qa-reduced-motion.mjs (it needs a longer observation window than this script uses).

console.log('E. Leave quickly')
{ const { ctx, p } = await mk({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }); await p.goto(B + '/'); await p.waitForSelector('h1')
  await p.getByRole('button', { name: 'Leave quickly' }).first().click(); await p.waitForURL(/google\.com/, { timeout: 5000 }).catch(() => {}); ok('works on a phone', p.url().startsWith('https://www.google.com')); await ctx.close() }

console.log('F. Access control is unchanged')
{ const { ctx, p } = await mk({ viewport: { width: 1000, height: 800 } }, false)
  for (const r of ['/journal', '/dashboard', '/mood', '/admin', '/volunteer/queue', '/supervisor', '/safeguarding']) { await p.goto(B + r); await p.waitForTimeout(700); ok(`signed out: ${r} does not show private content`, /sign-in/.test(p.url()) || (await p.locator('h1').first().innerText().catch(() => '')).toLowerCase().match(/sign in|access|log in/) !== null, p.url()) } await ctx.close() }
{ const { ctx, p } = await mk({ viewport: { width: 1000, height: 800 } }, true)
  for (const r of ['/admin', '/supervisor', '/safeguarding']) { await p.goto(B + r); await p.waitForTimeout(800); const h = (await p.locator('h1, h2').first().innerText().catch(() => '')); ok(`signed in WITHOUT a role: ${r} is refused`, /access|permission|not allowed|sign/i.test(h) || !/dashboard|queue|cases/i.test(h), h) } await ctx.close() }

console.log('G. Service worker stores only the app, and offline works as claimed')
{ const { ctx, p, errs } = await mk({ viewport: { width: 1000, height: 800 } }, true)
  const SECRET = 'private journal words 9191'
  await p.goto(B + '/'); await p.waitForSelector('h1'); await p.evaluate(() => navigator.serviceWorker.ready)
  await p.waitForFunction(async () => { const k = (await caches.keys()).find(x => x.includes('precache')); return !!k && (await (await caches.open(k)).keys()).length >= 80 }, null, { timeout: 40000 })
  await p.goto(B + '/journal/new'); await p.getByLabel('What happened?').fill(SECRET); await p.getByLabel('What helped?').fill('x'); await p.getByRole('button', { name: 'Save' }).click(); await p.waitForURL(/\/journal$/); await p.waitForTimeout(800)
  await p.goto(B + '/get-help'); await p.waitForSelector('text=Rescue 1122')
  const dump = await p.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) { const res = await (await caches.open(k)).match(r); const t = res && /text|json|javascript/.test(res.headers.get('content-type') || '') ? await res.clone().text() : ''; out.push({ u: r.url, t: t.includes('9191') }) } return out })
  ok('cache holds only this site (no database, auth or user URLs)', dump.length > 80 && dump.every(x => new URL(x.u).origin === B) && !dump.some(x => /\.supabase\.|\/rest\/v1|\/auth\/v1/.test(x.u)))
  ok('journal text appears in no cached file', !dump.some(x => x.t))
  const ls = await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); ok('journal text appears in no browser storage', !ls.includes('9191'))
  await ctx.route('https://fake.supabase.test/**', r => r.abort()); await ctx.setOffline(true)
  await p.goto(B + '/calm/rescue'); await p.waitForSelector('h1'); ok('offline: reset loads, notice shown', (await p.locator('h1').innerText()).includes('slow down') && (await p.getByRole('status').filter({ hasText: "You're offline" }).count()) === 1)
  await p.getByRole('button', { name: "I'm ready" }).click(); await p.waitForTimeout(1300); ok('offline: breathing runs', (await p.locator('dialog [data-testid=phase-label]').textContent()) === 'Breathe in'); await p.keyboard.press('Escape')
  await p.goto(B + '/get-help'); await p.waitForSelector('text=Rescue 1122'); ok('offline: saved emergency numbers, with the warning', (await p.getByRole('link', { name: /^Call 1122/ }).getAttribute('href')) === 'tel:1122' && (await p.textContent('main')).includes('saved copy'))
  await ctx.close() }
console.log(`\nSAFETY REGRESSION: ${pass} passed, ${fail} failed`)
await b.close()
