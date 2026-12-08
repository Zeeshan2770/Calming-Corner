import { Link } from 'react-router-dom'
import { Alert, ButtonLink, Card, EmptyState, LoadingState } from '@/components/ui'
import { useJournal } from '@/features/wellbeing/hooks'
import { friendlyError } from '@/lib/errors'
import { fmtDate } from '@/utils/date'

export default function Journal() {
  const q = useJournal()
  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2"><h1 className="text-3xl font-semibold">Journal</h1>
          <p className="text-muted">Private to you. Nobody else can read it, including volunteers and staff.</p></div>
        <ButtonLink to="/journal/new">New entry</ButtonLink>
      </header>
      {q.isLoading && <LoadingState />}
      {q.isError && <Alert tone="warn" title="We couldn't load your journal">{friendlyError(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button></Alert>}
      {q.data?.length === 0 && <EmptyState title="Nothing here yet" action={<ButtonLink to="/journal/new">Write the first entry</ButtonLink>}>You can write as much or as little as you like.</EmptyState>}
      <ul className="space-y-3">
        {q.data?.map(e => {
          const preview = (e.what_happened || e.notes || e.what_helped || e.what_made_harder || '').slice(0, 140)
          return (
            <li key={e.id}><Link viewTransition to={`/journal/${e.id}`} className="block"><Card className="hover:border-accent transition !p-5">
              <p className="font-semibold">{fmtDate(e.entry_date)}</p>
              <p className="text-sm text-muted mt-1 break-words">{preview || 'No text'}{preview.length === 140 ? '…' : ''}</p>
            </Card></Link></li>
          )
        })}
      </ul>
    </div>
  )
}
