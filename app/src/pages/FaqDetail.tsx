import { Link, useParams } from 'react-router-dom'
import { Alert, EmptyState, LoadingState } from '@/components/ui'
import { useFaqIndex } from '@/features/content/hooks'
import { PATHS, clip } from '@/features/seo/pages'
import { usePageSeo } from '@/features/seo/SeoManager'
import { friendlyError } from '@/lib/errors'

const link = 'underline inline-flex items-center min-h-[44px]'

/** One page per question, so a question can be found, linked to and shared on its own. */
export default function FaqDetail() {
  const { slug = '' } = useParams()
  const { query, rows } = useFaqIndex()
  const f = rows?.find(x => x.slug === slug)
  usePageSeo(f ? { title: clip(f.question, 70), description: clip(f.answer), faq: { question: f.question.replace(/\s+/g, ' ').trim(), answer: f.answer.replace(/\s+/g, ' ').trim() }, trail: [{ name: 'Questions', path: '/faq' }] }
    : rows || query.isError ? { forceNoindex: true, title: 'Question not found' } : null)
  if (query.isLoading) return <LoadingState />
  if (query.isError) return <Alert tone="warn" title="We couldn't load this question">{friendlyError(query.error)} <button className="underline" onClick={() => query.refetch()}>Try again</button></Alert>
  if (!f) return <EmptyState title="We couldn't find that question" action={<Link viewTransition className={link} to="/faq">All questions</Link>}>It may have been moved or is not published.</EmptyState>
  const others = (rows ?? []).filter(x => x.id !== f.id).slice(0, 8)
  return (
    <article className="max-w-3xl space-y-6">
      <Link viewTransition to="/faq" className={link}><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>All questions</Link>
      <header className="space-y-2"><h1 className="text-3xl font-semibold">{f.question}</h1>{f.category && <p className="text-sm text-muted">{f.category}</p>}</header>
      <div className="space-y-3 text-lg text-muted measure">{f.answer.split(/\n+/).filter(p => p.trim()).map((p, i) => <p key={i}>{p}</p>)}</div>
      <Alert tone="warn" title="Need help right now?">Calming Corner is not an emergency service. If you may be in danger, use <Link viewTransition className="underline" to="/get-help">Get help now</Link> or contact your local emergency services.</Alert>
      {others.length > 0 && <section aria-labelledby="more-q" className="space-y-1"><h2 id="more-q" className="text-xl font-semibold">More questions</h2><ul>{others.map(o => <li key={o.id}><Link viewTransition className={link} to={PATHS.faq(o.slug)}>{o.question}</Link></li>)}</ul></section>}
    </article>
  )
}
