import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, ButtonLink, Chip } from '@/components/ui'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useI18n } from '@/i18n'
import { QuickExitButton } from '@/features/privacy/QuickExit'
import { releaseAudio, stopVibration } from './cues'
import { formatClock, targetScale, type Phase } from './engine'
import Orb, { type OrbStyle } from './Orb'
import { useBreathing } from './useBreathing'

interface Props {
  phases: Phase[]; durationSec: number; sound: boolean; vibrate: boolean
  autoStart?: boolean; onDone?: () => void; doneLabel?: string
  orbStyle?: OrbStyle
  /** Extra "skip" action (used by the 2-minute reset). Shown on the start view and inside the full-screen view. */
  onSkip?: () => void; skipLabel?: string
  /** Show the "How do you feel now?" question when the exercise finishes. Nothing is saved or sent. */
  checkIn?: boolean
}

type Breathing = ReturnType<typeof useBreathing>

/** Gentle, optional check-in. The answer stays on this screen: it is not saved or sent anywhere. */
function CheckIn() {
  const { t } = useI18n()
  const [v, setV] = useState<'better' | 'same' | 'worse' | null>(null)
  return (
    <div className="space-y-3 text-center" role="group" aria-labelledby="ci-q">
      <p id="ci-q" className="font-semibold">{t('ci.q')} <span className="font-normal text-muted">{t('ci.opt')}</span></p>
      <div className="flex flex-wrap justify-center gap-2">
        <Chip pressed={v === 'better'} onClick={() => setV('better')}>{t('ci.better')}</Chip>
        <Chip pressed={v === 'same'} onClick={() => setV('same')}>{t('ci.same')}</Chip>
        <Chip pressed={v === 'worse'} onClick={() => setV('worse')}>{t('ci.worse')}</Chip>
      </div>
      <div aria-live="polite" className="space-y-3">
        {v === 'better' && <p className="text-muted">{t('ci.betterText')}</p>}
        {v === 'same' && <p className="text-muted">{t('ci.sameText')}</p>}
        {v === 'worse' && (
          <div className="space-y-3">
            <p className="text-muted">{t('ci.worseText')}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink to="/get-help" variant="support">{t('ci.help')}</ButtonLink>
              <ButtonLink to="/talk" variant="secondary">{t('ci.talk')}</ButtonLink>
              <ButtonLink to="/calm/grounding/five-four-three-two-one" variant="secondary">{t('ci.ground')}</ButtonLink>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Distraction-free full-screen view shown while an exercise is running or paused. */
function Immersive({ b, durationSec, orbStyle, reduced, onSkip, skipLabel }: {
  b: Breathing; durationSec: number; orbStyle: OrbStyle; reduced: boolean; onSkip?: () => void; skipLabel: string
}) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const ctrl = useRef<HTMLButtonElement>(null)
  const running = b.status === 'running'

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()           // native modal: focus is contained, the page behind is inert
    ctrl.current?.focus()                      // land on Pause, not on a destructive control
    return () => { if (d?.open) d.close() }
  }, [])

  const key = b.pos.phase.key
  const pct = Math.round((b.elapsed / durationSec) * 100)
  const phasePct = Math.min(100, Math.max(0, (b.pos.into / b.pos.phase.seconds) * 100))

  return (
    <dialog ref={ref} aria-label={t('session.dialog')} onCancel={e => { e.preventDefault(); b.stop() }}
      className="fixed inset-0 z-[60] m-0 h-[100dvh] w-screen max-h-none max-w-none border-0 bg-bg p-0 text-ink">
      <div className="immersive-bg flex h-full flex-col gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={b.stop}>{t('session.stop')}</Button>
          <div className="flex items-center gap-2">
            <QuickExitButton compact />
            <ButtonLink to="/get-help" variant="support">{t('session.needHelp')}</ButtonLink>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <div className="relative grid h-[min(78vw,46vh,24rem)] w-[min(78vw,46vh,24rem)] place-items-center">
            <Orb className="absolute inset-0" style={orbStyle} scale={targetScale(key)} phase={key} seconds={b.pos.phase.seconds} running={running} reduced={reduced} />
            <div className="relative px-6">
              <div className="text-2xl font-semibold md:text-3xl" data-testid="phase-label">{t(`phase.${key}`)}</div>
              <div className="mt-1 text-5xl font-semibold tabular-nums md:text-6xl" aria-hidden>{Math.ceil(b.pos.remaining)}</div>
            </div>
          </div>
          {reduced && (
            <div aria-hidden className="h-2 w-48 overflow-hidden rounded-full bg-surface-2"><div className="h-full bg-accent" style={{ width: `${phasePct}%` }} /></div>
          )}
        </div>

        {/* Screen readers hear the phase once per change, not every second. */}
        <p className="sr-only" aria-live="polite">{running ? t(`phase.${key}`) : t('session.paused')}</p>

        <div className="mx-auto w-full max-w-md space-y-4">
          <div>
            <div className="mb-1 flex justify-between text-sm text-muted"><span dir="ltr">{t('session.clock', { a: formatClock(b.elapsed), b: formatClock(durationSec) })}</span><span dir="ltr">{pct}%</span></div>
            <div role="progressbar" aria-label={t('session.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button ref={ctrl} onClick={running ? b.pause : b.resume} className="min-w-[8rem]">{running ? t('session.pause') : t('session.resume')}</Button>
            {onSkip && <Button variant="ghost" onClick={onSkip}>{skipLabel}</Button>}
          </div>
          <p className="text-center text-sm text-muted">{t('session.hint')}</p>
        </div>
      </div>
    </dialog>
  )
}

/** Start view and finish view for a breathing exercise. While it runs, a full-screen view takes over. */
export default function BreathingSession({ phases, durationSec, sound, vibrate, autoStart, onDone, doneLabel, orbStyle = 'circle', onSkip, skipLabel, checkIn }: Props) {
  const { t } = useI18n()
  const opts = useMemo(() => ({ sound, vibrate }), [sound, vibrate])
  const b = useBreathing(phases, durationSec, opts)
  const reduced = useReducedMotion()
  const active = b.status === 'running' || b.status === 'paused'
  const done = b.status === 'done'
  const startRef = useRef<HTMLButtonElement>(null)
  const wasActive = useRef(false)

  useEffect(() => { if (autoStart) b.start() }, [autoStart])           // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (b.status === 'done') onDone?.() }, [b.status])  // eslint-disable-line react-hooks/exhaustive-deps
  // When the full-screen view closes, put focus back on the Start button so keyboard users are not lost.
  useEffect(() => { if (wasActive.current && !active) startRef.current?.focus(); wasActive.current = active }, [active])
  useEffect(() => { if (!active) stopVibration() }, [active])
  useEffect(() => () => { stopVibration(); releaseAudio() }, [])        // free the audio device when leaving

  if (active) return (
    <>
      <p className="py-8 text-center text-muted">{t('session.open')}</p>
      <Immersive b={b} durationSec={durationSec} orbStyle={orbStyle} reduced={reduced} onSkip={onSkip} skipLabel={skipLabel ?? t('session.skip')} />
    </>
  )

  const pct = done ? 100 : 0
  return (
    <div className="space-y-5">
      <div className="grid place-items-center py-4">
        <div className="relative grid h-[17rem] w-[17rem] place-items-center">
          <Orb className="absolute inset-0" style={orbStyle} scale={done ? 0.8 : 0.55} phase="idle" seconds={0.4} running={false} reduced={reduced} />
          <div className="relative text-center"><div className="text-2xl font-semibold" data-testid="phase-label">{done ? t('session.done') : t('session.ready')}</div></div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">{done ? t('session.finished') : ''}</p>

      <div>
        <div className="mb-1 flex justify-between text-sm text-muted"><span dir="ltr">{t('session.clock', { a: formatClock(done ? durationSec : 0), b: formatClock(durationSec) })}</span><span dir="ltr">{pct}%</span></div>
        <div role="progressbar" aria-label={t('session.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-2 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Button ref={startRef} onClick={b.start}>{done ? (doneLabel ?? t('session.startAgain')) : t('session.start')}</Button>
        {onSkip && <Button variant="ghost" onClick={onSkip}>{skipLabel ?? t('session.skip')}</Button>}
      </div>
      {done && checkIn && <CheckIn />}
    </div>
  )
}
