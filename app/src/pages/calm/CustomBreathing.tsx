import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Card } from '@/components/ui'
import BreathingPlayer from '@/features/calm/BreathingPlayer'
import { MAX_PHASE_SECONDS, sanitizePattern } from '@/features/calm/engine'

function Num({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (n: number) => void }) {
  const id = `n-${label.replace(/\W/g, '')}`
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label} (seconds)</label>
      <input id={id} type="number" inputMode="numeric" min={min} max={MAX_PHASE_SECONDS} value={value}
        onChange={e => onChange(Number(e.target.value))} className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3" />
    </div>
  )
}

export default function CustomBreathing() {
  const [p, setP] = useState({ inhale: 4, hold_in: 0, exhale: 6, hold_out: 0 })
  const safe = useMemo(() => sanitizePattern(p), [p])
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link viewTransition to="/calm" className="text-sm text-muted underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>Calm Center</Link>
      <h1 className="text-3xl font-semibold">Custom breathing timer</h1>
      <p className="text-muted">Choose lengths that feel comfortable. Shorter is fine. If you are unsure, start with 4 in and 6 out.</p>
      <Card className="grid grid-cols-2 gap-4">
        <Num label="Breathe in" value={p.inhale} min={1} onChange={n => setP({ ...p, inhale: n })} />
        <Num label="Hold" value={p.hold_in} min={0} onChange={n => setP({ ...p, hold_in: n })} />
        <Num label="Breathe out" value={p.exhale} min={1} onChange={n => setP({ ...p, exhale: n })} />
        <Num label="Hold (after out)" value={p.hold_out} min={0} onChange={n => setP({ ...p, hold_out: n })} />
        <p className="col-span-2 text-sm text-muted">Using: in {safe.inhale}s, hold {safe.hold_in}s, out {safe.exhale}s, hold {safe.hold_out}s. Values are kept between 0 and {MAX_PHASE_SECONDS} seconds.</p>
      </Card>
      <BreathingPlayer slug={`custom-${safe.inhale}-${safe.hold_in}-${safe.exhale}-${safe.hold_out}`} pattern={safe} defaultDuration={120}
        safetyNote="Stop if you feel dizzy, uncomfortable or more distressed, and return to normal breathing." />
    </div>
  )
}
