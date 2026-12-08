import { Link, useParams } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Alert, Card, EmptyState, LoadingState } from '@/components/ui'
import { useArticleCategories, useArticles } from '@/features/content/hooks'
import { PATHS } from '@/features/seo/pages'
import { usePageSeo } from '@/features/seo/SeoManager'
import { friendlyError } from '@/lib/errors'
import { fmtDate } from '@/utils/date'

const link = 'underline inline-flex items-center min-h-[44px]'

/** One page per article topic (for example "Anxiety"), listing every published article in it. */
export default function ArticleTopic() {
  const { slug = '' } = useParams()
  const arts = useArticles(), cats = useArticleCategories()
  const cat = cats.data?.find(c => c.slug === slug)
  const list = cat ? (arts.data ?? []).filter(a => a.category_id === cat.id) : []
  const ok = !!cat && list.length > 0
  usePageSeo(ok ? { title: `${cat.name}: plain-language articles`, description: `Plain-language Calming Corner articles about ${cat.name}, each reviewed before it is published. Start with “${list[0].title}”.`, type: 'CollectionPage', trail: [{ name: 'Learn', path: '/learn' }] }
    : arts.data && cats.isSuccess ? { forceNoindex: true, title: 'Topic not found' } : null)
  if (arts.isLoading || cats.isLoading) return <LoadingState />
  if (arts.isError || cats.isError) return <Alert tone="warn" title="We couldn't load this topic">{friendlyError(arts.error ?? cats.error)}</Alert>
  if (!ok) return <EmptyState title="We couldn't find that topic" action={<Link viewTransition className={link} to="/learn">Back to Learn</Link>}>There are no published articles in it.</EmptyState>
  const others = (cats.data ?? []).filter(c => c.id !== cat.id && (arts.data ?? []).some(a => a.category_id === c.id))
  return (
    <div className="space-y-6">
      <Link viewTransition to="/learn" className={link}><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>All articles</Link>
      <header className="max-w-3xl space-y-2">
        <h1 className="text-3xl font-semibold md:text-4xl">{cat.name}: plain-language articles</h1>
        <p className="text-muted">General information, not diagnosis or treatment. Every article is reviewed before it is published.</p>
      </header>
      <ul className="grid gap-4 md:grid-cols-2">
        {list.map(a => (
          <li key={a.id}><Card interactive className="group relative h-full space-y-2">
            <h2 className="font-display text-xl font-semibold leading-snug"><Link viewTransition className="inline-flex min-h-[44px] items-center gap-2 after:absolute after:inset-0 after:content-['']" to={PATHS.article(a.slug)}>{a.title}<ArrowUpRight aria-hidden size={18} className="shrink-0 text-muted" /></Link></h2>
            <p className="text-muted">{a.summary}</p>
            {a.last_reviewed_at && <p className="text-sm text-muted">Reviewed {fmtDate(a.last_reviewed_at)}</p>}
          </Card></li>
        ))}
      </ul>
      {others.length > 0 && <nav aria-label="Other topics" className="space-y-1"><h2 className="text-lg font-semibold">Other topics</h2><ul className="flex flex-wrap gap-x-5">{others.map(c => <li key={c.id}><Link viewTransition className={link} to={PATHS.articleTopic(c.slug)}>{c.name}</Link></li>)}</ul></nav>}
    </div>
  )
}
