import { chromium } from 'playwright-core'
import { createFake } from './fake-supabase.mjs'
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'] })
const B = 'http://localhost:4173'
const R = (o) => ({ country_code: 'PK', kind: 'other', phone: null, sms: null, website: null, description: null, languages: [], hours: null, is_24_7: false, verified: false, verified_at: null, published: true, ...o })
const PAGES = [['home', '/'], ['get-help', '/get-help'], ['calm', '/calm'], ['exercise', '/calm/breathing/box-breathing'], ['rescue', '/calm/rescue'], ['learn', '/learn'], ['sign-in', '/sign-in'], ['policy', '/p/privacy-policy'], ['404', '/no-such-page']]
const WIDTHS = [320, 375, 768, 1280]
const rows = []
async function audit(w, name, path, lang, large) {
  const fake = createFake(); fake.db.emergency_resources = [R({ id: 'r1', name: 'Rescue 1122', kind: 'emergency_services', phone: '1122', is_24_7: true, sort_order: 1 }), R({ id: 'r2', name: 'Umang Helpline', kind: 'crisis_line', phone: '0311-7786264', sms: '85258', website: 'https://umang.com.pk', sort_order: 2 })]
  fake.db.cms_pages = [{ id: 'p1', slug: 'privacy-policy', title: 'Privacy Policy', body_md: 'Intro\n\n## Part\n- a', status: 'published', last_reviewed_at: '2026-10-11' }]
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 768, hasTouch: w < 768 }); await fake.install(ctx, { signedIn: false })
  await ctx.addInitScript(([l, lg]) => { localStorage.setItem('sh-qe-seen', '1'); localStorage.setItem('sh-lang', l); localStorage.setItem('sh-prefs', JSON.stringify({ text: lg ? 'large' : 'normal' })) }, [lang, large])
  const p = await ctx.newPage(); await p.goto(B + path); await p.waitForSelector('h1, h2'); await p.waitForTimeout(600)
  const r = await p.evaluate(() => {
    const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 2 && r.height > 2 && !e.closest('[hidden]') && !e.closest('dialog:not([open])') }
    const inline = e => e.tagName === 'A' && getComputedStyle(e).display === 'inline'
    const small = [], tiny = []
    for (const e of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary')) {
      if (!vis(e) || inline(e) || e.classList.contains('sr-only') || e.closest('.sr-only')) continue
      if (e.type === 'radio' || e.type === 'checkbox') { const l = e.closest('label'); if (l && vis(l)) { const r = l.getBoundingClientRect(); if (r.height >= 43.5) continue } }
      const r = e.getBoundingClientRect(); const lab = (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().slice(0, 30)
      if (r.height < 43.5 || r.width < 43.5) { small.push(`${lab} ${Math.round(r.width)}x${Math.round(r.height)}`); if (r.height < 24 || r.width < 24) tiny.push(lab) }
    }
    const rect = el => el ? el.getBoundingClientRect() : null
    const gh = [...document.querySelectorAll('header a')].find(a => a.getAttribute('href') === '/get-help')
    const ghr = rect(gh), inView = !!ghr && ghr.width > 0 && ghr.left >= 0 && ghr.right <= innerWidth && ghr.top >= 0 && ghr.bottom <= innerHeight
    const hb = [...document.querySelectorAll('header a, header button')].filter(vis).map(e => e.getBoundingClientRect())
    let overlap = false; for (let i = 0; i < hb.length; i++) for (let j = i + 1; j < hb.length; j++) { const a = hb[i], c = hb[j]; if (!(a.right <= c.left + 0.5 || c.right <= a.left + 0.5 || a.bottom <= c.top + 0.5 || c.bottom <= a.top + 0.5)) overlap = true }
    const bn = document.querySelector('.bottom-nav'), bnr = bn && getComputedStyle(bn).display !== 'none' ? bn.getBoundingClientRect() : null
    return { overflow: document.documentElement.scrollWidth > innerWidth, small, tiny, helpVisible: inView, headerOverlap: overlap, bottomNav: !!bnr, bnOverHeader: !!bnr && bnr.top < 80 }
  })
  rows.push({ w, name, lang, large, ...r }); await ctx.close()
}
for (const w of WIDTHS) for (const [n, pth] of PAGES) await audit(w, n, pth, 'en', false)
for (const [n, pth] of [['home', '/'], ['get-help', '/get-help'], ['calm', '/calm']]) for (const w of [320, 390, 1280]) await audit(w, n, pth, 'ur', false)
for (const [n, pth] of [['home', '/'], ['get-help', '/get-help'], ['calm', '/calm'], ['sign-in', '/sign-in']]) await audit(320, n, pth, 'en', true)
const f = (k) => rows.filter(r => r[k] === true || (Array.isArray(r[k]) && r[k].length))
console.log('pages x sizes audited:', rows.length)
console.log('horizontal overflow:', rows.filter(r => r.overflow).map(r => `${r.name}@${r.w}${r.lang === 'ur' ? '/ur' : ''}${r.large ? '/large' : ''}`).join(', ') || 'none')
console.log('Get help not visible in header:', rows.filter(r => !r.helpVisible).map(r => `${r.name}@${r.w}`).join(', ') || 'none')
console.log('header controls overlapping:', rows.filter(r => r.headerOverlap).map(r => `${r.name}@${r.w}`).join(', ') || 'none')
console.log('bottom bar covering header:', rows.filter(r => r.bnOverHeader).map(r => `${r.name}@${r.w}`).join(', ') || 'none', '| bottom bar present on', rows.filter(r => r.bottomNav).length, 'runs (all <768px)')
console.log('targets under 24px (WCAG 2.2 AA minimum):', [...new Set(rows.flatMap(r => r.tiny))].join(', ') || 'none')
const smalls = {}; rows.forEach(r => r.small.forEach(s => { smalls[s] = (smalls[s] || 0) + 1 }))
console.log('targets under 44px (our own target), distinct:', Object.keys(smalls).length ? Object.entries(smalls).slice(0, 12).map(([k, v]) => `${k} x${v}`).join(' | ') : 'none')
await b.close()
