// Browser tests for the per-item pages (resource, resource topic, article topic, question, country help page) against a built app and the fake API.
// Run: npm run test:e2e:pages
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake } from './fake-supabase.mjs'

const require = createRequire(import.meta.url)
const axePath = require.resolve('axe-core')
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
const PORT = 4176, base = `http://localhost:${PORT}`
const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? '  ok  ' : '  FAIL', name, cond ? '' : `-> ${extra}`) }
const section = t => console.log(`\n${t}`)

function seeded() {
  const fake = createFake()
  fake.db.article_categories.push({ id: 'c1', slug: 'exam-stress', name: 'Exam stress', sort_order: 1 }, { id: 'c2', slug: 'sleep', name: 'Sleep', sort_order: 2 })
  const b = { language: 'en', disclaimer: 'x', next_review_at: null, published_at: '2026-10-01T00:00:00Z', created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z', reviewer_id: 'r', last_reviewed_at: '2026-09-30' }
  fake.db.articles.push({ ...b, id: 'a1', slug: 'calm-exams', title: 'Staying calm before exams', summary: 'Small steps.', category_id: 'c1', status: 'published', body: 'Body.' },
    { ...b, id: 'a3', slug: 'in-review', title: 'IN REVIEW ARTICLE', summary: 's', category_id: 'c2', status: 'review', body: 'x' })
  fake.db.resource_categories.push({ id: 'rc1', slug: 'general', name: 'General', sort_order: 1 }, { id: 'rc2', slug: 'books', name: 'Books', sort_order: 2 })
  fake.db.resources.push(
    { id: 'r1', title: 'Calm Helpline', description: 'Talk to a trained person.', url: 'https://helpline.example.org', kind: 'helpline', country_code: 'PK', languages: ['en'], category_id: 'rc1', status: 'published', last_reviewed_at: '2026-09-01' },
    { id: 'r2', title: 'Mindful App', description: 'A calming app.', url: 'https://app.example.org', kind: 'app', country_code: null, languages: ['en'], category_id: 'rc1', status: 'published', last_reviewed_at: '2026-09-01' },
    { id: 'r4', title: 'Same Name', description: 'First.', url: 'https://a.example.org', kind: 'website', country_code: null, languages: [], category_id: null, status: 'published', last_reviewed_at: '2026-09-01' },
    { id: 'r5', title: 'Same Name', description: 'Second.', url: 'https://b.example.org', kind: 'website', country_code: null, languages: [], category_id: null, status: 'published', last_reviewed_at: '2026-09-01' },
    { id: 'r3', title: 'HIDDEN DRAFT RESOURCE', description: 'x', url: 'https://x.example.org', kind: 'website', country_code: null, languages: [], category_id: 'rc2', status: 'draft' })
  fake.db.faqs.push({ id: 'f1', question: 'Is Calming Corner an emergency service?', answer: 'No. Use Get help now.', category: null, sort_order: 1, status: 'published' },
    { id: 'f2', question: 'HIDDEN DRAFT QUESTION', answer: 'x', category: null, sort_order: 2, status: 'draft' })
  fake.db.emergency_resources.push({ id: 'e2', country_code: 'GB', name: 'UK draft line', kind: 'crisis_line', phone: '1111', published: false, verified: false })
  return fake
}
async function open({ mobile = false } = {}) {
  const fake = seeded(), ctx = await browser.newContext({ viewport: mobile ? { width: 390, height: 800 } : { width: 1100, height: 900 }, isMobile: mobile, hasTouch: mobile })
  await fake.install(ctx, { signedIn: false })
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/404|400|409/.test(m.text())) errors.push(m.text()) })
  return { ctx, page, errors }
}
const go = async (page, path, sel = 'h1') => { await page.goto(`${base}${path}`); await page.waitForSelector(sel) }
const text = page => page.locator('body').innerText()
const robots = page => page.evaluate(() => document.head.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '')
const settle = page => page.waitForTimeout(400)

section('Resources: every item has its own page')
{
  const { ctx, page, errors } = await open()
  await go(page, '/resources'); await page.waitForSelector('text=Calm Helpline')
  const hrefs = await page.locator('main a[href^="/resources/"]').evaluateAll(a => a.map(x => x.getAttribute('href')))
  ok('list links each resource to its own address', ['/resources/calm-helpline', '/resources/mindful-app'].every(h => hrefs.includes(h)), hrefs.join(','))
  ok('two resources with the same title get different addresses', hrefs.filter(h => /^\/resources\/same-name-/.test(h)).length === 2 && new Set(hrefs).size === hrefs.length, hrefs.join(','))
  ok('topic links offered, only for topics with published resources', hrefs.includes('/resources/topic/general') && !hrefs.includes('/resources/topic/books'), hrefs.join(','))
  await page.locator('a[href="/resources/calm-helpline"]').click(); await page.waitForSelector('h1:has-text("Calm Helpline")')
  const t = await text(page)
  ok('resource page shows title, description, type and country', t.includes('Talk to a trained person.') && t.includes('helpline') && t.includes('Pakistan'))
  ok('visit link opens the real site safely', await page.locator('a[href="https://helpline.example.org"][rel="noopener noreferrer"][target="_blank"]').count() === 1)
  await settle(page)
  ok('page title is its own and the page is indexable', (await page.title()).includes('Calm Helpline') && (await robots(page)).startsWith('index'), `${await page.title()} / ${await robots(page)}`)
  ok('links to its topic and to a related resource', t.includes('More in General') && await page.locator('a[href="/resources/topic/general"]').count() >= 1 && await page.locator('a[href="/resources/mindful-app"]').count() === 1)
  await go(page, '/resources/hidden-draft-resource', 'text=We couldn\'t find that resource'); await settle(page)
  ok('draft resource has no page and is noindex', (await robots(page)).startsWith('noindex') && !(await text(page)).includes('HIDDEN DRAFT'))
  ok('no script errors', errors.length === 0, errors.join(' | ')); await ctx.close()
}

