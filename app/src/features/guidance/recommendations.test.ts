import { describe, expect, it } from 'vitest'
import seed from '@/features/calm/seedContent.json'
import { ALL_RECS, FEELINGS, STRONGEST, WOULD_HELP } from './recommendations'

const known = new Set([
  ...seed.breathing.map(x => `/calm/breathing/${x.slug}`), ...seed.grounding.map(x => `/calm/grounding/${x.slug}`),
  ...seed.wellbeing.map(x => `/calm/wellbeing/${x.slug}`),
  '/calm', '/calm/rescue', '/talk', '/trusted-contacts', '/safe-plan', '/journal', '/mood', '/learn', '/professional-help', '/get-help',
])

describe('guidance recommendations', () => {
  it('every recommended link points to a real page or seeded exercise', () => {
    for (const r of ALL_RECS) expect(known.has(r.to), `${r.label} -> ${r.to}`).toBe(true)
  })
  it('covers every feeling in the spec', () => { expect(FEELINGS).toHaveLength(11) })
  it('every option leads somewhere', () => {
    for (const f of FEELINGS) expect(f.recs.length).toBeGreaterThan(0)
    for (const s of STRONGEST) expect(s.recs.length).toBeGreaterThan(0)
    expect(WOULD_HELP).toHaveLength(6)
  })
  it('wording never diagnoses', () => {
    const text = JSON.stringify([FEELINGS, STRONGEST, WOULD_HELP, ALL_RECS]).toLowerCase()
    for (const w of ['disorder', 'diagnos', 'you have depression', 'you have anxiety']) expect(text.includes(w)).toBe(false)
  })
  it('people who need to talk or want professional help always see crisis help too', () => {
    for (const id of ['talk', 'pro']) expect(FEELINGS.find(f => f.id === id)!.recs.some(r => r.to === '/get-help')).toBe(true)
  })
})
