import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Badge, ButtonLink, EmptyState, LoadingState } from '@/components/ui'
import { useCalmContent } from '@/features/calm/useCalmContent'
import BreathingPlayer from '@/features/calm/BreathingPlayer'
import StepGuide from '@/features/calm/StepGuide'
import { formatClock } from '@/features/calm/engine'
import { recordUsage } from '@/services/usage'
import { usePageSeo } from '@/features/seo/SeoManager'

export default function ExercisePage() {
  const { kind, slug } = useParams()
  const { data, isLoading } = useCalmContent()

  useEffect(() => { if (kind && slug && (kind === 'breathing' || kind === 'grounding' || kind === 'wellbeing')) recordUsage(kind, slug) }, [kind, slug])
  const found = data && (kind === 'breathing' ? data.breathing.find(b => b.slug === slug) : kind === 'grounding' ? data.grounding.find(g => g.slug === slug) : kind === 'wellbeing' ? data.wellbeing.find(g => g.slug === slug) : undefined)
  // Exercises that only exist as the built-in saved copy (not yet published in the database) are not offered to search engines.
  const published = !!found && data.source[kind as 'breathing' | 'grounding' | 'wellbeing'] !== 'fallback'
  usePageSeo(found ? { title: found.title, description: found.summary, forceNoindex: !published, trail: [{ name: 'Calm Center', path: '/calm' }] } : data ? { forceNoindex: true, title: 'Exercise not found' } : null)
  if (isLoading || !data) return <LoadingState />

  const breathing = kind === 'breathing' ? data.breathing.find(b => b.slug === slug) : undefined
  const guided = kind === 'grounding' ? data.grounding.find(g => g.slug === slug) : kind === 'wellbeing' ? data.wellbeing.find(g => g.slug === slug) : undefined
  const ex = breathing ?? guided
  if (!ex) return <EmptyState title="We couldn't find that exercise" action={<ButtonLink to="/calm">Back to Calm Center</ButtonLink>} />

  const seconds = breathing ? breathing.default_duration_seconds : guided!.duration_seconds
  const fromFallback = data.source[kind as 'breathing' | 'grounding' | 'wellbeing'] === 'fallback'

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link viewTransition to="/calm" className="text-sm text-muted underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>Calm Center</Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">{ex.title}</h1>
        <div className="flex flex-wrap gap-2"><Badge icon="◷">About {formatClock(seconds)}</Badge>{fromFallback && <Badge tone="warn" icon="?">Awaiting review</Badge>}</div>
      </header>

      <section className="space-y-2">
        <h2 className="font-semibold">What it is</h2><p className="text-muted">{ex.summary}</p>
        {ex.when_useful && <><h2 className="font-semibold pt-2">When it may be useful</h2><p className="text-muted">{ex.when_useful}</p></>}
      </section>

      {breathing
        ? <>
            <BreathingPlayer slug={breathing.slug} pattern={breathing.pattern} defaultDuration={breathing.default_duration_seconds} safetyNote={breathing.safety_note} />
            <section className="space-y-2"><h2 className="font-semibold">How it works</h2><ol className="list-decimal ps-5 space-y-1 text-muted">{breathing.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></section>
          </>
        : <StepGuide steps={guided!.steps} durationSec={guided!.duration_seconds} safetyNote={guided!.safety_note} />}

      <Alert tone="info">This is a calming tool, not treatment. If you feel worse or unsafe, stop and <Link viewTransition className="underline text-ink" to="/get-help">get help now</Link>.</Alert>
    </div>
  )
}
