import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Alert, ButtonLink, Card, EmptyState, LoadingState } from '@/components/ui'
import Markdown from '@/components/Markdown'
import { isSlug, orderPages, stripLeadingTitle } from '@/features/pages/logic'
import { fetchPage, fetchPageList } from '@/services/cmsPages'
import { usePageSeo } from '@/features/seo/SeoManager'

const fmt = (d: string) => { const x = new Date(`${d}T00:00:00`); return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString(undefined, { dateStyle: 'long' }) }

/** One published site page (privacy, terms and so on), at /p/<slug>. */
export function PolicyPage() {
  const { slug } = useParams()
  const valid = isSlug(slug)
  const q = useQuery({ queryKey: ['cms-page', slug], queryFn: () => fetchPage(slug!), enabled: valid, retry: 1 })
  usePageSeo(q.data ? { title: q.data.title, trail: [{ name: 'Policies', path: '/p' }] } : q.isSuccess || q.isError || !valid ? { forceNoindex: true, title: 'Page not found' } : null)
  if (!valid || (q.isSuccess && !q.data)) return <EmptyState title="We couldn't find that page" action={<ButtonLink to="/p">See all policies</ButtonLink>}>It may have moved, or it may not be published yet.</EmptyState>
  if (q.isLoading) return <LoadingState />
  if (q.isError || !q.data) return <Alert tone="warn" title="We couldn't load this page right now">Please try again in a moment. <Link viewTransition to="/" className="underline">Back to the home page</Link></Alert>
  const page = q.data
  return (
    <article className="max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold md:text-4xl">{page.title}</h1>
        {page.last_reviewed_at && <p className="text-sm text-muted">Last reviewed {fmt(page.last_reviewed_at)}</p>}
      </header>
      <div className="measure"><Markdown source={stripLeadingTitle(page.body_md)} /></div>
      <p><Link viewTransition to="/p" className="inline-flex min-h-[44px] items-center underline"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>All policies</Link></p>
    </article>
  )
}

/** The list of published site pages, at /p. */
export function PolicyIndex() {
  const q = useQuery({ queryKey: ['cms-pages', 'published'], queryFn: fetchPageList, retry: 1 })
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold md:text-4xl">Policies and information</h1>
      {q.isLoading && <LoadingState />}
      {q.isError && <Alert tone="warn" title="We couldn't load this list right now">Please try again in a moment.</Alert>}
      {q.data && q.data.length === 0 && <EmptyState title="Nothing is published here yet" />}
      {q.data && q.data.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {orderPages(q.data).map(p => <li key={p.slug}><Link viewTransition to={`/p/${p.slug}`} className="block"><Card interactive className="!p-4 font-medium">{p.title}</Card></Link></li>)}
        </ul>
      )}
    </div>
  )
}
export default PolicyPage
