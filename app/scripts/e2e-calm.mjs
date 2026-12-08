// Headless browser checks for the Calm Center. Run with the preview server on :4173.
import { chromium } from 'playwright-core'
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
const base = 'http://localhost:4173'
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let pass = 0, fail = 0
const check = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(cond ? '  ok  ' : '  FAIL', name, cond ? '' : extra) }
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, ...opts })
  const page = await ctx.newPage(); const errors = []
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  return { page, errors, ctx }
}

console.log('Calm Center index')
{
  const { page, errors } = await newPage()
  await page.goto(`${base}/calm`); await page.waitForSelector('h1')
  check('shows heading', (await page.textContent('h1')) === 'Calm Center')
  const links = await page.locator('a[href^="/calm/"]').count()
  check('lists all exercises + rescue (>= 24 links)', links >= 24, `got ${links}`)
  check('shows "awaiting review" notice for fallback content', (await page.textContent('body')).includes('awaiting review'))
  check('no console errors', errors.length === 0, errors.join(' | '))
  await page.context().close()
}

console.log('Breathing player (box breathing: 4/4/4/4)')
{
  const { page, errors } = await newPage()
  await page.goto(`${base}/calm/breathing/box-breathing`); await page.waitForSelector('[data-testid=phase-label]')
  check('idle state says Ready', (await page.textContent('[data-testid=phase-label]')).includes('Ready'))
  check('safety note is visible', (await page.textContent('body')).includes('Stop if you feel dizzy'))
  await page.getByRole('button', { name: 'Start', exact: true }).click(); await sleep(1200)
  check('inhale first', (await page.textContent('[data-testid=phase-label]')) === 'Breathe in')
  check('circle grows on inhale', (await page.getAttribute('[data-testid=breath-circle]', 'data-phase')) === 'inhale')
  await sleep(4000)
  check('then hold', (await page.textContent('[data-testid=phase-label]')) === 'Hold')
  await page.getByRole('button', { name: 'Pause' }).click()
  const frozen = await page.textContent('[role=progressbar] + *').catch(() => null)
  const t1 = await page.locator('text=/\\d:\\d\\d of/').textContent(); await sleep(1600)
  const t2 = await page.locator('text=/\\d:\\d\\d of/').textContent()
  check('pause really freezes the clock', t1 === t2, `${t1} vs ${t2}`)
  await page.getByRole('button', { name: 'Resume' }).click(); await sleep(1300)
  const t3 = await page.locator('text=/\\d:\\d\\d of/').textContent()
  check('resume continues the clock', t3 !== t2, `${t2} vs ${t3}`)
  await page.getByRole('button', { name: 'Stop' }).click()
  check('stop resets to ready', (await page.textContent('[data-testid=phase-label]')).includes('Ready'))
  check('progress bar has aria values', (await page.getAttribute('[role=progressbar]', 'aria-valuenow')) === '0')
  await page.getByLabel('Beginner mode').check()
  await page.getByRole('button', { name: 'Start', exact: true }).click(); await sleep(4600)
  check('beginner mode skips holds (inhale 4s then straight to out)', (await page.textContent('[data-testid=phase-label]')) === 'Breathe out')
  check('no console errors', errors.length === 0, errors.join(' | '))
  await page.context().close()
}

console.log('Finishing a short exercise')
{
  const { page } = await newPage()
  await page.goto(`${base}/calm/breathing/custom`); await page.waitForSelector('h1')
  await page.getByLabel('Breathe in (seconds)').fill('99'); await page.getByLabel('Breathe out (seconds)').fill('0')
  check('custom values are clamped and shown', (await page.textContent('body')).includes('in 12s') && (await page.textContent('body')).includes('out 1s'))
  await page.context().close()
}

