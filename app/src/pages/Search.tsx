import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert, Button, Card, LoadingState } from '@/components/ui'
import { useSearch } from '@/features/content/hooks'
import { useCalmContent } from '@/features/calm/useCalmContent'
import { groupHits, KIND_LABEL, resultLink, searchCalmFallback } from '@/features/content/search'
import { friendlyError } from '@/lib/errors'
import Highlight from '@/features/content/Highlight'

export default function SearchPage() {
  const [sp, setSp] = useSearchParams()
  const term = sp.get('q') ?? ''
  const [draft, setDraft] = useState(term)
  const s = useSearch(term), calm = useCalmContent()
  const hits = useMemo(() => {
    const local = searchCalmFallback(term, calm.data), db = s.data ?? []
    return [...db, ...local.filter(l => !db.some(d => d.kind === l.kind && d.slug === l.slug))]
  }, [s.data, calm.data, term])
  const groups = groupHits(hits), valid = term.trim().length >= 2
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold">Search</h1>
      <form role="search" className="flex gap-2" onSubmit={e => { e.preventDefault(); setSp(draft.trim() ? { q: draft.trim() } : {}) }}>
        <div className="flex-1 min-w-0"><label htmlFor="s-q" className="sr-only">Search articles, resources, questions and calm tools</label>
          <input id="s-q" type="search" value={draft} maxLength={100} onChange={e => setDraft(e.target.value)} placeholder="Search articles, resources, calm tools…" className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-4 placeholder:text-muted" /></div>
        <Button type="submit">Search</Button>
      </form>
      <p className="text-sm text-muted">Your searches are not saved or linked to you.</p>
      {term && !valid && <Alert tone="info">Type at least two characters.</Alert>}
      {valid && s.isLoading && <LoadingState label="Searching…" />}
      {valid && s.isError && <Alert tone="warn" title="Search isn't available right now">{friendlyError(s.error)}</Alert>}
      {valid && !s.isLoading && <p role="status" aria-live="polite">{hits.length === 0 ? `No results for “${term}”.` : `${hits.length} ${hits.length === 1 ? 'result' : 'results'} for “${term}”.`}</p>}
      {valid && !s.isLoading && hits.length === 0 && <p className="text-muted">Try different words, or visit <Link viewTransition className="underline" to="/calm">the Calm Center</Link> or <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</p>}
      {groups.map(([kind, list]) => (
        <section key={kind} aria-labelledby={`g-${kind}`} className="space-y-3">
          <h2 id={`g-${kind}`} className="text-xl font-semibold">{KIND_LABEL[kind] ?? kind}</h2>
          <ul className="space-y-3">{list.map(h => (
            <li key={`${h.kind}-${h.id}`}><Card className="!p-4"><Link viewTransition className="underline font-semibold inline-flex items-center min-h-[44px] break-words" to={resultLink(h)}><Highlight text={h.title} term={term.trim()} /></Link>{h.snippet && <p className="text-muted text-sm">{h.snippet}</p>}</Card></li>
          ))}</ul>
        </section>
      ))}
    </div>
  )
}
