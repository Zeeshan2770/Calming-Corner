import { Link, useParams } from 'react-router-dom'
import { BookOpen, Building2, ExternalLink, Globe, Link2, PhoneCall, PlayCircle, Smartphone, type LucideIcon } from 'lucide-react'
import { Alert, Badge, Card, EmptyState, LoadingState } from '@/components/ui'
import { SaveButton } from '@/features/content/SaveButton'
import { useResourceCategories, useResourceIndex } from '@/features/content/hooks'
import { PATHS, countryName, resourceDescription, resourceKindNoun } from '@/features/seo/pages'
import { usePageSeo } from '@/features/seo/SeoManager'
import { safeHref } from '@/components/Markdown'
import { friendlyError } from '@/lib/errors'
import { fmtDate } from '@/utils/date'

const KIND_ICON: Record<string, LucideIcon> = { website: Globe, helpline: PhoneCall, app: Smartphone, book: BookOpen, video: PlayCircle, organization: Building2, other: Link2 }
const link = 'underline inline-flex items-center min-h-[44px]'

/** One page per resource, so each can be found, linked to and shared on its own. */
export default function ResourceDetail() {
  const { slug = '' } = useParams()
  const { query, rows } = useResourceIndex(), cats = useResourceCategories()
  const r = rows?.find(x => x.slug === slug)
  const cat = r ? cats.data?.find(c => c.id === r.category_id) : undefined
  const trail = [{ name: 'Resources', path: '/resources' }, ...(cat ? [{ name: cat.name, path: PATHS.resourceTopic(cat.slug) }] : [])]
  // Wait for the category list before telling search engines about the page, so the breadcrumb is right the first time.
  usePageSeo(r ? (r.category_id && !cats.isSuccess && !cats.isError ? null : { title: r.title, description: resourceDescription(r), trail })
    : rows || query.isError ? { forceNoindex: true, title: 'Resource not found' } : null)
  if (query.isLoading) return <LoadingState />
  if (query.isError) return <Alert tone="warn" title="We couldn't load this resource">{friendlyError(query.error)} <button className="underline" onClick={() => query.refetch()}>Try again</button></Alert>
  if (!r) return <EmptyState title="We couldn't find that resource" action={<Link viewTransition className={link} to="/resources">Back to Resources</Link>}>It may have been moved or is not published.</EmptyState>
  const Icon = KIND_ICON[r.kind] ?? Link2
  const l = r.url ? safeHref(r.url) : null, href = l?.kind === 'external' ? l.href : null
  const related = (rows ?? []).filter(x => x.id !== r.id && r.category_id && x.category_id === r.category_id).slice(0, 6)
  const place = countryName(r.country_code)
  return (
    <article className="max-w-3xl space-y-6">
      <Link viewTransition to="/resources" className={link}><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>All resources</Link>
      <header className="space-y-3">
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/25"><Icon size={22} strokeWidth={1.75} /></span>
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold break-words">{r.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted"><Badge>{resourceKindNoun(r.kind)}</Badge>{place ?? 'Global'}{r.languages?.length ? <>· {r.languages.join(', ')}</> : null}</p>
          </div>
        </div>
        {r.description ? <p className="text-lg text-muted whitespace-pre-line">{r.description}</p> : <p className="text-muted">{resourceDescription(r)}</p>}
        <div className="flex flex-wrap items-center gap-3">
          {href && <a className="btn btn-primary inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full px-5 py-3 font-semibold" href={href} target="_blank" rel="noopener noreferrer">Visit site<ExternalLink aria-hidden size={16} /><span className="sr-only"> (opens in a new tab)</span></a>}
          <SaveButton kind="resource" id={r.id} title={r.title} />
        </div>
        {r.last_reviewed_at && <p className="text-sm text-muted">Last reviewed {fmtDate(r.last_reviewed_at)}</p>}
      </header>
      <Alert tone="info" title="Another website, not Calming Corner">Links open other sites, and Calming Corner is not responsible for their content. If you may be in danger, use <Link viewTransition className="underline" to="/get-help">Get help now</Link> first.</Alert>
      {(cat || related.length > 0) && (
        <section aria-labelledby="more" className="space-y-3">
          <h2 id="more" className="text-xl font-semibold">{cat ? `More in ${cat.name}` : 'More resources'}</h2>
          {related.length > 0 && <ul className="grid gap-3 sm:grid-cols-2">{related.map(x => <li key={x.id}><Link viewTransition to={PATHS.resource(x.slug)} className="block h-full"><Card className="h-full hover:border-accent transition !p-4"><h3 className="font-semibold break-words">{x.title}</h3><p className="mt-1 text-sm text-muted">{resourceKindNoun(x.kind)}{x.country_code ? ` · ${countryName(x.country_code)}` : ' · Global'}</p></Card></Link></li>)}</ul>}
          {cat && <p><Link viewTransition className={link} to={PATHS.resourceTopic(cat.slug)}>See everything in {cat.name}</Link></p>}
        </section>
      )}
    </article>
  )
}
