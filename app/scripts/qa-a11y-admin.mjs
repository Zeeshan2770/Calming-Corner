// axe (WCAG 2.0/2.1/2.2 A and AA) on the admin screens, in light, dark and high-contrast themes, phone and desktop.
// Run after a fake-settings build:  node scripts/qa-a11y-admin.mjs
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, USER } from './fake-supabase.mjs'
const axeSrc = (await import('node:fs')).readFileSync(createRequire(import.meta.url).resolve('axe-core'), 'utf8')
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const server = await preview({ preview: { port: 4182, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
const PAGES = ['/admin', '/admin/content/articles', '/admin/content/articles/a1', '/admin/seo', '/admin/seo/global', '/admin/seo/pages', '/admin/seo/pages?path=/faq', '/admin/seo/search-engines', '/admin/performance']
let runs = 0, bad = 0
for (const [w, h] of [[375, 740], [1280, 800]]) for (const theme of ['light', 'dark', 'high']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const f = createFake()
  f.db.user_roles.push({ user_id: USER.id, role: 'admin' })
  f.db.articles.push({ id: 'a1', slug: 'calm-exams', title: 'Calm', summary: 'Small steps.', body: 'x', status: 'published', language: 'en', published_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z', last_reviewed_at: '2026-09-30', reviewer_id: 'r' })
  f.db.faqs.push({ id: 'f1', question: 'Q', answer: 'A', sort_order: 1, status: 'published' })
  await f.install(ctx, { signedIn: true })
  await ctx.addInitScript(t => { localStorage.setItem('sh-prefs', JSON.stringify({ theme: t === 'light' ? 'light' : 'dark', contrast: t === 'high' ? 'high' : 'normal' })); localStorage.setItem('sh-qe-seen', '1') }, theme)
  const page = await ctx.newPage()
  for (const path of PAGES) {
    await page.goto(`http://localhost:4182${path}`); await page.waitForSelector('h1, h2', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(900)
    await page.evaluate(axeSrc)
    const r = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }))
    runs++
    for (const v of r.violations) { bad++; console.log(`  VIOLATION ${path} @${w}/${theme}: ${v.id} (${v.nodes.length}) ${v.nodes[0].target.join(' ')} ${v.nodes[0].failureSummary?.split('\n')[1] ?? ''}`) }
  }
  await ctx.close()
}
await browser.close(); await server.close()
console.log(`admin axe: ${runs} runs, ${bad} violations`)
