import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Alert, Card, Chip, EmptyState, LoadingState, Reveal } from '@/components/ui'
import { useArticleCategories, useArticles } from '@/features/content/hooks'
import { friendlyError } from '@/lib/errors'
import { fmtDate } from '@/utils/date'
import { PATHS } from '@/features/seo/pages'

export default function Library() {
  const arts = useArticles(), cats = useArticleCategories()
  const [cat, setCat] = useState<string>('')
  const list = (arts.data ?? []).filter(a => !cat || a.category_id === cat)
  const usedCats = (cats.data ?? []).filter(c => arts.data?.some(a => a.category_id === c.id))
  return (
    <div className="space-y-6">
      <header className="space-y-2 max-w-3xl">
        <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-tight">Learn</h1>
        <p className="text-muted">Plain-language articles about wellbeing. They are general information, not diagnosis or treatment. Every article is reviewed before it is published.</p>
        <p><Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/search">Search everything</Link> · <Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/resources">Find resources</Link> · <Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/faq">Common questions</Link></p>
      </header>
      {arts.isLoading && <LoadingState />}
      {arts.isError && <Alert tone="warn" title="We couldn't load the library">{friendlyError(arts.error)} <button className="underline" onClick={() => arts.refetch()}>Try again</button></Alert>}
      {usedCats.length > 0 && (
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2">
          <Chip pressed={!cat} onClick={() => setCat('')}>All topics</Chip>
          {usedCats.map(c => <Chip key={c.id} pressed={cat === c.id} onClick={() => setCat(cat === c.id ? '' : c.id)}>{c.name}</Chip>)}
        </div>
      )}
      {usedCats.length > 0 && <nav aria-label="Topic pages" className="flex flex-wrap items-center gap-x-5"><span className="text-sm font-medium">Topic pages:</span>{usedCats.map(c => <Link viewTransition key={c.id} className="underline inline-flex items-center min-h-[44px]" to={PATHS.articleTopic(c.slug)}>{c.name}</Link>)}</nav>}
      {arts.data && list.length === 0 && (
        <EmptyState title="Articles are being written and reviewed">Nothing is published yet. We only publish articles once a qualified person has reviewed them. In the meantime, try the <Link viewTransition className="underline" to="/calm">Calm Center</Link> or <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</EmptyState>
      )}
      <ul className="grid gap-4 md:grid-cols-6">
        {list.map((a, i) => {
          const feat = i === 0 && !cat
          return (
            <li key={a.id} className={feat ? 'md:col-span-6' : i % 5 === 1 ? 'md:col-span-4' : i % 5 === 2 ? 'md:col-span-2' : 'md:col-span-3'}>
              <Reveal delay={Math.min(i, 6) * 60} className="h-full">
                <Card interactive glass={feat ? 'deep' : 'medium'} className={`group h-full space-y-3 overflow-hidden ${feat ? 'sm:!p-10' : ''}`}>
                  {feat && <div aria-hidden className="pointer-events-none absolute -end-16 -top-16 h-64 w-64 rounded-full opacity-80" style={{ background: 'radial-gradient(circle at 32% 26%, rgb(255 255 255 / .35) 0, transparent 32%), radial-gradient(circle at 42% 42%, rgb(var(--violet)), rgb(var(--indigo)) 75%, rgb(var(--sky)))', filter: 'blur(1px)' }} />}
                  <h2 className={`relative font-display font-semibold leading-snug ${feat ? 'max-w-xl text-[clamp(1.5rem,3vw,2.25rem)]' : 'text-xl'}`}><Link viewTransition className="inline-flex min-h-[44px] items-center gap-2 after:absolute after:inset-0 after:content-['']" to={`/learn/${a.slug}`}>{a.title}<ArrowUpRight aria-hidden size={feat ? 24 : 18} className="shrink-0 text-muted transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" /></Link></h2>
                  <p className={`relative text-muted ${feat ? 'max-w-xl text-lg' : ''}`}>{a.summary}</p>
                  {a.last_reviewed_at && <p className="relative text-sm text-muted">Reviewed {fmtDate(a.last_reviewed_at)}</p>}
                </Card>
              </Reveal>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
