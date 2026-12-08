import { describe, expect, it } from 'vitest'
import { beginnerPattern, formatClock, phaseAt, sanitizePattern, toPhases } from './engine'

const box = toPhases({ inhale: 4, hold_in: 4, exhale: 4, hold_out: 4 })

describe('breathing engine', () => {
  it('drops zero-length phases', () => expect(toPhases({ inhale: 4, exhale: 6 }).map(p => p.key)).toEqual(['inhale', 'exhale']))
  it('finds the right phase through a cycle', () => {
    expect(phaseAt(box, 0).phase.key).toBe('inhale')
    expect(phaseAt(box, 4).phase.key).toBe('hold_in')
    expect(phaseAt(box, 9).phase.key).toBe('exhale')
    expect(phaseAt(box, 15.9).phase.key).toBe('hold_out')
  })
  it('wraps into the next cycle and counts cycles', () => {
    const p = phaseAt(box, 16.5)
    expect(p.phase.key).toBe('inhale'); expect(p.cycle).toBe(1); expect(p.remaining).toBeCloseTo(3.5)
  })
  it('never returns an undefined phase at exact boundaries', () => {
    for (let t = 0; t <= 64; t += 0.5) expect(phaseAt(box, t).phase).toBeDefined()
  })
  it('clamps unsafe or invalid patterns', () => {
    const s = sanitizePattern({ inhale: 0, hold_in: -5, exhale: 999, hold_out: NaN })
    expect(s).toEqual({ inhale: 1, hold_in: 0, exhale: 12, hold_out: 0 })
  })
  it('beginner mode removes holds and caps lengths', () => {
    expect(beginnerPattern({ inhale: 8, hold_in: 7, exhale: 12, hold_out: 3 })).toEqual({ inhale: 4, hold_in: 0, exhale: 6, hold_out: 0 })
  })
  it('formats the clock', () => { expect(formatClock(125)).toBe('2:05'); expect(formatClock(0.2)).toBe('0:01'); expect(formatClock(-3)).toBe('0:00') })
})
