import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, EmptyState, LoadingState } from '@/components/ui'
import { sKey, usePeerChat, useSessions, useUid } from '@/features/support/hooks'
import { errorText, isOpen, sessionLabel } from '@/features/support/logic'
import { useMyVolunteer } from '@/features/volunteer/hooks'
import * as api from '@/services/support'

export default function Queue() {
  const uid = useUid(); const qc = useQueryClient(); const nav = useNavigate()
  const on = usePeerChat(), me = useMyVolunteer(), sessions = useSessions()
  const eligible = me.data?.status === 'available'
  const waiting = useQuery({ queryKey: sKey(uid, 'waiting'), queryFn: api.listWaiting, enabled: !!uid && on.data === true && eligible, refetchInterval: 5000 })
  const [err, setErr] = useState<string | null>(null)
  const claim = useMutation({ mutationFn: api.claim, onSuccess: id => { void qc.invalidateQueries({ queryKey: sKey(uid) }); nav(`/chat/${id}`) }, onError: e => { setErr(errorText(e)); void waiting.refetch() } })
  const mine = (sessions.data ?? []).filter(s => s.volunteer_id === uid)
  if (me.isLoading || on.isLoading) return <LoadingState />
  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Support queue</h1><p className="text-muted">People waiting for a Trained Peer Support Volunteer. You only see what they chose to share, never who they are.</p></header>
      {err && <Alert tone="danger">{err}</Alert>}
      {on.data === false && <Alert tone="info" title="Peer chat is switched off">The team has not opened live chat yet, so nobody is being connected to volunteers.</Alert>}
      {on.data && !eligible && <Alert tone="info" title="You're not set as available">Set yourself as available in your <Link viewTransition className="underline" to="/volunteer/dashboard">volunteer area</Link> once every requirement is complete.</Alert>}
      {on.data && eligible && (
        <section className="space-y-3" aria-labelledby="w-h"><h2 id="w-h" className="text-xl font-semibold">Waiting now</h2>
          {waiting.isLoading && <LoadingState />}
          {waiting.data?.length === 0 && <EmptyState title="Nobody is waiting right now">This page refreshes by itself.</EmptyState>}
          <ul className="space-y-3">{waiting.data?.map(w => (
            <li key={w.id}><Card className="!p-4 flex flex-wrap items-center justify-between gap-3">
              <div><p className="font-semibold">{api.CATEGORIES.find(c => c[0] === w.category)?.[1] ?? w.category}</p><p className="text-sm text-muted">Waiting since <time dateTime={w.created_at}>{new Date(w.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></p></div>
              <Button disabled={claim.isPending} onClick={() => { setErr(null); claim.mutate(w.id) }}>Take this conversation<span className="sr-only">: {api.CATEGORIES.find(c => c[0] === w.category)?.[1]}</span></Button>
            </Card></li>))}</ul></section>)}
      <section className="space-y-3" aria-labelledby="m-h"><h2 id="m-h" className="text-xl font-semibold">Your conversations</h2>
        {mine.length === 0 && <p className="text-muted">None yet.</p>}
        <ul className="space-y-2">{mine.map(s => <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-2 px-4 py-2"><span>{sessionLabel[s.status]}</span><Link viewTransition className="underline inline-flex items-center min-h-[44px]" to={`/chat/${s.id}`}>{isOpen(s.status) ? 'Open' : 'View'}<span className="sr-only"> conversation from {new Date(s.created_at).toLocaleDateString()}</span></Link></li>)}</ul></section>
    </div>
  )
}
