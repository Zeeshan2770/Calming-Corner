import { Link } from 'react-router-dom'
import { Alert, EmptyState, LoadingState } from '@/components/ui'
import { useFaqIndex } from '@/features/content/hooks'
import { PATHS } from '@/features/seo/pages'
import { friendlyError } from '@/lib/errors'

export default function Faq() {
  const { query: q, rows } = useFaqIndex()
  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Common questions</h1>
        <p className="text-muted">Calming Corner is not an emergency service. If you may be in danger, use <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</p></header>
      {q.isLoading && <LoadingState />}
      {q.isError && <Alert tone="warn" title="We couldn't load the questions">{friendlyError(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button></Alert>}
      {q.data?.length === 0 && <EmptyState title="Answers are being reviewed">No questions are published yet.</EmptyState>}
      <div className="space-y-3">
        {rows?.map(f => (
          <details key={f.id} className="rounded-card border border-line bg-surface p-4">
            <summary className="cursor-pointer font-semibold min-h-[44px] flex items-center">{f.question}</summary>
            <p className="mt-2 text-muted whitespace-pre-line">{f.answer}</p>
            <p className="mt-1"><Link viewTransition className="underline inline-flex items-center min-h-[44px] text-sm" to={PATHS.faq(f.slug)}>Open this question on its own page<span className="sr-only">: {f.question}</span></Link></p>
          </details>
        ))}
      </div>
    </div>
  )
}
