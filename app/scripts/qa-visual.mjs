// Visual + layout audit. Screenshots key public and admin pages at several widths and reports layout defects that can
// be measured: horizontal overflow, controls outside the viewport, overlapping controls, and inconsistent button heights.
// Run: build with fake settings (see README "Quality checks"), then  node scripts/qa-visual.mjs [outDir]
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createFake, USER } from './fake-supabase.mjs'

const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
const out = process.argv[2] ?? 'qa-shots'
mkdirSync(out, { recursive: true })
const PORT = 4181, base = `http://localhost:${PORT}`
const server = await preview({ preview: { port: PORT, strictPort: true, host: 'localhost' }, build: { outDir: 'dist-e2e' }, logLevel: 'error' })
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })

function seeded() {
  const fake = createFake()
  const long = 'A deliberately long title that must wrap cleanly instead of pushing the action buttons out of the card on narrow phones'
  fake.db.article_categories.push({ id: 'c1', slug: 'exam-stress', name: 'Exam stress', sort_order: 1 })
  const a = { language: 'en', disclaimer: 'Education is not diagnosis or treatment.', next_review_at: null, published_at: '2026-10-01T00:00:00Z', created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z', category_id: 'c1', reviewer_id: 'r', last_reviewed_at: '2026-09-30' }
  fake.db.articles.push(
    { ...a, id: 'a1', slug: 'calm-exams', title: 'Staying calm before exams', summary: 'Small steps for exam stress.', status: 'published', body: '## Small steps\n\n- Take a break\n- Drink water' },
    { ...a, id: 'a2', slug: 'long', title: long, summary: 'x', status: 'draft', body: 'x' })
  fake.db.cms_pages.push({ slug: 'privacy-policy', title: 'Privacy Policy', body_md: 'We keep little.', status: 'published', last_reviewed_at: '2026-09-30', updated_at: '2026-10-01T00:00:00Z' })
  fake.db.user_roles.push({ user_id: USER.id, role: 'admin' })
  return fake
}

const ROUTES = [
  ['home', '/'], ['get-help', '/get-help'], ['calm', '/calm'], ['learn', '/learn'], ['article', '/learn/calm-exams'], ['talk', '/talk'], ['about', '/about'],
  ['sign-in', '/sign-in'], ['dashboard', '/dashboard'], ['journal', '/journal'],
  ['admin', '/admin'], ['admin-articles', '/admin/content/articles'], ['admin-edit', '/admin/content/articles/a1'], ['admin-seo', '/admin/seo'], ['admin-perf', '/admin/performance'],
]
const SIZES = [[360, 740], [768, 1024], [1280, 800]]
const only = process.env.ONLY?.split(',')
let problems = 0
const note = (m) => { problems++; console.log('  !!', m) }

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 })
  await seeded().install(ctx, { signedIn: true })
  const page = await ctx.newPage()
  page.on('pageerror', e => console.log('  pageerror', e.message))
  for (const [name, path] of ROUTES) {
    if (only && !only.includes(name)) continue
    await page.goto(base + path, { waitUntil: 'load' }).catch(() => {})
    await page.waitForTimeout(700)
    const r = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth
      const vis = el => { const s = getComputedStyle(el), b = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && b.width > 0 && b.height > 0 }
      const ctl = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button]')].filter(vis)
      const rects = ctl.map(el => ({ el, b: el.getBoundingClientRect() }))
      const clipped = rects.filter(({ b }) => b.right > vw + 1 || b.left < -1).map(({ el, b }) => `${el.tagName} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" x=${Math.round(b.left)}..${Math.round(b.right)}`)
      const overlaps = []
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j]
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue
        // Fixed or sticky bars (bottom navigation, sticky action bars) are meant to sit over scrolled content; not a defect.
        const pinned = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') return true } return false }
        if (pinned(a.el) || pinned(b.el)) continue
        const ix = Math.min(a.b.right, b.b.right) - Math.max(a.b.left, b.b.left), iy = Math.min(a.b.bottom, b.b.bottom) - Math.max(a.b.top, b.b.top)
        if (ix > 3 && iy > 3) overlaps.push(`"${(a.el.textContent || '').trim().slice(0, 20)}" x "${(b.el.textContent || '').trim().slice(0, 20)}"`)
      }
      const small = rects.filter(({ el, b }) => (b.height < 40 || b.width < 40) && !el.closest('.sr-only') && el.tagName !== 'INPUT' && getComputedStyle(el).position !== 'absolute' && !(el.tagName === 'A' && el.closest('p,li') && b.height < 40 && getComputedStyle(el).display === 'inline'))
        .map(({ el, b }) => `${el.tagName} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}" ${Math.round(b.width)}x${Math.round(b.height)}`)
      return { sw: document.documentElement.scrollWidth, vw, clipped, overlaps: overlaps.slice(0, 6), small: small.slice(0, 6), h1: document.querySelector('h1')?.textContent?.trim() ?? null }
    })
    const tag = `${name}@${w}`
    if (r.sw > r.vw + 1) note(`${tag}: horizontal overflow (${r.sw} > ${r.vw})`)
    if (r.clipped.length) note(`${tag}: controls outside viewport: ${r.clipped.join(' | ')}`)
    if (r.overlaps.length) note(`${tag}: overlapping controls: ${r.overlaps.join(' | ')}`)
    if (r.small.length) note(`${tag}: small targets: ${r.small.join(' | ')}`)
    await page.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: false })
    console.log(`${tag}: ${r.h1 ?? '(no h1)'}`)
  }
  await ctx.close()
}
await browser.close(); await server.close()
console.log(problems ? `\n${problems} layout findings` : '\nno layout findings')
