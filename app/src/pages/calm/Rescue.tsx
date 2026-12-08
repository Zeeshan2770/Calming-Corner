import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Volume2, VolumeX, X } from 'lucide-react'
import { Alert, Button, ButtonLink } from '@/components/ui'
import { QuickExitButton } from '@/features/privacy/QuickExit'
import { primeAudio, soundSupported } from '@/features/calm/cues'
import BreathingSession from '@/features/calm/BreathingSession'
import { toPhases } from '@/features/calm/engine'
import { useCalmContent } from '@/features/calm/useCalmContent'
import { recordUsage } from '@/services/usage'
import { useI18n } from '@/i18n'
import type { Key } from '@/i18n/en'

const STAGES: Key[] = ['rescue.s1', 'rescue.s2', 'rescue.s3', 'rescue.s4', 'rescue.s5']
const GROUND_FALLBACK: Key[] = ['rescue.g1', 'rescue.g2', 'rescue.g3', 'rescue.g4', 'rescue.g5']
const NEEDS: { id: string; k: Key }[] = [
  { id: 'calm', k: 'rescue.n.calm' }, { id: 'talk', k: 'rescue.n.talk' },
  { id: 'pro', k: 'rescue.n.pro' }, { id: 'back', k: 'rescue.n.back' },
  { id: 'unsure', k: 'rescue.n.unsure' },
]

