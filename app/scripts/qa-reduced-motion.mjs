import { chromium } from 'playwright-core'
import { createFake } from './fake-supabase.mjs'
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'] })
for (const reduce of [false, true]) {
  const fake = createFake(); const ctx = await b.newContext({ viewport: { width: 1000, height: 800 }, reducedMotion: reduce ? 'reduce' : 'no-preference' }); await fake.install(ctx, { signedIn: false }); await ctx.addInitScript(() => localStorage.setItem('sh-qe-seen', '1'))
  const p = await ctx.newPage(); await p.goto('http://localhost:4173/calm/breathing/box-breathing'); await p.waitForSelector('[data-testid=phase-label]')
  await p.getByRole('button', { name: 'Start', exact: true }).click()
  const sample = () => p.evaluate(() => ({ phase: document.querySelector('dialog [data-testid=breath-circle]').dataset.phase, t: getComputedStyle(document.querySelector('dialog [data-testid=breath-circle] > div:last-child')).transform }))
  const s = []; for (const wait of [700, 4200, 3000, 2500]) { await p.waitForTimeout(wait); s.push(await sample()) }   // ~0.7s inhale, ~4.9s hold, ~7.9s exhale begins, ~10.4s mid-exhale
  console.log((reduce ? 'REDUCED ' : 'NORMAL  ') + s.map(x => `${x.phase}:${x.t.replace('matrix(', 'm(').split(',')[0]}`).join('  '))
  const distinct = new Set(s.map(x => x.t)).size
  console.log(reduce ? (distinct === 1 ? '  ok   reduced motion: the orb never changes size across all four phases' : '  FAIL reduced motion: orb changed') : (distinct > 1 ? '  ok   normal motion: the orb does change size (control)' : '  FAIL control: orb did not change'))
  await ctx.close()
}
await b.close()
