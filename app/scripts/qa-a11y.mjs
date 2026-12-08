import { createRequire } from 'node:module'
import { chromium } from 'playwright-core'
import { createFake } from './fake-supabase.mjs'
const require = createRequire(import.meta.url)
const axeSrc = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'] })
const B = 'http://localhost:4173'
const device = process.argv[2] || 'desktop'
const VP = device === 'phone' ? { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 900 } }
const R = (o) => ({ country_code: 'PK', kind: 'other', phone: null, sms: null, website: null, description: null, languages: [], hours: null, is_24_7: false, verified: false, verified_at: null, published: true, ...o })
const PAGES = [
  ['home', '/', false], ['get-help', '/get-help', false], ['calm', '/calm', false], ['exercise', '/calm/breathing/box-breathing', false], ['session', 'SESSION', false],
  ['rescue', '/calm/rescue', false], ['learn', '/learn', false], ['search', '/search?q=breath', false], ['sign-in', '/sign-in', false], ['policy', '/p/privacy-policy', false],
  ['professional-help', '/professional-help', false], ['404', '/no-such-page', false], ['dashboard', '/dashboard', true], ['mood', '/mood', true], ['journal-new', '/journal/new', true],
]
const COMBOS = [['en', 'dark', null], ['en', 'light', null], ['en', 'dark', 'high'], ['ur', 'dark', null], ['ur', 'light', null]]
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
let runs = 0; const bad = []
for (const [lang, scheme, contrast] of COMBOS) {
  for (const [name, path, authed] of PAGES) {
    const fake = createFake(); fake.db.emergency_resources = [R({ id: 'r1', name: 'Rescue 1122', kind: 'emergency_services', phone: '1122', is_24_7: true, sort_order: 1, verified: true, verified_at: '2026-10-01' }), R({ id: 'r2', name: 'Umang Helpline', kind: 'crisis_line', phone: '0311-7786264', sms: '85258', website: 'https://umang.com.pk', sort_order: 2 })]
    fake.db.cms_pages = [{ id: 'p1', slug: 'privacy-policy', title: 'Privacy Policy', body_md: '# Privacy Policy\n*Last updated: October 2026*\n\nIntro text.\n\n## Part\n1. One\n2. Two\n- Bullet **bold**', status: 'published', last_reviewed_at: '2026-10-11' }]
    const ctx = await b.newContext({ ...VP, colorScheme: scheme }); await fake.install(ctx, { signedIn: authed })
    await ctx.addInitScript(([l, c, s]) => { localStorage.setItem('sh-qe-seen', '1'); localStorage.setItem('sh-lang', l); localStorage.setItem('sh-prefs', JSON.stringify({ theme: s, contrast: c || 'normal' })) }, [lang, contrast, scheme])
    const p = await ctx.newPage()
    try {
      if (path === 'SESSION') { await p.goto(B + '/calm/breathing/box-breathing'); await p.waitForSelector('[data-testid=phase-label]'); await p.locator('button').filter({ hasText: /^(Start|شروع کریں)$/ }).first().click(); await p.waitForTimeout(1200) }
      else { await p.goto(B + path); await p.waitForSelector('h1, h2', { timeout: 8000 }); await p.waitForTimeout(500) }
      await p.evaluate(axeSrc); const r = await p.evaluate(t => axe.run(document, { runOnly: t }), TAGS); runs++
      for (const v of r.violations) bad.push(`${device} ${lang}/${scheme}${contrast ? '/high' : ''} ${name}: ${v.id} (${v.nodes.length}) e.g. ${v.nodes[0].html.slice(0, 90).replace(/\n/g, ' ')}`)
    } catch (e) { bad.push(`${device} ${lang}/${scheme} ${name}: COULD NOT RUN (${e.message.split('\n')[0].slice(0, 80)})`) }
    await ctx.close()
  }
}
console.log(`${device}: ${runs} axe runs, ${bad.length} violation groups`); bad.forEach(x => console.log('  ' + x))
await b.close()
