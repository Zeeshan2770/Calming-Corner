// Browser tests for Phase 4 (content library, search, saving, admin editor) against a built app and the fake API.
// Run: npm run test:e2e:content   (the fake API does NOT enforce RLS; test:db and the schema test do)
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, USER } from './fake-supabase.mjs'

const require = createRequire(import.meta.url)
const axePath = require.resolve('axe-core')
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const PORT = 4175, base = `http://localhost:${PORT}`
const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? '  ok  ' : '  FAIL', name, cond ? '' : `-> ${extra}`) }
const section = t => console.log(`\n${t}`)
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })()
const iso = new Date().toISOString().slice(0, 10)

function seeded({ admin = false } = {}) {
  const fake = createFake()
  const cat = { id: 'c1', slug: 'exam-stress', name: 'Exam stress', sort_order: 1 }
  fake.db.article_categories.push(cat, { id: 'c2', slug: 'sleep', name: 'Sleep', sort_order: 2 })
  const base = { language: 'en', disclaimer: 'Education is not diagnosis or treatment.', next_review_at: null, published_at: '2026-10-01T00:00:00Z', created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' }
  fake.db.articles.push(
    { ...base, id: 'a1', slug: 'calm-exams', title: 'Staying calm before exams', summary: 'Small steps for exam stress.', category_id: 'c1', status: 'published', reviewer_id: 'r', last_reviewed_at: '2026-09-30',
      body: '## Small steps\n\n- Take a break\n- Drink water\n\nRead [help now](/get-help) or [bad](javascript:alert(1)) or [odd](http://insecure.example) or [ok](https://example.org).\n\n<script>window.__xss=1</script><img src=x onerror="window.__xss=1">\n\n**Bold** text.' },
    { ...base, id: 'a2', slug: 'secret-draft', title: 'UNREVIEWED DRAFT ARTICLE', summary: 'stress draft', category_id: 'c1', status: 'draft', body: 'draft body' },
    { ...base, id: 'a3', slug: 'in-review', title: 'IN REVIEW ARTICLE', summary: 'stress review', category_id: 'c2', status: 'review', body: 'review body' })
  fake.db.resource_categories.push({ id: 'rc1', slug: 'general', name: 'General', sort_order: 1 })
  fake.db.resources.push(
    { id: 'r1', title: 'Calm Helpline', description: 'Talk to a trained person.', url: 'https://helpline.example.org', kind: 'helpline', country_code: 'PK', languages: ['en'], category_id: 'rc1', status: 'published', last_reviewed_at: '2026-09-01' },
    { id: 'r2', title: 'Mindful App', description: 'A calming app.', url: 'https://app.example.org', kind: 'app', country_code: null, languages: ['en'], category_id: 'rc1', status: 'published', last_reviewed_at: '2026-09-01' },
    { id: 'r3', title: 'HIDDEN DRAFT RESOURCE', description: 'x', url: 'https://x.example.org', kind: 'website', country_code: null, languages: [], category_id: 'rc1', status: 'draft' })
  fake.db.faqs.push({ id: 'f1', question: 'Is Calming Corner an emergency service?', answer: 'No. Use Get help now.', category: null, sort_order: 1, status: 'published' },
    { id: 'f2', question: 'HIDDEN DRAFT QUESTION', answer: 'x', category: null, sort_order: 2, status: 'draft' })
  if (admin) fake.db.user_roles.push({ user_id: USER.id, role: 'admin' })
  return fake
}
async function open({ signedIn = true, viewport = { width: 1100, height: 900 }, mobile = false, fake = seeded() } = {}) {
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile })
  await fake.install(ctx, { signedIn })
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/404|400|409/.test(m.text())) errors.push(m.text()) })
  return { ctx, page, errors, fake }
}
const go = async (page, path, sel = 'h1') => { await page.goto(`${base}${path}`); await page.waitForSelector(sel) }
const text = page => page.locator('body').innerText()

