import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, EmptyState, LoadingState } from '@/components/ui'
import Markdown from '@/components/Markdown'
import { SaveButton } from '@/features/content/SaveButton'
import { useArticle, useArticleCategories } from '@/features/content/hooks'
import { PATHS } from '@/features/seo/pages'
import { recordUsage } from '@/services/usage'
import { friendlyError } from '@/lib/errors'
import { readingMinutes } from '@/features/content/readingTime'
import { fmtDate } from '@/utils/date'
import { usePageSeo } from '@/features/seo/SeoManager'

export default function ArticlePage() {
  const { slug = '' } = useParams()
  const q = useArticle(slug), cats = useArticleCategories()
  const cat = q.data?.category_id ? cats.data?.find(c => c.id === q.data!.category_id) : undefined
  useEffect(() => { if (q.data) recordUsage('article', q.data.slug) }, [q.data])
  usePageSeo(q.data ? { title: q.data.title, description: q.data.summary, type: 'Article', trail: [{ name: 'Learn', path: '/learn' }, ...(cat ? [{ name: cat.name, path: PATHS.articleTopic(cat.slug) }] : [])], lang: q.data.language === 'ur' ? 'ur' : 'en' } : q.isSuccess || q.isError ? { forceNoindex: true, title: 'Article not found' } : null)
  if (q.isLoading) return <LoadingState />
  if (q.isError) return <Alert tone="warn" title="We couldn't load this article">{friendlyError(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button></Alert>
  const a = q.data
  if (!a) return <EmptyState title="We couldn't find that article" action={<Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/learn">Back to Learn</Link>}>It may have been moved or is not published.</EmptyState>
  return (
    <article className="max-w-3xl space-y-6">
      <Link viewTransition to="/learn" className="underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>All articles</Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">{a.title}</h1>
        <p className="text-muted">{a.summary}</p>
        <p className="text-sm text-muted">About {readingMinutes(a.body)} min read{a.last_reviewed_at ? <> · Last reviewed {fmtDate(a.last_reviewed_at)}</> : null}</p>
        {cat && <p className="text-sm">Topic: <Link viewTransition className="underline" to={PATHS.articleTopic(cat.slug)}>{cat.name}</Link></p>}
        <SaveButton kind="article" id={a.id} title={a.title} />
      </header>
      <Alert tone="info" title="Education is not diagnosis or treatment">{a.disclaimer || 'This is general information. It cannot replace advice from a qualified professional.'}</Alert>
      <div className="measure"><Markdown source={a.body} /></div>
      <Alert tone="warn" title="Need help right now?">If you may be in danger, use <Link viewTransition className="underline" to="/get-help">Get help now</Link> or contact your local emergency services.</Alert>
    </article>
  )
}
