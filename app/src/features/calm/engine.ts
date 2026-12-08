import type { BreathingPattern } from './types'

export type PhaseKey = 'inhale' | 'hold_in' | 'exhale' | 'hold_out'
export interface Phase { key: PhaseKey; seconds: number }

export const PHASE_LABEL: Record<PhaseKey, string> = {
  inhale: 'Breathe in', hold_in: 'Hold', exhale: 'Breathe out', hold_out: 'Hold',
}
export const MAX_PHASE_SECONDS = 12

const clamp = (n: number | undefined, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(n as number) ? (n as number) : 0))

/** Always returns a safe, bounded pattern (inhale and exhale at least 1s). */
export function sanitizePattern(p: BreathingPattern): Required<BreathingPattern> {
  return {
    inhale: clamp(p.inhale, 1, MAX_PHASE_SECONDS), hold_in: clamp(p.hold_in, 0, MAX_PHASE_SECONDS),
    exhale: clamp(p.exhale, 1, MAX_PHASE_SECONDS), hold_out: clamp(p.hold_out, 0, MAX_PHASE_SECONDS),
  }
}

/** Beginner mode: no breath holds, gentler lengths. */
export function beginnerPattern(p: BreathingPattern): Required<BreathingPattern> {
  const s = sanitizePattern(p)
  const inhale = Math.min(s.inhale, 4)
  return { inhale, hold_in: 0, exhale: Math.max(inhale, Math.min(s.exhale, 6)), hold_out: 0 }
}

export function toPhases(p: BreathingPattern): Phase[] {
  const s = sanitizePattern(p)
  return ([['inhale', s.inhale], ['hold_in', s.hold_in], ['exhale', s.exhale], ['hold_out', s.hold_out]] as [PhaseKey, number][])
    .filter(([, sec]) => sec > 0).map(([key, seconds]) => ({ key, seconds }))
}

export interface PhasePosition { index: number; phase: Phase; into: number; remaining: number; cycle: number }

export function phaseAt(phases: Phase[], elapsed: number): PhasePosition {
  const cycleLen = phases.reduce((a, p) => a + p.seconds, 0)
  const cycle = Math.floor(elapsed / cycleLen)
  let t = elapsed - cycle * cycleLen
  for (let i = 0; i < phases.length; i++) {
    if (t < phases[i].seconds) return { index: i, phase: phases[i], into: t, remaining: phases[i].seconds - t, cycle }
    t -= phases[i].seconds
  }
  const last = phases.length - 1
  return { index: last, phase: phases[last], into: phases[last].seconds, remaining: 0, cycle }
}

/** Circle size the phase is heading towards (1 = full, 0.55 = small). */
export const targetScale = (k: PhaseKey) => (k === 'inhale' || k === 'hold_in' ? 1 : 0.55)

export const formatClock = (s: number) => {
  const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