section('Public library shows only published content')
{
  const { ctx, page, errors } = await open({ signedIn: false })
  await go(page, '/learn'); await page.waitForSelector('text=Staying calm before exams')
  let t = await text(page)
  ok('published article listed', t.includes('Staying calm before exams'))
  ok('draft article NOT listed', !t.includes('UNREVIEWED DRAFT ARTICLE'))
  ok('in-review article NOT listed', !t.includes('IN REVIEW ARTICLE'))
  ok('shows reviewed date', /Reviewed (2026-09-30|30 Sep 2026|Sep 30, 2026)/.test(t))
  await page.getByRole('button', { name: 'Exam stress' }).click()
  ok('topic filter pressed', (await page.getByRole('button', { name: /Exam stress/ }).getAttribute('aria-pressed')) === 'true')
  ok('only topics with published articles offered', (await page.getByRole('button', { name: /^Sleep/ }).count()) === 0)
  await go(page, '/learn/secret-draft', 'main')
  await page.waitForSelector('text=couldn\'t find that article')
  ok('direct URL of a draft is not served', !(await text(page)).includes('draft body'))
  await go(page, '/learn/calm-exams')
  t = await text(page)
  ok('article body renders', t.includes('Take a break') && t.includes('Bold'))
  ok('disclaimer visible', t.includes('Education is not diagnosis or treatment'))
  ok('get-help link present', (await page.locator('article a[href="/get-help"]').count()) >= 1)
  ok('script/img markup is shown as text, never executed', (await page.evaluate(() => window.__xss)) === undefined && (await page.locator('article script, article img').count()) === 0)
  ok('javascript: link is not a link', (await page.locator('article a[href^="javascript"]').count()) === 0)
  ok('http link is not a link', (await page.locator('article a[href^="http://"]').count()) === 0)
  const ext = page.locator('article a[href="https://example.org"]')
  ok('https link opens safely', (await ext.count()) === 1 && /noopener/.test(await ext.getAttribute('rel') ?? ''))
  ok('signed out: save asks to sign in', await page.getByRole('link', { name: 'Sign in to save' }).isVisible())
  ok('no page errors', errors.length === 0, errors.join('|'))
  await ctx.close()
}

section('Resources, FAQ, search')
{
  const { ctx, page, fake } = await open({ signedIn: false })
  await go(page, '/resources'); await page.waitForSelector('text=Calm Helpline')
  let t = await text(page)
  ok('published resources listed, draft hidden', t.includes('Calm Helpline') && t.includes('Mindful App') && !t.includes('HIDDEN DRAFT RESOURCE'))
  await page.selectOption('#r-kind', 'helpline')
  await page.waitForFunction(() => document.body.innerText.includes('1 resource shown'), null, { timeout: 5000 }).catch(() => {})   // wait for the re-render before reading
  ok('type filter works + count announced', (await text(page)).includes('1 resource shown') && !(await text(page)).includes('Mindful App'))
  await page.selectOption('#r-kind', '')
  await page.selectOption('#r-country', 'PK')
  ok('country filter keeps global resources', (await text(page)).includes('Mindful App') && (await text(page)).includes('Calm Helpline'))
  const link = page.locator('a[href="https://helpline.example.org"]')
  ok('external link safe', /noopener/.test(await link.getAttribute('rel')) && (await link.getAttribute('target')) === '_blank')
  await go(page, '/faq'); await page.waitForSelector('summary')
  t = await text(page)
  ok('FAQ published only', t.includes('emergency service') && !t.includes('HIDDEN DRAFT QUESTION'))
  await page.locator('summary').first().click()
  ok('FAQ expands', (await text(page)).includes('Use Get help now'))
  await go(page, '/search?q=stress'); await page.waitForSelector('[role=status]')
  await page.waitForSelector('text=result')
  t = await text(page)
  ok('search finds published article', t.includes('Staying calm before exams'))
  ok('search hides draft and review items', !t.includes('UNREVIEWED') && !t.includes('IN REVIEW'))
  ok('search count announced politely', (await page.locator('[role=status][aria-live=polite]').count()) >= 1)
  await go(page, '/search?q=breathing'); await page.waitForSelector('text=result')
  ok('calm tools (awaiting-review text) are searchable', /Breathing exercises/.test(await text(page)))
  await go(page, '/search?q=zzzqqq'); await page.waitForSelector('text=No results')
  ok('empty search has an honest message', true)
  await go(page, '/search?q=a'); ok('one-character search asks for more', (await text(page)).includes('at least two characters'))
  ok('search rpc used (not stored per user)', fake.calls.rpc.some(c => c.name === 'search_content') && fake.calls.rpc.every(c => !JSON.stringify(c.body).includes(USER.id)))
  await ctx.close()
}

