import { Link } from 'react-router-dom'
import { Alert, Button, Card, EmptyState, LoadingState } from '@/components/ui'
import { useSaved, useWrite } from '@/features/wellbeing/hooks'
import { friendlyError } from '@/lib/errors'
import * as api from '@/services/wellbeing'

export default function Saved() {
  const q = useSaved(), rm = useWrite((_u, id: string) => api.unsave(id))
  return (
    <div className="space-y-6 max-w-3xl">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Saved resources</h1><p className="text-muted">Things you wanted to come back to. Only you can see this list.</p></header>
      {q.isLoading && <LoadingState />}
      {q.isError && <Alert tone="warn" title="We couldn't load your saved items">{friendlyError(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button></Alert>}
      {q.data?.length === 0 && <EmptyState title="Nothing saved yet" action={<Link viewTransition className="underline" to="/learn">Browse the library</Link>}>Use the Save button on an article or resource and it will appear here.</EmptyState>}
      <ul className="space-y-3">
        {q.data?.map(s => (
          <li key={s.id}><Card className="!p-5 flex items-start justify-between gap-3">
            <div className="min-w-0"><p className="font-semibold break-words">{s.kind === 'article' ? <Link viewTransition className="underline inline-flex items-center min-h-[44px]" to={`/learn/${s.slug}`}>{s.title}</Link> : s.url ? <a className="underline inline-flex items-center min-h-[44px]" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}</p>
              {s.description && <p className="text-sm text-muted mt-1">{s.description}</p>}</div>
            <Button variant="ghost" className="!px-3" onClick={() => rm.mutate(s.id)} aria-label={`Remove ${s.title} from saved`}>Remove</Button>
          </Card></li>
        ))}
      </ul>
    </div>
  )
}
