import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { Alert, Button, Card, SectionHeading } from '@/components/ui'
import { feelingIcon } from '@/features/guidance/FeelingIcons'
import { FEELINGS, GET_HELP } from '@/features/guidance/recommendations'

export default function Feeling() {
  // ?f=<feeling id> (from the Home shortcuts) opens with that feeling selected. Unknown values are ignored.
  const [params] = useSearchParams()
  const [id, setId] = useState<string | null>(() => { const q = params.get('f'); return FEELINGS.some(x => x.id === q) ? q : null })
  const f = FEELINGS.find(x => x.id === id)
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <header className="space-y-3">
        <h1 className="text-[clamp(1.9rem,4vw,2.75rem)] font-semibold">How are you feeling?</h1>
        <p className="text-muted text-lg measure">Pick what is closest. We'll suggest some places to start. This isn't a test or an assessment, and nothing you choose is saved.</p>
      </header>
      <div role="group" aria-label="Feelings" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {FEELINGS.map(x => {
          const Icon = feelingIcon(x.id), on = x.id === id
          return (
            <button key={x.id} type="button" aria-pressed={on} onClick={() => setId(x.id)}
              className={`glass glass-medium group relative flex min-h-[7.5rem] flex-col items-start justify-between gap-4 rounded-card p-4 text-start transition duration-300 ease-out active:scale-[0.98] ${on ? '!border-accent !bg-accent/15 shadow-[0_0_0_1px_rgb(var(--accent)/0.5),0_18px_40px_-20px_rgb(var(--glow)/0.8)]' : 'hover:-translate-y-0.5 hover:!border-accent/50'}`}>
              <span aria-hidden className={`grid h-10 w-10 place-items-center rounded-xl ring-1 transition duration-300 ${on ? 'bg-accent text-accent-ink ring-transparent' : 'bg-accent/15 text-accent ring-accent/25 group-hover:bg-accent/25'}`}><Icon size={20} strokeWidth={1.75} /></span>
              <span className="font-medium leading-snug">{x.label}</span>
              <span aria-hidden className={`absolute end-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-accent text-accent-ink transition duration-300 ease-out ${on ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}><Check size={14} strokeWidth={3} /></span>
            </button>
          )
        })}
      </div>
      {f && (
        <section aria-live="polite" className="space-y-4 [animation:modal-in_.4s_var(--ease-out)_both]">
          <SectionHeading title="Some places to start" />
          <ul className="space-y-3">
            {f.recs.map(r => (
              <li key={r.to}><Link viewTransition to={r.to} className="group block"><Card interactive glass="medium" className="flex items-center justify-between gap-4 !p-5">
                <span><span className="block font-display font-semibold">{r.label}</span><span className="block text-sm text-muted">{r.why}</span></span>
                <ArrowRight aria-hidden size={20} className="shrink-0 text-muted transition duration-300 group-hover:translate-x-1 group-hover:text-ink rtl:rotate-180" /></Card></Link></li>
            ))}
          </ul>
          <Button variant="ghost" onClick={() => setId(null)}>Choose again</Button>
        </section>
      )}
      <Alert tone="info">Not sure? Try <Link viewTransition className="underline text-ink" to="/not-sure">"I don't know what I need"</Link>. If you may be in danger, <Link viewTransition className="underline text-ink" to={GET_HELP.to}>get help now</Link>.</Alert>
    </div>
  )
}