section('Saving (signed in)')
{
  const { ctx, page, fake } = await open()
  await go(page, '/learn/calm-exams'); await page.waitForSelector('button[aria-pressed]')
  const save = page.getByRole('button', { name: 'Save Staying calm before exams' })
  await save.click(); await page.waitForSelector('button[aria-pressed=true]')
  ok('article saved', fake.db.saved_resources.length === 1 && fake.db.saved_resources[0].article_id === 'a1' && fake.db.saved_resources[0].user_id === USER.id)
  ok('saved state is text + aria, not colour only', (await save.innerText()).includes('Saved'))
  await go(page, '/resources'); await page.waitForSelector('text=Mindful App')
  await page.getByRole('button', { name: 'Save Mindful App' }).click(); await page.waitForSelector('button[aria-pressed=true]')
  await go(page, '/saved'); await page.waitForSelector('text=Mindful App')
  const t = await text(page)
  ok('both appear on /saved', t.includes('Staying calm before exams') && t.includes('Mindful App'))
  await page.getByRole('button', { name: /Remove Mindful App/ }).click(); await page.waitForSelector('text=Mindful App', { state: 'detached' })
  ok('can remove', fake.db.saved_resources.length === 1)
  await go(page, '/learn/calm-exams'); await page.waitForSelector('button[aria-pressed=true]')
  await page.getByRole('button', { name: /Save Staying/ }).click(); await page.waitForSelector('button[aria-pressed=false]')
  ok('unsave from the article', fake.db.saved_resources.length === 0)
  await ctx.close()
}

section('Admin area access')
{
  let { ctx, page } = await open({ signedIn: false })
  await page.goto(`${base}/admin`); await page.waitForURL(/sign-in/, { timeout: 5000 }).catch(() => {})
  ok('signed out -> sign in', page.url().includes('/sign-in')); await ctx.close()
  ;({ ctx, page } = await open())
  await go(page, '/admin')
  await page.waitForSelector('text=for administrators')
  ok('non-admin sees no editor', (await page.getByRole('link', { name: 'Articles' }).count()) === 0)
  ok('non-admin has no Admin nav link', (await page.locator('header a[href="/admin"]').count()) === 0)
  await ctx.close()
  ;({ ctx, page } = await open({ fake: seeded({ admin: true }) }))
  await go(page, '/admin')
  ok('admin sees the editor + nav link', (await page.getByRole('link', { name: 'Articles' }).count()) >= 1 && (await page.locator('header a[href="/admin"]').count()) >= 1)
  await ctx.close()
}

