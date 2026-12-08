// Browser tests for SEO management, page metadata, admin usability and performance screens against a built app and the fake API.
// Run: npm run test:e2e:seo   (the fake API does NOT enforce RLS; test:db does)
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, USER } from './fake-supabase.mjs'

const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
const PORT = 4176, base = `http://localhost:${PORT}`
const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(c ? '  ok  ' : '  FAIL', n, c ? '' : `-> ${x}`) }
const section = t => console.log(`\n${t}`)

function seeded({ admin = true } = {}) {
  const fake = createFake()
  fake.db.article_categories.push({ id: 'c1', slug: 'exam-stress', name: 'Exam stress', sort_order: 1 })
  const a = { language: 'en', disclaimer: 'x', next_review_at: null, published_at: '2026-10-01T00:00:00Z', created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-02T00:00:00Z', category_id: 'c1', reviewer_id: 'r', last_reviewed_at: '2026-09-30' }
  fake.db.articles.push(
    { ...a, id: 'a1', slug: 'calm-exams', title: 'Staying calm before exams', summary: 'Small steps for exam stress that really help.', status: 'published', body: 'See [help](/get-help) and [gone](/learn/does-not-exist).\n\n![](/x.png)' },
    { ...a, id: 'a2', slug: 'draft-one', title: 'A draft article', summary: 'x', status: 'draft', body: 'x' },
    ...Array.from({ length: 18 }, (_, i) => ({ ...a, id: `p${i}`, slug: `bulk-${i}`, title: `Bulk article ${i}`, summary: 's', status: 'draft', body: 'x' })))
  fake.db.faqs.push({ id: 'f1', question: 'Is it an emergency service?', answer: 'No.', sort_order: 1, status: 'published' })
  if (admin) fake.db.user_roles.push({ user_id: USER.id, role: 'admin' })
  return fake
}
async function open({ signedIn = true, viewport = { width: 1200, height: 900 }, fake = seeded(), prefs } = {}) {
  const ctx = await browser.newContext({ viewport })
  await fake.install(ctx, { signedIn })
  if (prefs) await ctx.addInitScript(p => { try { localStorage.setItem('sh-prefs', p) } catch {} }, prefs)
  const page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  return { ctx, page, errors, fake }
}
const go = async (page, path, sel = 'h1') => { await page.goto(`${base}${path}`); await page.waitForSelector(sel) }
const head = (page, sel) => page.evaluate(s => document.head.querySelector(s)?.getAttribute(s.includes('link') ? 'href' : 'content') ?? null, sel)
const count = (page, sel) => page.evaluate(s => document.head.querySelectorAll(s).length, sel)

section('Access control (UI)')
{
  const { ctx, page } = await open({ fake: seeded({ admin: false }) })
  await go(page, '/admin/seo'); await page.waitForSelector('text=for administrators')
  ok('non-admin sees no SEO tools', (await page.getByText('Global settings').count()) === 0)
  await ctx.close()
}

section('Health dashboard')
{
  const { ctx, page, errors } = await open()
  await go(page, '/admin/seo'); await page.waitForSelector('text=What to improve')
  const t = await page.locator('body').innerText()
  ok('summary cards', /Public pages/.test(t) && /Indexable/.test(t))
  ok('flags missing canonical base with a link to fix', /Canonical base URL is not set/.test(t) && (await page.locator('a[href="/admin/seo/global"]').count()) >= 1)
  ok('finds the broken internal link', /point to pages that do not exist/.test(t))
  ok('finds the image without alt text', /no alt text/.test(t))
  ok('says rankings are not connected, shows no fake traffic', /Search rankings, impressions, clicks and traffic are not shown/.test(t))
  ok('labels automated checks', /Automated check/.test(t))
  ok('no script errors', errors.length === 0, errors.join('|'))
  await ctx.close()
}

section('Global settings')
{
  const fake = seeded()
  const { ctx, page } = await open({ fake })
  await go(page, '/admin/seo/global', '#f-website-name'); await page.waitForSelector('text=Site identity')
  await page.getByLabel('Canonical base URL').fill('http://not-secure.example')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await page.waitForSelector('text=Some fields need attention')
  ok('rejects non-https canonical base', (await page.locator('body').innerText()).includes('full https address'))
  ok('nothing saved on invalid input', !fake.db.system_settings.some(r => r.key === 'seo'))
  await page.getByLabel('Canonical base URL').fill('https://safehaven.example/')
  await page.getByLabel('Default sharing image (https address)').fill('https://safehaven.example/og.png')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await page.waitForSelector('text=ask for alt') .catch(() => {})
  ok('requires alt text for the sharing image', (await page.locator('body').innerText()).includes('Describe the image'))
  await page.getByLabel('Image description (alt text)').fill('A calm night sky')
  await page.getByRole('button', { name: 'Save settings' }).click(); await page.waitForSelector('text=Saved.')
  const row = fake.db.system_settings.find(r => r.key === 'seo')
  ok('settings stored under the public "seo" key with trailing slash removed', row?.value?.canonicalBase === 'https://safehaven.example' && row.is_public === true, JSON.stringify(row))
  ok('save button disabled again when nothing is unsaved', await page.getByRole('button', { name: 'Save settings' }).isDisabled())
  await page.getByLabel('Website name').fill('Changed'); 
  ok('shows unsaved changes', (await page.locator('body').innerText()).includes('Unsaved changes'))
  await ctx.close()

  section('Public pages emit the metadata')
  const c2 = await open({ fake, signedIn: false })
  await go(c2.page, '/get-help'); await c2.page.waitForFunction(() => document.querySelector('link[rel=canonical]'))
  ok('canonical is absolute', (await head(c2.page, 'link[rel="canonical"]')) === 'https://safehaven.example/get-help')
  ok('robots index,follow', (await head(c2.page, 'meta[name="robots"]')) === 'index,follow')
  ok('og:image from site default', (await head(c2.page, 'meta[property="og:image"]')) === 'https://safehaven.example/og.png')
  ok('title uses template', (await c2.page.title()) === 'Get help now | Calming Corner', await c2.page.title())
  ok('exactly one JSON-LD block', (await count(c2.page, 'script[type="application/ld+json"]')) === 1)
  const ld = JSON.parse(await c2.page.evaluate(() => document.head.querySelector('script[type="application/ld+json"]').textContent))
  ok('breadcrumb + page, absolute URLs', Array.isArray(ld) && ld.some(x => x['@type'] === 'BreadcrumbList') && JSON.stringify(ld).includes('https://safehaven.example/get-help'))
  await c2.page.locator('header a[href="/"]').first().click(); await c2.page.waitForSelector('h1')
  await c2.page.waitForFunction(() => document.querySelector('link[rel=canonical]')?.getAttribute('href') === 'https://safehaven.example/')
  ok('after client navigation still exactly one JSON-LD block (home: WebSite + Organization)', (await count(c2.page, 'script[type="application/ld+json"]')) === 1 && (await c2.page.evaluate(() => document.head.querySelector('script[type="application/ld+json"]').textContent)).includes('"Organization"'))
  await go(c2.page, '/learn/calm-exams'); await c2.page.waitForFunction(() => document.title.startsWith('Staying calm'))
  ok('article page uses its own title and summary', (await head(c2.page, 'meta[name="description"]')) === 'Small steps for exam stress that really help.')
  ok('article gets Article structured data without an invented author', await c2.page.evaluate(() => { const t = document.head.querySelector('script[type="application/ld+json"]').textContent; return t.includes('"Article"') && !t.includes('author') }))
  await go(c2.page, '/learn/not-a-real-article', 'text=find that article'); await c2.page.waitForFunction(() => document.querySelector('meta[name=robots]')?.getAttribute('content') === 'noindex,nofollow')
  ok('missing article is noindex, no canonical', (await count(c2.page, 'link[rel="canonical"]')) === 0)
  await go(c2.page, '/some/unknown/page', 'text=find'); await c2.page.waitForFunction(() => document.querySelector('meta[name=robots]')?.getAttribute('content') === 'noindex,nofollow')
  ok('404 is noindex', true)
  await c2.ctx.close()

  section('Private pages are noindex')
  const c3 = await open({ fake })
  for (const p of ['/dashboard', '/admin', '/journal']) {
    await go(c3.page, p); await c3.page.waitForFunction(() => document.querySelector('meta[name=robots]')?.getAttribute('content') === 'noindex,nofollow')
    ok(`${p}: noindex, no canonical, no JSON-LD`, (await count(c3.page, 'link[rel="canonical"]')) === 0 && (await count(c3.page, 'script[type="application/ld+json"]')) === 0)
  }
  await c3.ctx.close()
}

section('Page metadata editor')
{
  const fake = seeded(); fake.db.system_settings.push({ key: 'seo', value: { canonicalBase: 'https://safehaven.example' }, is_public: true })
  const { ctx, page } = await open({ fake })
  await go(page, '/admin/seo/pages'); await page.waitForSelector('text=Staying calm before exams')
  ok('lists static pages, articles and policies from the existing content', (await page.locator('body').innerText()).includes('Get help now'))
  await page.getByLabel('Search pages').fill('faq'); { const rows = await page.locator('ul.space-y-3 > li').allInnerTexts(); ok('search filters (the /faq hub and each question page match; nothing else)', rows.length >= 1 && rows.every(t => /faq/i.test(t)) && rows.some(t => t.includes('Frequently asked questions'))) }
  await page.getByRole('link', { name: 'Frequently asked questions' }).click(); await page.waitForSelector('text=Search results')
  await page.getByLabel('SEO title').fill('Questions about Calming Corner')
  ok('live search preview updates', (await page.locator('[aria-label="Search result preview"]').innerText()).includes('Questions about Calming Corner'))
  await page.getByLabel('Canonical path, optional').fill('/FAQ')
  await page.getByRole('button', { name: 'Save metadata' }).click(); await page.waitForSelector('text=Some fields need attention')
  ok('rejects a bad canonical path', fake.db.seo_overrides.length === 0)
  await page.getByLabel('Canonical path, optional').fill('')
  await page.getByLabel('Sharing image (https address), optional').fill('javascript:alert(1)')
  await page.getByRole('button', { name: 'Save metadata' }).click(); await page.waitForSelector('text=Use a full https')
  ok('rejects a javascript: image', fake.db.seo_overrides.length === 0)
  await page.getByLabel('Sharing image (https address), optional').fill('')
  await page.getByLabel('Urdu title').fill('اکثر پوچھے گئے سوالات')
  await page.getByRole('button', { name: 'Save metadata' }).click(); await page.waitForSelector('text=Saved.')
  const o = fake.db.seo_overrides[0]
  ok('override saved with Urdu text and no empty strings', o?.path === '/faq' && o.title === 'Questions about Calming Corner' && o.description === null && o.translations.ur.title.includes('اکثر'), JSON.stringify(o))
  const pub = await open({ fake, signedIn: false })
  await go(pub.page, '/faq'); await pub.page.waitForFunction(() => document.title.startsWith('Questions about'))
  ok('public page now uses the override (site name not repeated)', (await pub.page.title()) === 'Questions about Calming Corner', await pub.page.title())
  await pub.ctx.close()
  await page.getByRole('button', { name: 'Remove custom metadata' }).click(); await page.getByRole('button', { name: 'Remove', exact: true }).click()
  await page.waitForSelector('text=Search pages'); ok('override removed after confirmation', fake.db.seo_overrides.length === 0)
  await page.goto(`${base}/admin/seo/pages?path=/faq`); await page.waitForSelector('text=Search results')
  await page.getByLabel('Hide from search results (noindex)').check()
  await page.getByRole('button', { name: 'Save metadata' }).click(); await page.waitForSelector('text=Saved.')
  await page.goto(`${base}/admin/seo`); await page.waitForSelector('text=marked noindex')
  ok('health flags a public page that was set to noindex', true)
  await ctx.close()
}

section('Admin usability')
{
  const fake = seeded()
  const { ctx, page } = await open({ fake })
  await go(page, '/admin'); ok('overview shows grouped sections', (await page.getByRole('navigation', { name: 'Admin sections' }).first().innerText()).includes('SEO & optimization'))
  await go(page, '/admin/content/articles'); await page.waitForSelector('text=Page 1 of 2')
  ok('pagination appears for 20 items', (await page.locator('ul.space-y-3 > li').count()) === 15)
  await page.getByLabel('Search this list').fill('bulk article 7'); ok('list search narrows results', (await page.locator('ul.space-y-3 > li').count()) === 1)
  await page.getByLabel('Search this list').fill(''); await page.getByLabel('Status').selectOption('Published'); ok('status filter', (await page.locator('ul.space-y-3 > li').count()) === 1)
  await go(page, '/admin/content/articles/a2', '#f-title')
  await page.getByLabel('Title').first().fill('A draft article, edited'); ok('unsaved-changes badge appears', (await page.locator('body').innerText()).includes('Unsaved changes'))
  await page.getByRole('link', { name: 'Articles' }).last().click(); await page.waitForSelector('text=Leave without saving?')
  ok('leaving with unsaved changes asks first', true)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Discard changes' }).click(); ok('discard restores the saved text', (await page.getByLabel('Title').first().inputValue()) === 'A draft article')
  await page.getByRole('button', { name: 'Delete draft' }).click(); await page.waitForSelector('text=Delete this article?')
  await page.getByRole('button', { name: 'Delete', exact: true }).click(); await page.waitForSelector('text=Page 1 of')
  ok('draft deleted after confirmation', !fake.db.articles.some(a => a.id === 'a2'))
  await go(page, '/admin/content/articles/a1', '#f-title'); ok('published article offers no Delete', (await page.getByRole('button', { name: 'Delete draft' }).count()) === 0)
  await ctx.close()
  const m = await open({ fake: seeded(), viewport: { width: 375, height: 700 } })
  await go(m.page, '/admin'); await m.page.getByRole('button', { name: /Section:/ }).click()
  ok('phone: section menu opens with links', await m.page.getByRole('navigation', { name: 'Admin sections' }).getByRole('link', { name: 'Performance' }).isVisible())
  await m.page.getByRole('navigation', { name: 'Admin sections' }).getByRole('link', { name: 'Performance' }).click(); await m.page.waitForSelector('text=Core Web Vitals')
  ok('phone: no horizontal overflow on admin performance', await m.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await m.ctx.close()
}

section('Performance screen is honest')
{
  const { ctx, page } = await open()
  await go(page, '/admin/performance'); await page.waitForSelector('text=Core Web Vitals'); await page.waitForTimeout(800)
  const t = await page.locator('body').innerText()
  ok('labels data sources', /From the build/.test(t) && /Measured here/.test(t))
  ok('shows build version from build-info.json', /App version/.test(t))
  ok('does not claim Lighthouse has run', /No Lighthouse or PageSpeed score is shown because none has been run/.test(t))
  ok('INP says no data until interaction or shows a measured value', /Interaction to Next Paint/.test(t))
  await ctx.close()
}

section('Privacy preference still wins over SEO titles')
{
  const { ctx, page } = await open({ signedIn: false, prefs: JSON.stringify({ neutralTitle: true }) })
  await go(page, '/get-help'); await page.waitForTimeout(800)
  ok('neutral tab title kept', (await page.title()) === 'Notes', await page.title())
  await ctx.close()
}

await browser.close(); await server.close()
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0)
