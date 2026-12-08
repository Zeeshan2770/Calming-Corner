import { useCallback, useEffect, useRef, useState } from 'react'
import { cue, primeAudio } from './cues'
import { phaseAt, type Phase } from './engine'

export type RunStatus = 'idle' | 'running' | 'paused' | 'done'

export function useBreathing(phases: Phase[], durationSec: number, opts: { sound: boolean; vibrate: boolean }) {
  const [status, setStatus] = useState<RunStatus>('idle')
  const [elapsed, setElapsed] = useState(0)
  const last = useRef(0)

  useEffect(() => {
    if (status !== 'running') return
    last.current = performance.now()
    const id = setInterval(() => {
      const now = performance.now(), dt = (now - last.current) / 1000
      last.current = now
      setElapsed(e => Math.min(durationSec, e + dt))   // only counts time while running
    }, 100)
    return () => clearInterval(id)
  }, [status, durationSec])

  useEffect(() => { if (status === 'running' && elapsed >= durationSec) setStatus('done') }, [elapsed, durationSec, status])

  const pos = phaseAt(phases, Math.min(elapsed, Math.max(0, durationSec - 0.001)))
  const phaseId = `${pos.cycle}-${pos.index}`

  const lastCue = useRef('')
  useEffect(() => {
    if (status !== 'running') { lastCue.current = ''; return }
    if (lastCue.current !== phaseId) { lastCue.current = phaseId; cue(pos.phase.key, opts) }
  }, [status, phaseId, pos.phase.key, opts])

  const start = useCallback(() => { primeAudio(); setElapsed(0); setStatus('running') }, [])
  const pause = useCallback(() => setStatus('paused'), [])
  const resume = useCallback(() => { primeAudio(); setStatus('running') }, [])
  const stop = useCallback(() => { setStatus('idle'); setElapsed(0) }, [])
  return { status, elapsed, pos, start, pause, resume, stop, remaining: Math.max(0, durationSec - elapsed) }
}
