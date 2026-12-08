import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Building2, ExternalLink, Globe, Link2, PhoneCall, PlayCircle, Smartphone, type LucideIcon } from 'lucide-react'
import { Alert, Badge, Card, Chip, EmptyState, LoadingState, Reveal } from '@/components/ui'
import { SaveButton } from '@/features/content/SaveButton'
import { useResourceCategories, useResourceIndex } from '@/features/content/hooks'
import { PATHS } from '@/features/seo/pages'
import { safeHref } from '@/components/Markdown'
import { friendlyError } from '@/lib/errors'

const KIND_ICON: Record<string, LucideIcon> = { website: Globe, helpline: PhoneCall, app: Smartphone, book: BookOpen, video: PlayCircle, organization: Building2, other: Link2 }
const KINDS = ['website', 'helpline', 'app', 'book', 'video', 'organization', 'other']

export default function Resources() {
  const { query: res, rows } = useResourceIndex(), cats = useResourceCategories()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? '', cat = sp.get('cat') ?? '', kind = sp.get('kind') ?? '', country = sp.get('country') ?? ''
  const set = (k: string, v: string) => { const n = new URLSearchParams(window.location.search); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }) }
  const countries = useMemo(() => [...new Set((rows ?? []).map(r => r.country_code).filter(Boolean) as string[])].sort(), [res.data])
  const list = (rows ?? []).filter(r =>
    (!cat || r.category_id === cat) && (!kind || r.kind === kind) &&
    (!country || r.country_code === country || r.country_code === null) &&
    (!q || `${r.title} ${r.description ?? ''}`.toLowerCase().includes(q.toLowerCase())))
  const sel = 'w-full min-h-[44px] rounded-xl bg-bg border border-line px-3'
  return (
    <div className="space-y-6">
      <header className="space-y-2 max-w-3xl">
        <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-tight">Resources</h1>
        <p className="text-muted">Websites, helplines, apps and organizations that have been reviewed. Links open other sites; Calming Corner is not responsible for their content. For urgent help, use <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</p>
      </header>
      <form role="search" className="glass glass-light grid gap-3 rounded-card p-4 sm:p-5 md:grid-cols-4" onSubmit={e => e.preventDefault()}>
        <div><label htmlFor="r-q" className="block text-sm font-medium mb-1">Search</label><input id="r-q" type="search" value={q} onChange={e => set('q', e.target.value)} className={sel} /></div>
        <div><label htmlFor="r-cat" className="block text-sm font-medium mb-1">Topic</label><select id="r-cat" value={cat} onChange={e => set('cat', e.target.value)} className={sel}><option value="">All topics</option>{cats.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label htmlFor="r-kind" className="block text-sm font-medium mb-1">Type</label><select id="r-kind" value={kind} onChange={e => set('kind', e.target.value)} className={sel}><option value="">All types</option>{KINDS.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
        <div><label htmlFor="r-country" className="block text-sm font-medium mb-1">Country</label><select id="r-country" value={country} onChange={e => set('country', e.target.value)} className={sel}><option value="">Any (includes global)</option>{countries.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
      </form>
      {(cats.data ?? []).some(c => (rows ?? []).some(r => r.category_id === c.id)) && <nav aria-label="Browse by topic" className="flex flex-wrap items-center gap-x-5"><span className="text-sm font-medium">Browse by topic:</span>{(cats.data ?? []).filter(c => (rows ?? []).some(r => r.category_id === c.id)).map(c => <Link viewTransition key={c.id} className="underline inline-flex items-center min-h-[44px]" to={PATHS.resourceTopic(c.slug)}>{c.name}</Link>)}</nav>}
      {(q || cat || kind || country) && <Chip pressed={false} onClick={() => setSp({}, { replace: true })}>Clear filters</Chip>}
      {res.isLoading && <LoadingState />}
      {res.isError && <Alert tone="warn" title="We couldn't load resources">{friendlyError(res.error)} <button className="underline" onClick={() => res.refetch()}>Try again</button></Alert>}
      {res.data && <p role="status" className="text-sm text-muted">{list.length} {list.length === 1 ? 'resource' : 'resources'} shown</p>}
      {res.data && list.length === 0 && <EmptyState title={res.data.length === 0 ? 'Resources are being reviewed' : 'Nothing matches those filters'}>{res.data.length === 0 ? 'No resources are published yet. We only list services after they have been checked.' : 'Try clearing a filter.'}</EmptyState>}
      <ul className="grid gap-4 md:grid-cols-2">
        {list.map((r, i) => {
          const Icon = KIND_ICON[r.kind] ?? Link2
          const link = r.url ? safeHref(r.url) : null, href = link?.kind === 'external' ? link.href : null
          return (
            <li key={r.id}><Reveal delay={Math.min(i, 6) * 50} className="h-full"><Card interactive className="h-full space-y-3">
              <div className="flex items-start gap-3">
                <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/25"><Icon size={20} strokeWidth={1.75} /></span>
                <div className="min-w-0"><h2 className="font-display text-lg font-semibold break-words"><Link viewTransition className="inline-flex min-h-[44px] items-center hover:underline" to={PATHS.resource(r.slug)}>{r.title}</Link></h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted"><Badge>{r.kind}</Badge>{r.country_code ?? 'Global'}</p></div>
              </div>
              {r.description && <p className="text-muted">{r.description}</p>}
              <div className="flex flex-wrap items-center gap-3">
                {href && <a className="underline inline-flex items-center min-h-[44px]" href={href} target="_blank" rel="noopener noreferrer">Visit site<ExternalLink aria-hidden size={14} className="ms-1.5" /><span className="sr-only"> (opens in a new tab)</span></a>}
                <SaveButton kind="resource" id={r.id} title={r.title} />
              </div>
            </Card></Reveal></li>
          )
        })}
      </ul>
    </div>
  )
}