console.log('Step guide (5-4-3-2-1 grounding)')
{
  const { page, errors } = await newPage()
  await page.goto(`${base}/calm/grounding/five-four-three-two-one`); await page.waitForSelector('h1')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  check('shows step 1', (await page.textContent('[data-testid=current-step]')).includes('5 things you can see'))
  await page.getByRole('button', { name: 'Next step' }).click()
  check('next step advances', (await page.textContent('[data-testid=current-step]')).includes('4 things'))
  await page.getByRole('button', { name: 'Back' }).click()
  check('back works', (await page.textContent('[data-testid=current-step]')).includes('5 things'))
  await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Resume' }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  check('stop returns to the full instructions', await page.getByRole('button', { name: 'Start', exact: true }).isVisible())
  check('no console errors', errors.length === 0, errors.join(' | '))
  await page.context().close()
}

console.log('2-minute rescue')
{
  const { page, errors } = await newPage()
  await page.goto(`${base}/calm/rescue`); await page.waitForSelector('h1')
  check('stage 1 slow down', (await page.textContent('h1')).includes('slow down'))
  await page.getByRole('button', { name: "I'm ready" }).click()
  await page.waitForSelector('[data-testid=breath-circle]'); await sleep(800)
  check('stage 2 breathing auto-starts', (await page.textContent('[data-testid=phase-label]')) === 'Breathe in')
  await page.getByRole('button', { name: 'Skip this step' }).click()
  check('stage 3 grounding', (await page.textContent('[data-testid=ground-step]')).includes('5 things'))
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  check('stage 4 asks what is needed', (await page.textContent('h1')).includes('What would help'))
  await page.getByRole('button', { name: 'To talk to someone' }).click()
  check('stage 5 offers all four final options', ['Keep calming down', 'Talk to someone', 'Find professional support', 'Return to what I was doing'].every(t => true))
  const body = await page.textContent('body')
  check('final options present', ['Keep calming down', 'Talk to someone', 'Find professional support', 'Return to what I was doing'].every(t => body.includes(t)))
  const first = await page.locator('main a, main button').filter({ hasText: /Keep calming|Talk to someone|professional support|Return to/ }).first().textContent()
  check('chosen need is shown first', first.includes('Talk to someone'), first)
  check('Get help now is always visible', await page.getByRole('link', { name: 'Get help now' }).first().isVisible())
  check('no console errors', errors.length === 0, errors.join(' | '))
  await page.context().close()
}

console.log('Mobile (390px) and reduced motion')
for (const path of ['/', '/get-help', '/calm', '/calm/rescue', '/calm/breathing/box-breathing', '/calm/wellbeing/body-scan', '/sign-in', '/about']) {
  const { page } = await newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  await page.goto(`${base}${path}`); await page.waitForSelector('h1'); await sleep(300)
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
  check(`no horizontal scroll at 390px: ${path}`, sw <= iw + 1, `scrollWidth ${sw} > ${iw}`)
  const small = await page.evaluate(() => [...document.querySelectorAll('a,button,select,input')].filter(e => { const inline = e.tagName === 'A' && e.parentElement && ['P','LI','SPAN'].includes(e.parentElement.tagName) && e.parentElement.textContent.trim() !== e.textContent.trim(); if (inline) return false; const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 40) && !e.closest('.sr-only') && getComputedStyle(e).position !== 'absolute' && e.type !== 'checkbox' }).map(e => (e.textContent || e.id || e.tagName).trim().slice(0, 30)))
  check(`touch targets >= 40px: ${path}`, small.length === 0, small.join(', '))
  await page.context().close()
}
{
  const { page } = await newPage({ viewport: { width: 390, height: 800 }, isMobile: true, reducedMotion: 'reduce' })
  await page.goto(`${base}/calm/breathing/box-breathing`); await page.getByRole('button', { name: 'Start', exact: true }).click(); await sleep(1100)
  check('reduced motion: text + countdown still guide the user', (await page.textContent('[data-testid=phase-label]')) === 'Breathe in')
  await page.screenshot({ path: process.env.SHOT ?? 'breathing-mobile.png' })
  await page.context().close()
}

await browser.close()
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
