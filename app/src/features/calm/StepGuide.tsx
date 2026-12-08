import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Card } from '@/components/ui'
import { useI18n } from '@/i18n'
import { formatClock } from './engine'

type Status = 'idle' | 'running' | 'paused' | 'done'

/** Step-by-step guide with a calm countdown. Steps are self-paced (Back / Next). */
export default function StepGuide({ steps, durationSec, safetyNote }: { steps: string[]; durationSec: number; safetyNote?: string | null }) {
  const { t } = useI18n()
  const [status, setStatus] = useState<Status>('idle')
  const [i, setI] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const last = useRef(0)

  useEffect(() => {
    if (status !== 'running') return
    last.current = performance.now()
    const id = setInterval(() => {
      const n = performance.now(); const dt = (n - last.current) / 1000; last.current = n
      setElapsed(e => Math.min(durationSec, e + dt))
    }, 250)
    return () => clearInterval(id)
  }, [status, durationSec])

  const timeUp = elapsed >= durationSec
  const active = status === 'running' || status === 'paused'
  const stop = () => { setStatus('idle'); setI(0); setElapsed(0) }

  return (
    <div className="space-y-6">
      <Card className="space-y-5">
        {!active && status !== 'done' && (
          <ol className="space-y-3 list-decimal ps-5">{steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
        )}
        {active && (
          <div className="space-y-4 py-4 text-center">
            <p className="text-sm text-muted">{t('step.of', { i: i + 1, n: steps.length })}</p>
            <div aria-hidden className="flex justify-center gap-2">
              {steps.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all duration-300 ${k === i ? 'w-6 bg-accent' : k < i ? 'w-2 bg-accent/60' : 'w-2 bg-surface-2'}`} />)}
            </div>
            <div aria-live="polite" className="flex min-h-[9rem] items-center justify-center">
              <p key={i} className="page-enter measure mx-auto text-2xl font-semibold leading-snug md:text-3xl" data-testid="current-step">{steps[i]}</p>
            </div>
            <p className="text-sm text-muted" aria-live="off">{timeUp ? t('step.timeUp') : t('step.left', { t: formatClock(durationSec - elapsed) })}</p>
          </div>
        )}
        {status === 'done' && (
          <div className="text-center space-y-2 py-4" role="status">
            <p className="text-2xl font-semibold">{t('step.doneH')}</p>
            <p className="text-muted">{t('step.doneP')}</p>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          {(status === 'idle' || status === 'done') && <Button onClick={() => { setI(0); setElapsed(0); setStatus('running') }}>{status === 'done' ? t('session.startAgain') : t('session.start')}</Button>}
          {status === 'running' && <Button variant="secondary" onClick={() => setStatus('paused')}>{t('session.pause')}</Button>}
          {status === 'paused' && <Button onClick={() => setStatus('running')}>{t('session.resume')}</Button>}
          {active && <Button variant="secondary" onClick={stop}>{t('session.stop')}</Button>}
        </div>
        {active && (
          <div className="flex justify-center gap-3">
            <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>{t('step.back')}</Button>
            {i < steps.length - 1
              ? <Button variant="ghost" onClick={() => setI(i + 1)}>{t('step.next')}</Button>
              : <Button variant="ghost" onClick={() => setStatus('done')}>{t('step.finish')}</Button>}
          </div>
        )}
      </Card>
      {safetyNote && <Alert tone="warn" title={t('set.gently')}>{safetyNote}</Alert>}
    </div>
  )
}
