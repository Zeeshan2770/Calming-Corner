import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, ButtonLink, Card, Chips, LoadingState } from '@/components/ui'
import { useCalmContent } from '@/features/calm/useCalmContent'
import { formatClock } from '@/features/calm/engine'
import { useI18n } from '@/i18n'
import type { Key } from '@/i18n/en'

interface Item { to: string; title: string; summary: string; seconds: number }
function Section({ id, title, items }: { id: string; title: string; items: Item[] }) {
  const { t } = useI18n()
  if (!items.length) return null
  return (
    <section aria-labelledby={`s-${id}`} className="space-y-3">
      <h2 id={`s-${id}`} className="text-xl font-semibold">{title}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(it => (
          <li key={it.to}>
            <Link viewTransition to={it.to} className="block h-full">
              <Card className="h-full hover:border-accent transition !p-5">
                <h3 className="font-semibold">{it.title}</h3>
                <p className="text-sm text-muted mt-1">{it.summary}</p>
                <p className="text-xs text-muted mt-3">{t('common.about', { time: formatClock(it.seconds) })}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function CalmCenter() {
  const { t } = useI18n()
  const { data, isLoading } = useCalmContent()
  const [filter, setFilter] = useState<string[]>([])   // [] = show everything
  if (isLoading || !data) return <LoadingState />
  const wb = (c: string): Item[] => data.wellbeing.filter(w => w.category === c).map(w => ({ to: `/calm/wellbeing/${w.slug}`, title: w.title, summary: w.summary, seconds: w.duration_seconds }))
  const draft = Object.values(data.source).includes('fallback')

  return (
    <div className="space-y-10">
      <header className="space-y-3 max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-semibold">{t('calm.h1')}</h1>
        <p className="text-muted">{t('calm.intro')}</p>
      </header>

      <Card className="flex flex-col md:flex-row md:items-center gap-4 justify-between !border-good">
        <div>
          <h2 className="text-2xl font-semibold">{t('calm.two.h')}</h2>
          <p className="text-muted">{t('calm.two.p')}</p>
        </div>
        <ButtonLink to="/calm/rescue" variant="support">{t('calm.two.btn')}</ButtonLink>
      </Card>

      {draft && <Alert tone="info" title={t('calm.draft.title')}>{t('calm.draft.body')}</Alert>}

      {(() => {
        const all: { id: string; k: Key; items: Item[] }[] = [
          { id: 'breathing', k: 'calm.sec.breathing', items: [
            ...data.breathing.map(b => ({ to: `/calm/breathing/${b.slug}`, title: b.title, summary: b.summary, seconds: b.default_duration_seconds })),
            { to: '/calm/breathing/custom', title: t('calm.custom.t'), summary: t('calm.custom.s'), seconds: 120 },
          ] },
          { id: 'grounding', k: 'calm.sec.grounding', items: data.grounding.map(g => ({ to: `/calm/grounding/${g.slug}`, title: g.title, summary: g.summary, seconds: g.duration_seconds })) },
          { id: 'relaxation', k: 'calm.sec.relaxation', items: wb('relaxation') },
          { id: 'thinking', k: 'calm.sec.thinking', items: wb('thinking_tool') },
          { id: 'emotional', k: 'calm.sec.emotional', items: wb('emotional_regulation') },
        ]
        const sections = all.filter(x => x.items.length > 0)   // a filter only exists for sections that have exercises
        return <>
          <div className="space-y-2">
            <p id="filter-l" className="text-sm font-medium">{t('calm.show')}</p>
            <Chips label={t('calm.show')} single value={filter} onChange={setFilter} options={sections.map(x => ({ value: x.id, label: t(x.k) }))} />
          </div>
          {sections.filter(x => filter.length === 0 || filter[0] === x.id).map(x => <Section key={x.id} id={x.id} title={t(x.k)} items={x.items} />)}
        </>
      })()}

      <p className="text-sm text-muted">{t('calm.worse.pre')}<Link viewTransition className="underline text-ink" to="/get-help">{t('calm.worse.link')}</Link>{t('calm.worse.post')}</p>
    </div>
  )
}
