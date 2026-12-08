import { useRef, type CSSProperties, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, DoorOpen, EyeOff, HeartHandshake, Info, LifeBuoy, MessageCircleHeart, ShieldCheck, Timer, Wind } from 'lucide-react'
import { ButtonLink, Reveal, SectionHeading, spotlight } from '@/components/ui'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { feelingIcon } from '@/features/guidance/FeelingIcons'
import { useI18n } from '@/i18n'
import type { Key } from '@/i18n/en'

// Each feeling id exists in features/guidance/recommendations. The Feeling page opens with it selected.
// Choosing one only navigates. Nothing is saved or sent.
const feelings: { id: string; k: Key }[] = [
  { id: 'overwhelmed', k: 'home.feel.overwhelmed' },
  { id: 'anxious', k: 'home.feel.anxious' },
  { id: 'sad', k: 'home.feel.low' },
  { id: 'okay', k: 'home.feel.okay' },
  { id: 'unsure', k: 'home.feel.unsure' },
]

const arrow = <ArrowRight aria-hidden size={18} className="rtl:rotate-180" />

/** Hero centrepiece: a breathing orb, a glass disc overlapping it, a slow orbit, and three real shortcuts floating around it.
 *  The pointer moves the layers a few pixels at different depths (mouse only, and never when motion is reduced). */
function HeroVisual() {
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = box.current
    if (!el || reduced || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--px', String(((e.clientX - r.left) / r.width - 0.5) * 2))
    el.style.setProperty('--py', String(((e.clientY - r.top) / r.height - 0.5) * 2))
  }
  const leave = () => { box.current?.style.setProperty('--px', '0'); box.current?.style.setProperty('--py', '0') }
  const depth = (n: number): CSSProperties => ({ translate: `calc(var(--px, 0) * ${n}px) calc(var(--py, 0) * ${n}px)`, transition: 'translate .9s var(--ease-out)' })
  return (
    <div ref={box} onPointerMove={move} onPointerLeave={leave} className="relative mx-auto aspect-square w-full max-w-[19rem] sm:max-w-[30rem] lg:max-w-[34rem]">
      <div aria-hidden className="absolute inset-[4%] rounded-full" style={{ background: 'radial-gradient(closest-side, rgb(var(--violet) / .4), rgb(var(--indigo) / .16) 55%, transparent 74%)', ...depth(-10) }} />
      <svg aria-hidden focusable="false" viewBox="0 0 100 100" className="ring-turn absolute inset-0 h-full w-full">
        <circle cx="50" cy="50" r="47.5" fill="none" strokeWidth=".35" strokeDasharray=".5 2.5" strokeLinecap="round" style={{ stroke: 'rgb(var(--accent) / .65)' }} />
        <circle cx="50" cy="50" r="38" fill="none" strokeWidth=".3" strokeDasharray="1.2 3.6" strokeLinecap="round" style={{ stroke: 'rgb(var(--sky) / .55)' }} />
        <circle cx="50" cy="2.5" r="1.1" style={{ fill: 'rgb(var(--accent))' }} /><circle cx="12" cy="68" r=".8" style={{ fill: 'rgb(var(--sky))' }} />
      </svg>
      <div aria-hidden className="absolute inset-[22%]" style={depth(16)}>
        <div className="orb-breathe relative h-full w-full rounded-full" style={{
          background: 'radial-gradient(circle at 30% 24%, rgb(255 255 255 / .55) 0, transparent 34%), radial-gradient(circle at 42% 42%, rgb(var(--violet)), rgb(var(--indigo)) 70%, rgb(var(--sky)) 100%)',
          boxShadow: '0 50px 100px -34px rgb(var(--glow) / .8), inset 0 -26px 60px rgb(var(--indigo) / .55), inset 0 10px 30px rgb(255 255 255 / .22)',
        }} />
      </div>
      <div aria-hidden className="glass glass-medium absolute bottom-[7%] right-[6%] h-[44%] w-[44%] rounded-full" style={depth(26)} />
      {[['18%', '20%', '0s'], ['78%', '16%', '1.6s'], ['90%', '52%', '3.1s'], ['10%', '76%', '2.2s'], ['58%', '94%', '4s']].map(([l, tp, d]) => (
        <span key={l + tp} aria-hidden className="twinkle absolute h-1 w-1 rounded-full bg-accent" style={{ left: l, top: tp, '--d': d } as CSSProperties} />
      ))}

      <Link viewTransition to="/calm/rescue" className="float-a glass glass-medium group absolute end-0 top-[5%] flex max-w-[64%] items-start gap-3 rounded-2xl p-3.5 sm:max-w-[52%] sm:p-4">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/20 text-accent"><Timer size={18} /></span>
        <span className="min-w-0"><span className="block text-sm font-semibold leading-snug">{t('home.q.reset')}</span><span className="mt-0.5 hidden text-xs leading-snug text-muted sm:block">{t('home.q.resetText')}</span></span>
      </Link>
      <Link viewTransition to="/talk" className="float-c glass glass-medium absolute start-0 top-[38%] hidden items-center gap-2.5 rounded-full py-2 ps-2.5 pe-4 sm:flex">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-good/20 text-good"><MessageCircleHeart size={16} /></span>
        <span className="text-sm font-semibold">{t('home.q.talk')}</span>
      </Link>
      <div className="float-b glass glass-medium absolute bottom-[3%] start-[2%] flex max-w-[66%] items-start gap-2.5 rounded-2xl p-3.5 sm:max-w-[48%]">
        <ShieldCheck aria-hidden size={18} className="mt-0.5 shrink-0 text-accent" />
        <p className="text-xs leading-snug sm:text-sm">{t('home.trust.1')}</p>
      </div>
    </div>
  )
}