export default function Rescue() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { data } = useCalmContent()
  const [stage, setStage] = useState(0)
  const [gi, setGi] = useState(0)
  const [need, setNeed] = useState<string | null>(null)
  const [sound, setSound] = useState(false)   // off by default; the person opts in
  const phases = useMemo(() => toPhases({ inhale: 4, hold_in: 0, exhale: 6, hold_out: 0 }), [])
  const grounding = data?.grounding.find(g => g.slug === 'five-four-three-two-one')?.steps ?? GROUND_FALLBACK.map(k => t(k))
  const next = () => setStage(s => s + 1)

  const finish = (to: () => void) => { recordUsage('rescue', 'completed'); to() }
  const close = () => (window.history.length > 1 ? nav(-1) : nav('/'))
  const goBack = () => finish(() => (window.history.length > 1 ? nav(-1) : nav('/')))

  const final = [
    { id: 'calm', node: <ButtonLink to="/calm" variant="secondary" onClick={() => recordUsage('rescue', 'completed')}>{t('rescue.f.calm')}</ButtonLink> },
    { id: 'talk', node: <ButtonLink to="/talk" variant="secondary" onClick={() => recordUsage('rescue', 'completed')}>{t('rescue.f.talk')}</ButtonLink> },
    { id: 'pro', node: <ButtonLink to="/professional-help" variant="secondary" onClick={() => recordUsage('rescue', 'completed')}>{t('rescue.f.pro')}</ButtonLink> },
    { id: 'back', node: <Button variant="secondary" onClick={goBack}>{t('rescue.f.back')}</Button> },
  ]
  const preferred = need === 'unsure' ? 'calm' : need
  const ordered = [...final].sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred))

  // AppLayout skips its page-enter animation on this route, because a transform animation would trap this fixed overlay.
  return (
    <div className="immersive-bg fixed inset-0 z-[45] overflow-y-auto">
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-[12%] mx-auto h-[min(70vw,28rem)] w-[min(70vw,28rem)]">
        <div className="orb-breathe h-full w-full rounded-full opacity-35" style={{ background: 'radial-gradient(circle at 32% 26%, rgb(255 255 255 / .4) 0, transparent 32%), radial-gradient(circle at 42% 42%, rgb(var(--violet)), rgb(var(--indigo)) 72%, rgb(var(--sky)))', filter: 'blur(18px)' }} />
      </div>
      <div className="relative mx-auto flex min-h-full max-w-xl flex-col gap-5 px-4 pb-8 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={close} className="grid min-h-[44px] min-w-[44px] place-items-center rounded-full border border-line-strong/60 text-muted transition duration-200 hover:border-accent/60 hover:text-ink"><X aria-hidden size={18} /><span className="sr-only">Close</span></button>
          <div className="flex items-center gap-2">
            <button type="button" aria-pressed={sound} disabled={!soundSupported} onClick={() => { if (!sound) primeAudio(); setSound(v => !v) }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong/60 px-4 text-sm transition duration-200 hover:border-accent/60 aria-pressed:border-accent aria-pressed:bg-accent/15 disabled:opacity-40">
              {sound ? <Volume2 aria-hidden size={16} /> : <VolumeX aria-hidden size={16} />}{sound ? 'Sound on' : 'Sound off'}
            </button>
            <QuickExitButton compact />
            <Link viewTransition to="/get-help" className="btn btn-support inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-semibold">{t('header.getHelp')}</Link>
          </div>
        </div>
        <p className="text-center text-sm text-muted" aria-live="polite">{t('rescue.stepOf', { i: stage + 1, n: STAGES.length, name: t(STAGES[stage]) })}</p>
        <div role="progressbar" aria-label={t('rescue.progress')} aria-valuemin={1} aria-valuemax={STAGES.length} aria-valuenow={stage + 1} className="flex gap-1.5">
          {STAGES.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-700 ease-out ${i <= stage ? 'bg-good shadow-[0_0_12px_rgb(var(--good)/0.6)]' : 'bg-surface-2'}`} />)}
        </div>

        <div key={stage} className="glass glass-deep min-h-[22rem] space-y-6 rounded-[1.75rem] p-6 sm:p-9 [animation:modal-in_.5s_var(--ease-out)_both]">
          {stage === 0 && (
            <div className="space-y-5 py-6 text-center">
              <h1 className="text-[clamp(2rem,5vw,2.75rem)] font-semibold">{t('rescue.h1')}</h1>
              <p className="text-lg text-muted">{t('rescue.p1')}</p>
              <p className="text-muted">{t('rescue.p2')}</p>
              <Button onClick={next} className="!px-8">{t('rescue.ready')}</Button>
            </div>
          )}
          {stage === 1 && (
            <div className="space-y-3">
              <h1 className="text-center text-2xl font-semibold">{t('rescue.breathe')}</h1>
              <BreathingSession phases={phases} durationSec={60} sound={sound} vibrate={false} autoStart onDone={next} onSkip={next} skipLabel={t('session.skip')} />
              <p className="text-center text-sm text-muted">{t('rescue.dizzy')}</p>
            </div>
          )}
          {stage === 2 && (
            <div className="space-y-6 py-4 text-center">
              <h1 className="text-2xl font-semibold">{t('rescue.look')}</h1>
              <p className="text-sm text-muted">{t('step.of', { i: gi + 1, n: grounding.length })}</p>
              <p key={gi} className="text-[clamp(1.5rem,3.5vw,2rem)] font-semibold leading-snug [animation:modal-in_.4s_var(--ease-out)_both]" data-testid="ground-step">{grounding[gi]}</p>
              <div className="flex justify-center gap-3">
                {gi > 0 && <Button variant="ghost" onClick={() => setGi(gi - 1)}>{t('step.back')}</Button>}
                {gi < grounding.length - 1 ? <Button onClick={() => setGi(gi + 1)}>{t('rescue.next')}</Button> : <Button onClick={next}>{t('rescue.doneBtn')}</Button>}
              </div>
            </div>
          )}
          {stage === 3 && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold">{t('rescue.need.h')}</h1>
              <div className="grid gap-2">
                {NEEDS.map(n => <Button key={n.id} variant="secondary" className="justify-start text-start" onClick={() => { setNeed(n.id); next() }}>{t(n.k)}</Button>)}
              </div>
            </div>
          )}
          {stage === 4 && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold">{t('rescue.next.h')}</h1>
              <p className="text-muted">{t('rescue.next.p')}</p>
              <div className="grid gap-2">{ordered.map((o, i) => <div key={o.id} className={i === 0 && need ? 'rounded-full ring-2 ring-good' : ''}>{o.node}</div>)}</div>
            </div>
          )}
        </div>

        <Alert tone="info">{t('rescue.note.pre')}<Link viewTransition className="underline text-ink" to="/get-help">{t('rescue.note.link')}</Link>{t('rescue.note.post')}</Alert>
      </div>
    </div>
  )
}
