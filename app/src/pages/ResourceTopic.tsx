import { Link, useParams } from 'react-router-dom'
import { Alert, Badge, Card, EmptyState, LoadingState } from '@/components/ui'
import { useResourceCategories, useResourceIndex } from '@/features/content/hooks'
import { PATHS, countryName, resourceKindNoun } from '@/features/seo/pages'
import { usePageSeo } from '@/features/seo/SeoManager'
import { friendlyError } from '@/lib/errors'

const link = 'underline inline-flex items-center min-h-[44px]'

/** One page per resource topic (for example "Crisis support"), listing every published resource in it. */
export default function ResourceTopic() {
  const { slug = '' } = useParams()
  const { query, rows } = useResourceIndex(), cats = useResourceCategories()
  const cat = cats.data?.find(c => c.slug === slug)
  const list = cat ? (rows ?? []).filter(r => r.category_id === cat.id) : []
  const ok = !!cat && list.length > 0
  usePageSeo(ok ? { title: `${cat.name}: reviewed resources`, description: `Reviewed websites, helplines, apps and books in the “${cat.name}” topic, checked by Calming Corner before they are listed.`, type: 'CollectionPage', trail: [{ name: 'Resources', path: '/resources' }] }
    : rows && cats.isSuccess ? { forceNoindex: true, title: 'Topic not found' } : null)
  if (query.isLoading || cats.isLoading) return <LoadingState />
  if (query.isError || cats.isError) return <Alert tone="warn" title="We couldn't load this topic">{friendlyError(query.error ?? cats.error)}</Alert>
  if (!ok) return <EmptyState title="We couldn't find that topic" action={<Link viewTransition className={link} to="/resources">Back to Resources</Link>}>There are no published resources in it.</EmptyState>
  const others = (cats.data ?? []).filter(c => c.id !== cat.id && (rows ?? []).some(r => r.category_id === c.id))
  return (
    <div className="space-y-6">
      <Link viewTransition to="/resources" className={link}><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>All resources</Link>
      <header className="max-w-3xl space-y-2">
        <h1 className="text-3xl font-semibold md:text-4xl">{cat.name}: reviewed resources</h1>
        <p className="text-muted">Websites, helplines, apps and books in this topic. Each one was checked before it was listed. Links open other sites; for urgent help use <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</p>
      </header>
      <ul className="grid gap-4 md:grid-cols-2">
        {list.map(r => <li key={r.id}><Link viewTransition to={PATHS.resource(r.slug)} className="block h-full"><Card interactive className="h-full space-y-2"><h2 className="font-display text-lg font-semibold break-words">{r.title}</h2><p className="flex flex-wrap items-center gap-2 text-sm text-muted"><Badge>{resourceKindNoun(r.kind)}</Badge>{countryName(r.country_code) ?? 'Global'}</p>{r.description && <p className="text-muted line-clamp-3">{r.description}</p>}</Card></Link></li>)}
      </ul>
      {others.length > 0 && <nav aria-label="Other topics" className="space-y-1"><h2 className="text-lg font-semibold">Other topics</h2><ul className="flex flex-wrap gap-x-5">{others.map(c => <li key={c.id}><Link viewTransition className={link} to={PATHS.resourceTopic(c.slug)}>{c.name}</Link></li>)}</ul></nav>}
    </div>
  )
}