section('Admin: article lifecycle (draft -> review -> publish -> unpublish)')
{
  const fake = seeded({ admin: true })
  const { ctx, page } = await open({ fake })
  await go(page, '/admin/content/articles'); await page.waitForSelector('text=UNREVIEWED DRAFT ARTICLE')
  const t0 = await text(page)
  ok('admin list shows drafts with text status', t0.includes('Draft') && t0.includes('In review') && t0.includes('Published'))
  await page.getByRole('link', { name: 'New article' }).click(); await page.waitForSelector('#f-title')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await page.waitForSelector('text=need attention')
  ok('empty form shows field errors', (await text(page)).includes('Title is required') && (await page.locator('#f-title[aria-invalid=true]').count()) === 1)
  await page.fill('#f-title', 'Sleep and exams'); await page.fill('#f-slug', 'Bad Slug'); await page.fill('#f-summary', 'Sleep helps.'); await page.fill('#f-body', '## Sleep\n\nTry a routine.')
  await page.getByRole('button', { name: 'Save draft' }).click()
  ok('bad slug explained', (await page.getByText('lowercase letters, numbers and hyphens', { exact: false }).count()) >= 1)
  await page.fill('#f-slug', 'sleep-and-exams')
  await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForURL(u => /\/admin\/content\/articles\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/new'), { timeout: 5000 }); await page.waitForSelector('text=Saved.')
  let row = fake.db.articles.find(a => a.slug === 'sleep-and-exams')
  ok('created as a draft with the author recorded', row?.status === 'draft' && row.author_id === USER.id && !row.reviewer_id)
  await go(page, '/learn'); await page.waitForSelector('text=Staying calm')
  ok('draft is NOT public (even for the admin who wrote it)', !(await text(page)).includes('Sleep and exams'))
  await go(page, `/admin/content/articles/${row.id}`); await page.waitForSelector('#f-title')
  await page.getByRole('button', { name: 'Send for review' }).click(); await page.waitForSelector('text=Sent for review')
  ok('moved to review, still not public', fake.db.articles.find(a => a.id === row.id).status === 'review')
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  const confirmBtn = page.locator('dialog[open]').getByRole('button', { name: 'Publish' })
  ok('publish needs an explicit review confirmation', await confirmBtn.isDisabled())
  await page.locator('dialog[open] input[type=checkbox]').check(); await confirmBtn.click(); await page.waitForSelector('text=Published.')
  row = fake.db.articles.find(a => a.id === row.id)
  ok('published with reviewer + dates recorded', row.status === 'published' && row.reviewer_id === USER.id && row.last_reviewed_at === iso && /^\d{4}-\d\d-\d\d$/.test(row.next_review_at) && row.next_review_at > iso, JSON.stringify(row))
  await go(page, '/learn'); await page.waitForSelector('text=Sleep and exams')
  ok('now public', true)
  await go(page, `/admin/content/articles/${row.id}`); await page.waitForSelector('#f-title')
  await page.getByRole('button', { name: /Unpublish/ }).click(); await page.waitForSelector('text=Moved back to draft')
  ok('unpublish returns to draft', fake.db.articles.find(a => a.id === row.id).status === 'draft')
  await go(page, '/admin/content/articles/new'); await page.waitForSelector('#f-title')
  await page.fill('#f-title', 'Dupe'); await page.fill('#f-slug', 'calm-exams'); await page.fill('#f-summary', 's'); await page.fill('#f-body', 'b')
  await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForSelector('text=already used')
  ok('duplicate slug gives a clear message', true)
  await ctx.close()
}

section('Admin: emergency numbers (verified before shown) + other editors')
{
  const fake = seeded({ admin: true })
  const { ctx, page } = await open({ fake })
  await go(page, '/admin/content/emergency_resources/new'); await page.waitForSelector('#f-name')
  await page.fill('#f-name', 'Example Crisis Line'); await page.fill('#f-country_code', 'pk'); await page.fill('#f-phone', '0300-0000000')
  ok('warns that numbers are safety-critical', (await text(page)).includes('safety-critical'))
  await page.getByRole('button', { name: 'Save', exact: true }).click(); await page.waitForURL(u => /emergency_resources\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/new'))
  let row = fake.db.emergency_resources.find(r => r.name === 'Example Crisis Line')
  ok('saved unpublished + unverified, country uppercased', row && row.published === false && row.verified === false && row.country_code === 'PK')
  await go(page, '/get-help'); await page.waitForSelector('text=Test crisis line')
  ok('unpublished number is not shown', !(await text(page)).includes('Example Crisis Line'))
  await go(page, `/admin/content/emergency_resources/${row.id}`); await page.waitForSelector('#f-name')
  await page.getByRole('button', { name: 'Verify and publish' }).click()
  ok('verification needs confirmation', await page.locator('dialog[open]').getByRole('button', { name: 'Publish' }).isDisabled())
  await page.locator('dialog[open] input[type=checkbox]').check(); await page.locator('dialog[open]').getByRole('button', { name: 'Publish' }).click(); await page.waitForSelector('text=Published.')
  row = fake.db.emergency_resources.find(r => r.id === row.id)
  ok('verified_at, verified_by and published set together', row.published && row.verified && row.verified_at === iso && row.verified_by === USER.id)
  await go(page, '/get-help'); await page.waitForSelector('text=Example Crisis Line')
  ok('published + verified number now shown', (await text(page)).includes('0300-0000000'))

  await go(page, '/admin/content/breathing_exercises/new'); await page.waitForSelector('#f-title')
  await page.fill('#f-title', 'Slow six'); await page.fill('#f-slug', 'slow-six'); await page.fill('#f-summary', 'Slow breathing.'); await page.fill('#f-steps', 'Sit\nBreathe')
  await page.fill('#p-inhale', '4'); await page.fill('#p-exhale', '6')
  await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForURL(u => /breathing_exercises\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith('/new'))
  const b = fake.db.breathing_exercises.find(x => x.slug === 'slow-six')
  ok('breathing exercise saved with pattern + steps', b && b.pattern.inhale === 4 && b.pattern.exhale === 6 && b.steps.length === 2 && b.status === 'draft', JSON.stringify(b))
  await go(page, '/admin/content/cms_pages/new'); await page.waitForSelector('#f-slug')
  await page.fill('#f-slug', 'privacy'); await page.fill('#f-title', 'Privacy'); await page.fill('#f-body_md', 'We keep things private.')
  await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForURL(/cms_pages\/privacy$/)
  ok('cms page uses its slug as the key and locks it', await page.locator('#f-slug').isDisabled())
  await ctx.close()
}

section('Accessibility (axe WCAG 2.1 AA) and mobile')
for (const mobile of [false, true]) {
  const fake = seeded({ admin: true })
  const art = fake.db.articles[0]
  const pages = ['/learn', '/learn/calm-exams', '/resources', '/faq', '/search?q=stress', '/admin', '/admin/content/articles', '/admin/content/articles/new', `/admin/content/articles/${art.id}`, '/admin/content/breathing_exercises/new', '/admin/content/emergency_resources/new']
  const { ctx, page } = await open({ fake, mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1100, height: 900 } })
  for (const p of pages) {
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
        if (inline || e.closest('.sr-only') || e.closest('svg') || e.closest('article p, article li')) return false
        const r = e.getBoundingClientRect(); return r.width > 0 && r.height < 40
      }).map(e => (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 30)))
      ok(`touch targets >= 40px ${p}`, small.length === 0, small.join(', '))
    }
  }
  await ctx.close()
}

await browser.close(); await server.close()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
