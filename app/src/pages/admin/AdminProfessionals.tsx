import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, LoadingState, Textarea } from '@/components/ui'
import { dirError } from '@/features/directory/filter'
import * as api from '@/services/directory'

export default function AdminProfessionals() {
  const qc = useQueryClient()
  const pros = useQuery({ queryKey: ['admin', 'pros'], queryFn: api.adminListPros }), ev = useQuery({ queryKey: ['admin', 'evidence'], queryFn: api.adminListEvidence })
  const [err, setErr] = useState<string | null>(null), [rej, setRej] = useState<api.AdminPro | null>(null), [note, setNote] = useState('')
  const done = () => { setErr(null); void qc.invalidateQueries({ queryKey: ['admin'] }); void qc.invalidateQueries({ queryKey: ['dir'] }) }
  const bad = (e: unknown) => setErr(dirError(e))
  const approve = useMutation({ mutationFn: api.approvePro, onSuccess: done, onError: bad })
  const publish = useMutation({ mutationFn: (a: { id: string; on: boolean; cost?: boolean }) => api.setPublished(a.id, a.on, a.cost), onSuccess: done, onError: bad })
  const reject = useMutation({ mutationFn: () => api.rejectPro(rej!.id, note), onSuccess: () => { setRej(null); setNote(''); done() }, onError: e => { setRej(null); bad(e) } })
  const open = useMutation({ mutationFn: api.evidenceUrl, onSuccess: u => { window.open(u, '_blank', 'noopener,noreferrer') }, onError: bad })
  return (
    <section className="space-y-4" aria-labelledby="ap-h">
      <h1 id="ap-h" className="text-2xl font-semibold">Professionals</h1>
      <p className="text-muted">Check each person's licence or registration against an official source before approving. Approval says you did. Publishing makes the listing public.</p>
      {err && <Alert tone="danger">{err}</Alert>}
      {pros.isLoading && <LoadingState />}
      {pros.data?.length === 0 && <EmptyState title="No professionals yet">Applications appear here.</EmptyState>}
      <ul className="space-y-3">{pros.data?.map(p => {
        const mine = ev.data?.filter(e => e.professional_id === p.id) ?? []
        return <li key={p.id}><Card className="!p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{p.display_name}</h2>
            <span className="flex gap-2"><Badge tone={p.verification === 'verified' ? 'good' : 'neutral'} icon={p.verification === 'verified' ? '✓' : undefined}>{p.verification}</Badge><Badge tone={p.published ? 'good' : 'neutral'}>{p.published ? 'Public' : 'Not public'}</Badge></span></div>
          <p className="text-sm text-muted">{api.label(api.PRO_KINDS, p.kind)} · applied {new Date(p.created_at).toLocaleDateString()}{p.cost_info ? ` · cost: ${p.cost_info}` : ''}</p>
          <div><h3 className="text-sm font-semibold">Evidence</h3>
            {mine.length === 0 && <p className="text-sm text-muted">None submitted yet.</p>}
            <ul className="space-y-1">{mine.map(e => <li key={e.id} className="text-sm flex flex-wrap items-center gap-2"><span>{api.EVIDENCE_TYPES.find(x => x[0] === e.evidence_type)?.[1]}{e.licence_number ? `, no. ${e.licence_number}` : ''}{e.issuing_body ? `, ${e.issuing_body}` : ''} ({e.status})</span>
              {e.document_path && <Button variant="ghost" className="!py-1" onClick={() => open.mutate(e.document_path!)}>Open document<span className="sr-only"> for {p.display_name}</span></Button>}</li>)}</ul></div>
          <div className="flex flex-wrap gap-2">
            {p.verification !== 'verified' && <Button disabled={approve.isPending} onClick={() => approve.mutate(p.id)}>Approve<span className="sr-only"> {p.display_name}</span></Button>}
            {p.verification !== 'rejected' && p.verification !== 'verified' && <Button variant="secondary" onClick={() => setRej(p)}>Reject<span className="sr-only"> {p.display_name}</span></Button>}
            {p.verification === 'verified' && !p.published && <Button disabled={publish.isPending} onClick={() => publish.mutate({ id: p.id, on: true })}>Publish listing<span className="sr-only"> for {p.display_name}</span></Button>}
            {p.published && <Button variant="secondary" disabled={publish.isPending} onClick={() => publish.mutate({ id: p.id, on: false })}>Take offline<span className="sr-only"> {p.display_name}</span></Button>}
            {p.cost_info && p.verification === 'verified' && <Button variant="ghost" disabled={publish.isPending} onClick={() => publish.mutate({ id: p.id, on: p.published, cost: !p.cost_verified })}>{p.cost_verified ? 'Cost no longer verified' : 'Mark cost as checked'}<span className="sr-only"> for {p.display_name}</span></Button>}
          </div>
        </Card></li>
      })}</ul>
      <ConfirmDialog open={!!rej} title={`Reject ${rej?.display_name ?? ''}?`} confirmLabel="Reject" danger busy={reject.isPending} confirmDisabled={note.trim().length < 5} onConfirm={() => reject.mutate()} onCancel={() => { setRej(null); setNote('') }}>
        <p>They will see that they could not be verified. Say why, for your own records.</p><Textarea label="Reason (required)" value={note} maxLength={500} onChange={e => setNote(e.target.value)} />
      </ConfirmDialog>
    </section>
  )
}
