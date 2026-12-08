import { describe, expect, it } from 'vitest'
import { canWrite, NEXT, readinessChecks } from './logic'

describe('support logic', () => {
  it('chat cannot start with anything missing', () => {
    const all = { published_hotlines: 1, supervisors: 1, published_training: 1, available_volunteers: 1, safeguarding_staff: 1 }
    expect(readinessChecks(all).ready).toBe(true)
    for (const k of Object.keys(all) as (keyof typeof all)[]) expect(readinessChecks({ ...all, [k]: 0 }).ready).toBe(false)
  })
  it('writing is only possible in live states', () => {
    expect(['assigned', 'active', 'escalated'].every(s => canWrite(s as never))).toBe(true)
    expect(['waiting', 'paused', 'completed', 'closed'].some(s => canWrite(s as never))).toBe(false)
  })
  it('escalated sessions have no user/volunteer transitions (staff resolve them)', () => { expect(NEXT.escalated).toEqual([]) })
})