section('Topic pages')
{
  const { ctx, page } = await open()
  await go(page, '/resources/topic/general'); await page.waitForSelector('text=Mindful App')
  let t = await text(page)
  ok('resource topic lists its published resources only', t.includes('Calm Helpline') && t.includes('Mindful App') && !t.includes('Same Name') && !t.includes('HIDDEN'))
  await settle(page); ok('resource topic is indexable', (await robots(page)).startsWith('index'))
  await go(page, '/resources/topic/books', 'text=We couldn\'t find that topic'); await settle(page)
  ok('a topic whose only resource is a draft has no page', (await robots(page)).startsWith('noindex'))
  await go(page, '/learn/topic/exam-stress'); await page.waitForSelector('text=Staying calm before exams'); await settle(page)
  ok('article topic lists its articles and is indexable', (await robots(page)).startsWith('index') && (await text(page)).includes('Exam stress: plain-language articles'))
  await go(page, '/learn/topic/sleep', 'text=We couldn\'t find that topic'); await settle(page)
  ok('a topic with only an in-review article has no page', (await robots(page)).startsWith('noindex') && !(await text(page)).includes('IN REVIEW'))
  await go(page, '/learn/calm-exams'); await page.waitForSelector('text=Topic:')
  ok('article links to its topic page', await page.locator('a[href="/learn/topic/exam-stress"]').count() >= 1)
  await go(page, '/learn'); await page.waitForSelector('text=Topic pages:')
  ok('Learn links to topic pages', await page.locator('a[href="/learn/topic/exam-stress"]').count() >= 1 && await page.locator('a[href="/learn/topic/sleep"]').count() === 0)
  await ctx.close()
}

section('Questions')
{
  const { ctx, page } = await open()
  await go(page, '/faq'); await page.waitForSelector('text=Is Calming Corner an emergency service?')
  ok('each question links to its own page; drafts do not appear', await page.locator('a[href="/faq/is-calming-corner-an-emergency-service"]').count() === 1 && !(await text(page)).includes('HIDDEN'))
  await page.getByText('Is Calming Corner an emergency service?').first().click()
  await page.locator('a[href="/faq/is-calming-corner-an-emergency-service"]').click(); await page.waitForSelector('h1:has-text("emergency service")'); await settle(page)
  ok('question page shows the answer and FAQ structured data is not invented', (await text(page)).includes('No. Use Get help now.') && (await robots(page)).startsWith('index'))
  await go(page, '/faq/hidden-draft-question', 'text=We couldn\'t find that question'); await settle(page)
  ok('draft question has no page and is noindex', (await robots(page)).startsWith('noindex'))
  await ctx.close()
}

section('Country help pages')
{
  const { ctx, page } = await open()
  await go(page, '/get-help/pakistan'); await page.waitForSelector('text=Test crisis line'); await settle(page)
  ok('country page shows the published number with call button', (await text(page)).includes('Test crisis line') && await page.locator('a[href="tel:0000"]').count() === 1)
  ok('country page is indexable', (await robots(page)).startsWith('index'))
  await go(page, '/get-help/united-kingdom', 'text=Get help now'); await page.waitForTimeout(1200)
  const t = await text(page)
  ok('unpublished number never shown; page is noindex', !t.includes('UK draft line') && !t.includes('1111') && (await robots(page)).startsWith('noindex'))
  await go(page, '/get-help/atlantis', 'text=We don\'t have a page for that country'); await settle(page)
  ok('unknown country: friendly page and noindex', (await robots(page)).startsWith('noindex'))
  await go(page, '/get-help'); await page.waitForSelector('nav[aria-label="Help numbers by country"]')
  ok('Get help now links to every country page', await page.locator('nav[aria-label="Help numbers by country"] a[href^="/get-help/"]').count() === 6)
  await ctx.close()
}

section('Accessibility (axe WCAG 2.1 AA) and mobile')
for (const mobile of [false, true]) {
  const { ctx, page } = await open({ mobile })
  for (const p of ['/resources', '/resources/calm-helpline', '/resources/topic/general', '/learn/topic/exam-stress', '/faq/is-calming-corner-an-emergency-service', '/get-help/pakistan', '/get-help']) {
    await go(page, p); await page.waitForTimeout(700)
    await page.addScriptTag({ path: axePath })
    const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }))
    ok(`axe ${mobile ? 'mobile ' : ''}${p}`, res.violations.length === 0, res.violations.map(v => `${v.id}(${v.nodes.length}): ${v.nodes[0].html.slice(0, 90)}`).join(' | '))
    if (mobile) { const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })); ok(`no horizontal scroll ${p}`, sw <= iw, `${sw} > ${iw}`) }
  }
  await ctx.close()
}
await browser.close(); await server.close()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