const tileLink = 'group block h-full rounded-card focus-visible:outline-offset-4'

export default function Home() {
  const { t } = useI18n()
  const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
  return (
    <div className="space-y-20 md:space-y-28">
      {/* ---------- hero ---------- */}
      <section className="grid items-center gap-10 py-2 md:py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-6">
        <div className="space-y-8">
          <div className="space-y-5">
            <h1 className="rise text-[clamp(2.4rem,5.6vw,4.4rem)] font-semibold leading-[1.06] tracking-[-0.025em]" style={d(0)}>{t('home.h1')}</h1>
            <p className="rise measure text-[clamp(1.1rem,1.6vw,1.35rem)] text-muted" style={d(120)}>{t('home.sub')}</p>
          </div>
          <div className="rise space-y-3" style={d(240)}>
            <ButtonLink to="/get-help" variant="support" iconRight={arrow} className="w-full text-lg !px-8 !py-4 sm:w-auto">{t('home.support')}</ButtonLink>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/learn" variant="secondary">{t('home.learn')}</ButtonLink>
              <ButtonLink to="/volunteer" variant="secondary">{t('home.volunteer')}</ButtonLink>
            </div>
          </div>
        </div>
        <div className="rise" style={d(180)}><HeroVisual /></div>
      </section>

      {/* ---------- feeling check-in ---------- */}
      <Reveal as="section" aria-labelledby="feel-h">
        <div className="space-y-8">
          <SectionHeading id="feel-h" title={t('home.feel.h')}>{t('home.feel.note')}</SectionHeading>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {feelings.map((f, i) => {
              const Icon = feelingIcon(f.id)
              return (
                <li key={f.id} className={i === feelings.length - 1 ? 'col-span-2 sm:col-span-1' : ''}>
                  <Link viewTransition to={`/feeling?f=${f.id}`} onPointerMove={spotlight}
                    className="glass glass-medium glass-lift group flex h-full min-h-[8.5rem] flex-col justify-between gap-6 rounded-card p-5 transition-transform duration-200 ease-out active:scale-[0.98]">
                    <span aria-hidden className="grid h-11 w-11 place-items-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/25 transition duration-300 group-hover:bg-accent group-hover:text-accent-ink group-hover:ring-transparent"><Icon size={22} strokeWidth={1.75} /></span>
                    <span className="flex items-center justify-between gap-2 font-display text-lg font-semibold leading-tight">{t(f.k)}<ArrowRight aria-hidden size={16} className="shrink-0 text-muted opacity-0 transition duration-300 group-hover:translate-x-0.5 group-hover:opacity-100 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" /></span>
                  </Link>
                </li>
              )
            })}
          </ul>
          <p><Link viewTransition className="btn btn-quiet inline-flex min-h-[44px] items-center" to="/not-sure">{t('home.feel.dunno')}</Link></p>
        </div>
      </Reveal>

      {/* ---------- ways in: asymmetric grid ---------- */}
      <Reveal as="section" aria-label={t('home.quick.label')}>
        <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-[auto_auto_auto]">
          <Link viewTransition to="/calm/rescue" className={`${tileLink} lg:col-span-7 lg:row-span-2`} onPointerMove={spotlight}>
            <div className="glass glass-medium glass-lift relative flex h-full min-h-[20rem] flex-col justify-between overflow-hidden rounded-card p-7 sm:p-9">
              <div aria-hidden className="pointer-events-none absolute -end-16 -top-10 h-72 w-72 sm:h-96 sm:w-96">
                <div className="orb-breathe absolute inset-[14%] rounded-full" style={{ background: 'radial-gradient(circle at 32% 26%, rgb(255 255 255 / .5) 0, transparent 32%), radial-gradient(circle at 42% 42%, rgb(var(--violet)), rgb(var(--indigo)) 75%, rgb(var(--sky)))', boxShadow: '0 40px 80px -30px rgb(var(--glow) / .8), inset 0 -20px 50px rgb(var(--indigo) / .5)' }} />
                <div className="absolute inset-0 rounded-full border border-accent/30" /><div className="absolute inset-[-8%] rounded-full border border-accent/15" />
              </div>
              <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-accent/20 text-accent ring-1 ring-accent/30"><Timer aria-hidden size={24} /></span>
              <div className="relative max-w-sm space-y-3">
                <h2 className="font-display text-[clamp(1.6rem,2.8vw,2.25rem)] font-semibold leading-tight">{t('home.q.reset')}</h2>
                <p className="text-muted">{t('home.q.resetText')}</p>
                <span className="inline-flex items-center gap-2 font-semibold text-accent transition-[gap] duration-300 group-hover:gap-3">{t('home.support')}<ArrowRight aria-hidden size={18} className="rtl:rotate-180" /></span>
              </div>
            </div>
          </Link>

          <Link viewTransition to="/calm" className={`${tileLink} lg:col-span-5`} onPointerMove={spotlight}>
            <div className="glass glass-medium glass-lift relative flex h-full min-h-[11rem] items-end justify-between gap-4 overflow-hidden rounded-card p-6">
              <div aria-hidden className="absolute -end-10 -top-10 h-44 w-44">
                {[100, 72, 44].map((s, i) => <span key={s} className="absolute rounded-full border border-sky/40 transition-transform duration-700 ease-out group-hover:scale-110" style={{ inset: `${(100 - s) / 2}%`, transitionDelay: `${i * 60}ms` }} />)}
                <span className="absolute inset-[40%] rounded-full bg-sky/50 blur-[2px]" />
              </div>
              <div className="relative space-y-1.5"><Wind aria-hidden size={22} className="text-sky" /><h2 className="font-display text-xl font-semibold">{t('home.q.calm')}</h2><p className="max-w-[16rem] text-sm text-muted">{t('home.q.calmText')}</p></div>
            </div>
          </Link>

          <Link viewTransition to="/talk" className={`${tileLink} lg:col-span-5`} onPointerMove={spotlight}>
            <div className="glass glass-medium glass-lift relative flex h-full min-h-[11rem] items-end overflow-hidden rounded-card p-6">
              <div aria-hidden className="absolute end-6 top-6 w-28">
                <span className="absolute end-0 top-0 block h-9 w-20 rounded-2xl rounded-ee-md bg-good/25 ring-1 ring-good/40 transition-transform duration-500 ease-out group-hover:-translate-y-1" />
                <span className="absolute end-9 top-8 block h-9 w-20 rounded-2xl rounded-es-md bg-accent/25 ring-1 ring-accent/40 transition-transform duration-500 ease-out group-hover:translate-y-1" />
              </div>
              <div className="relative space-y-1.5"><MessageCircleHeart aria-hidden size={22} className="text-good" /><h2 className="font-display text-xl font-semibold">{t('home.q.talk')}</h2><p className="max-w-[16rem] text-sm text-muted">{t('home.q.talkText')}</p></div>
            </div>
          </Link>

          <Link viewTransition to="/professional-help" className={`${tileLink} lg:col-span-12`} onPointerMove={spotlight}>
            <div className="glass glass-medium glass-lift relative flex items-center justify-between gap-6 overflow-hidden rounded-card p-6 sm:px-9">
              <div className="relative flex items-center gap-5">
                <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-violet/20 text-violet ring-1 ring-violet/30"><HeartHandshake size={24} /></span>
                <div><h2 className="font-display text-xl font-semibold">{t('home.q.pro')}</h2><p className="text-sm text-muted">{t('home.q.proText')}</p></div>
              </div>
              <ArrowRight aria-hidden size={22} className="shrink-0 text-muted transition duration-300 group-hover:translate-x-1 group-hover:text-ink rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </div>
          </Link>
        </div>
      </Reveal>

      {/* ---------- what to expect ---------- */}
      <Reveal as="section" aria-labelledby="trust-h">
        <div className="space-y-8">
          <SectionHeading id="trust-h" title={t('home.trust.h')} />
          <ul className="glass glass-light grid divide-y divide-line/70 rounded-card md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
            {([['home.trust.1', DoorOpen], ['home.trust.2', Info], ['home.trust.3', EyeOff]] as const).map(([k, Icon]) => (
              <li key={k} className="space-y-4 p-6 sm:p-8">
                <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-accent"><Icon size={20} /></span>
                <p className="text-muted">{t(k)}</p>
              </li>
            ))}
          </ul>
          <p><Link viewTransition className="btn btn-quiet inline-flex min-h-[44px] items-center gap-2" to="/about">{t('home.trust.more')} <BookOpen aria-hidden size={16} /></Link></p>
        </div>
      </Reveal>

      {/* ---------- emergency ---------- */}
      <Reveal as="section" aria-labelledby="danger-h">
        <div className="glass glass-deep relative flex flex-col justify-between gap-6 overflow-hidden rounded-card !border-good/40 p-7 sm:p-9 md:flex-row md:items-center">
          <div aria-hidden className="pointer-events-none absolute -start-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-good/15 blur-3xl" />
          <div className="relative flex gap-5">
            <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-good/20 text-good ring-1 ring-good/40"><LifeBuoy size={24} /></span>
            <div className="space-y-1.5">
              <h2 id="danger-h" className="font-display text-xl font-semibold sm:text-2xl">{t('home.danger.h')}</h2>
              <p className="measure text-muted">{t('home.danger.p')}</p>
            </div>
          </div>
          <ButtonLink to="/get-help" variant="support" className="relative shrink-0">{t('header.getHelp')}</ButtonLink>
        </div>
      </Reveal>

      {/* ---------- closing ---------- */}
      <Reveal as="section">
        <div className="glass glass-deep relative overflow-hidden rounded-[1.75rem] px-6 py-14 text-center sm:px-12 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-1/2 mx-auto h-[28rem] w-[36rem] max-w-full rounded-full bg-violet/25 blur-3xl" />
          <div className="relative mx-auto max-w-2xl space-y-8">
            <h2 className="font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.1] tracking-[-0.03em]">{t('home.sub')}</h2>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink to="/get-help" variant="support" iconRight={arrow} className="w-full !px-8 sm:w-auto">{t('home.support')}</ButtonLink>
              <ButtonLink to="/learn" variant="secondary" className="w-full sm:w-auto">{t('home.learn')}</ButtonLink>
              <ButtonLink to="/volunteer" variant="secondary" className="w-full sm:w-auto">{t('home.volunteer')}</ButtonLink>
            </div>
            <p><Link viewTransition className="btn btn-quiet inline-flex min-h-[44px] items-center" to="/resources">{t('nav.resources')}</Link></p>
          </div>
        </div>
      </Reveal>
    </div>
  )
}
