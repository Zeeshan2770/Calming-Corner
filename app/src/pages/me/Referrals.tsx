import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Alert, Badge, Card, EmptyState, LoadingState } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { usePros } from '@/features/directory/hooks'
import { referralLabel } from '@/features/directory/filter'
import { listMyReferrals } from '@/services/directory'
import { friendlyError } from '@/lib/errors'

export default function Referrals() {
  const { user } = useAuth(); const uid = user?.id ?? ''
  const q = useQuery({ queryKey: ['me', uid, 'referrals'], queryFn: () => listMyReferrals(uid), enabled: !!uid, refetchInterval: 15000 }), pros = usePros()
  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Your requests to professionals</h1><p className="text-muted">Only you and the professional you chose can see these.</p></header>
      {q.isLoading && <LoadingState />}
      {q.isError && <Alert tone="warn" title="We couldn't load your requests">{friendlyError(q.error)}</Alert>}
      {q.data?.length === 0 && <EmptyState title="No requests yet" action={<Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/professional-help">Find professional help</Link>} />}
      <ul className="space-y-3">{q.data?.map(r => (
        <li key={r.id}><Card className="!p-4 space-y-1"><div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">{pros.data?.find(p => p.id === r.professional_id)?.display_name ?? 'A professional'}</p><Badge tone={r.status === 'accepted' ? 'good' : 'neutral'} icon={r.status === 'accepted' ? '✓' : undefined}>{referralLabel[r.status]}</Badge></div>
          {r.message && <p className="text-sm text-muted break-words">You wrote: {r.message}</p>}
          {r.status === 'accepted' && r.professional_id && <p className="text-sm">Calming Corner doesn't share your contact details. <Link viewTransition className="underline" to={`/professional-help/p/${r.professional_id}`}>See how to contact them</Link>.</p>}
          <p className="text-xs text-muted"><time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString()}</time></p></Card></li>))}</ul>
    </div>
  )
}
