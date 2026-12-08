import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, Chip } from '@/components/ui'
import { GET_HELP, STRONGEST, WOULD_HELP } from '@/features/guidance/recommendations'

export default function NotSure() {
  const [strong, setStrong] = useState<string | null>(null)
  const [help, setHelp] = useState<string | null>(null)
  const s = STRONGEST.find(x => x.id === strong), h = WOULD_HELP.find(x => x.id === help)
  const recs = h ? [h.primary, ...(s?.recs ?? []).filter(r => r.to !== h.primary.to)].slice(0, 3) : []
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">It's okay not to know</h1>
        <p className="text-muted">Two quick questions, then some ideas. Nothing is saved, and there are no wrong answers.</p>
      </header>

      <section className="space-y-3" aria-labelledby="q1">
        <h2 id="q1" className="text-xl font-semibold">1. What feels strongest right now?</h2>
        <div role="group" aria-labelledby="q1" className="flex flex-wrap gap-2">{STRONGEST.map(x => <Chip key={x.id} pressed={x.id === strong} onClick={() => setStrong(x.id)}>{x.label}</Chip>)}</div>
      </section>

      {strong && (
        <section className="space-y-3" aria-labelledby="q2">
          <h2 id="q2" className="text-xl font-semibold">2. What would help?</h2>
          <div role="group" aria-labelledby="q2" className="flex flex-wrap gap-2">{WOULD_HELP.map(x => <Chip key={x.id} pressed={x.id === help} onClick={() => setHelp(x.id)}>{x.label}</Chip>)}</div>
        </section>
      )}

      {recs.length > 0 && (
        <section aria-live="polite" className="space-y-3">
          <h2 className="text-xl font-semibold">Here's where we'd start</h2>
          <ul className="space-y-3">{recs.map((r, i) => (
            <li key={r.to}><Link viewTransition to={r.to} className="block"><Card className={`hover:border-accent transition !p-5 ${i === 0 ? '!border-good' : ''}`}>
              <p className="font-semibold">{r.label}</p><p className="text-sm text-muted">{r.why}</p></Card></Link></li>
          ))}</ul>
          <Button variant="ghost" onClick={() => { setStrong(null); setHelp(null) }}>Start again</Button>
        </section>
      )}
      <Alert tone="info">If you may be in danger or at risk of harming yourself, <Link viewTransition className="underline text-ink" to={GET_HELP.to}>get help now</Link>.</Alert>
    </div>
  )
}
