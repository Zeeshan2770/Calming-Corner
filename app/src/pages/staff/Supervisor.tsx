import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, LoadingState, Textarea } from '@/components/ui'
import { EscalationCard, useEscalations } from '@/features/support/EscalationCard'
import { sKey, useSessions, useUid } from '@/features/support/hooks'
import { errorText } from '@/features/support/logic'
import { statusText } from '@/features/volunteer/eligibility'
import * as api from '@/services/support'

export default function Supervisor() {
  const uid = useUid(); const qc = useQueryClient()
  const vols = useQuery({ queryKey: sKey(uid, 'supervised'), queryFn: api.listSupervised, enabled: !!uid })
  const training = useQuery({ queryKey: sKey(uid, 'sup-training'), queryFn: api.listSupervisedTraining, enabled: !!uid })
  const mods = useQuery({ queryKey: sKey(uid, 'mod-titles'), queryFn: api.listModuleTitles, enabled: !!uid })
  const esc = useEscalations(), sessions = useSessions()
  const [err, setErr] = useState<string | null>(null), [target, setTarget] = useState<api.Supervised | null>(null), [reason, setReason] = useState('')
  const refresh = () => qc.invalidateQueries({ queryKey: sKey(uid) })
  const review = useMutation({ mutationFn: (a: { v: string; m: string; s: 'completed' | 'needs_review' }) => api.reviewTraining(uid, a.v, a.m, a.s), onSuccess: () => { setErr(null); void refresh() }, onError: e => setErr(errorText(e)) })
  const suspend = useMutation({ mutationFn: () => api.suspend(target!.user_id, reason.trim()), onSuccess: () => { setTarget(null); setReason(''); setErr(null); void refresh() }, onError: e => { setTarget(null); setErr(errorText(e)) } })
  const open = (esc.data ?? []).filter(e => e.status !== 'resolved'), done = (esc.data ?? []).filter(e => e.status === 'resolved')
  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Supervisor</h1><p className="text-muted">Your volunteers, their training, and escalations from their conversations.</p></header>
      {err && <Alert tone="danger">{err}</Alert>}
      <section aria-labelledby="e-h" className="space-y-3"><h2 id="e-h" className="text-xl font-semibold">Open escalations</h2>
        {esc.isLoading && <LoadingState />}
        {esc.data && open.length === 0 && <p className="text-muted">Nothing needs attention.</p>}
        {open.map(e => <EscalationCard key={e.id} e={e} session={sessions.data?.find(s => s.id === e.session_id)} />)}</section>
      <section aria-labelledby="v-h" className="space-y-3"><h2 id="v-h" className="text-xl font-semibold">Your volunteers</h2>
        {vols.data?.length === 0 && <EmptyState title="No volunteers assigned to you yet">An admin assigns volunteers to supervisors.</EmptyState>}
        <ul className="space-y-3">{vols.data?.map(v => (
          <li key={v.user_id}><Card className="!p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{v.display_name}</h3><Badge tone={v.status === 'suspended' ? 'warn' : 'neutral'}>{statusText[v.status] ?? v.status}</Badge></div>
            <ul className="space-y-2">{mods.data?.map(m => {
              const t = training.data?.find(x => x.user_id === v.user_id && x.module_id === m.id)
              const label = !t ? 'Not started' : t.status === 'completed' ? (t.reviewer_id ? 'Complete and reviewed' : 'Marked complete, awaiting your review') : t.status === 'needs_review' ? 'Needs another look' : 'In progress'
              return <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{m.title}: <span className="text-muted">{label}</span></span>
                {t && t.status !== 'not_started' && <span className="flex gap-2">
                  {!(t.status === 'completed' && t.reviewer_id) && <Button variant="secondary" disabled={review.isPending} onClick={() => review.mutate({ v: v.user_id, m: m.id, s: 'completed' })}>Confirm<span className="sr-only"> {m.title} for {v.display_name}</span></Button>}
                  {t.status !== 'needs_review' && <Button variant="ghost" disabled={review.isPending} onClick={() => review.mutate({ v: v.user_id, m: m.id, s: 'needs_review' })}>Needs another look<span className="sr-only">: {m.title} for {v.display_name}</span></Button>}</span>}</li>
            })}</ul>
            {v.status !== 'suspended' && <Button variant="secondary" onClick={() => setTarget(v)}>Pause access<span className="sr-only"> for {v.display_name}</span></Button>}
          </Card></li>))}</ul></section>
      {done.length > 0 && <section aria-labelledby="r-h" className="space-y-3"><h2 id="r-h" className="text-xl font-semibold">Resolved</h2>{done.map(e => <EscalationCard key={e.id} e={e} session={sessions.data?.find(s => s.id === e.session_id)} />)}</section>}
      <ConfirmDialog open={!!target} title={`Pause ${target?.display_name ?? ''}?`} confirmLabel="Pause access" danger busy={suspend.isPending} confirmDisabled={reason.trim().length < 5} onConfirm={() => suspend.mutate()} onCancel={() => { setTarget(null); setReason('') }}>
        <p>Their open conversations are handed to staff, and the reason is recorded.</p>
        <Textarea label="Reason (required)" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} />
      </ConfirmDialog>
    </div>
  )
}
