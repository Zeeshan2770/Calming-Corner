// Optional sound and vibration cues. Both are opt-in and feature-detected.
import type { PhaseKey } from './engine'

let ctx: AudioContext | null = null
export const vibrationSupported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
export const soundSupported = typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window)

/** Must be called from a user gesture (e.g. the Start button). */
export function primeAudio() {
  if (!soundSupported) return
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { /* audio unavailable */ }
}

const FREQ: Record<PhaseKey, number> = { inhale: 330, hold_in: 294, exhale: 247, hold_out: 294 }

export function cue(phase: PhaseKey, opts: { sound: boolean; vibrate: boolean }) {
  if (opts.sound && ctx) {
    try {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
      o.type = 'sine'; o.frequency.value = FREQ[phase]
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.55)
    } catch { /* ignore */ }
  }
  if (opts.vibrate && vibrationSupported) {
    try { navigator.vibrate(phase === 'inhale' ? 40 : phase === 'exhale' ? 80 : 20) } catch { /* ignore */ }
  }
}

/** Stops any vibration in progress. */
export function stopVibration() {
  if (vibrationSupported) { try { navigator.vibrate(0) } catch { /* ignore */ } }
}

/** Frees the audio device when a session ends or the page is left. Safe to call at any time. */
export function releaseAudio() {
  if (!ctx) return
  const c = ctx; ctx = null
  try { void c.close() } catch { /* ignore */ }
}
