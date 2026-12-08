import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, LoadingState, Textarea } from '@/components/ui'
import { errorText, statusText } from '@/features/volunteer/eligibility'
import * as api from '@/services/volunteer'
import { friendlyError } from '@/lib/errors'

export default function AdminVolunteers() {
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['admin', 'volunteers'], queryFn: api.adminListVolunteers })
  const sups = useQuery({ queryKey: ['admin', 'supervisors'], queryFn: api.adminListSupervisors })
  const [err, setErr] = useState<string | null>(null), [target, setTarget] = useState<api.AdminVolunteer | null>(null), [reason, setReason] = useState('')
  const done = () => { setErr(null); void qc.invalidateQueries({ queryKey: ['admin', 'volunteers'] }) }
  const bad = (e: unknown) => setErr(errorText(e))
  const approve = useMutation({ mutationFn: api.approveVolunteer, onSuccess: done, onError: bad })
  const assign = useMutation({ mutationFn: (a: { v: string; s: string }) => api.assignSupervisor(a.v, a.s), onSuccess: done, onError: bad })
  const suspend = useMutation({ mutationFn: (a: { id: string; reason: string }) => api.suspendVolunteer(a.id, a.reason), onSuccess: () => { done(); setTarget(null); setReason('') }, onError: e => { setTarget(null); bad(e) } })
  const nameOf = (id: string | null) => sups.data?.find(s => s.user_id === id)?.name
  return (
    <section className="space-y-4" aria-labelledby="av-h">
      <h1 id="av-h" className="text-2xl font-semibold">Volunteers</h1>
      <p className="text-muted">Approving someone confirms you have reviewed their application. They still need training and a supervisor before they can be available.</p>
      {err && <Alert tone="danger">{err}</Alert>}
      {list.isLoading && <LoadingState />}
      {list.isError && <Alert tone="warn" title="We couldn't load volunteers">{friendlyError(list.error)}</Alert>}
      {list.data?.length === 0 && <EmptyState title="No applications yet">Applications will appear here.</EmptyState>}
      <ul className="space-y-3">{list.data?.map(v => (
        <li key={v.user_id}><Card className="!p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{v.display_name}</h2>
            <span className="flex gap-2"><Badge tone={v.verification === 'verified' ? 'good' : 'neutral'} icon={v.verification === 'verified' ? '✓' : undefined}>{v.verification === 'verified' ? 'Approved' : 'Not approved'}</Badge><Badge tone={v.status === 'suspended' ? 'warn' : 'neutral'}>{statusText[v.status]}</Badge></span></div>
          {v.experience && <p className="text-sm text-muted">{v.experience}</p>}
          <p className="text-sm text-muted">Supervisor: {nameOf(v.supervisor_id) ?? (v.supervisor_id ? 'Assigned' : 'None yet')}</p>
          <div className="flex flex-wrap items-end gap-3">
            {v.verification !== 'verified' && <Button disabled={approve.isPending} onClick={() => approve.mutate(v.user_id)}>Approve<span className="sr-only"> {v.display_name}</span></Button>}
            <div><label htmlFor={`s-${v.user_id}`} className="block text-sm font-medium mb-1">Assign supervisor</label>
              <select id={`s-${v.user_id}`} className="min-h-[44px] rounded-xl bg-bg border border-line px-3" value={v.supervisor_id ?? ''} onChange={e => e.target.value && assign.mutate({ v: v.user_id, s: e.target.value })}>
                <option value="">Choose…</option>{sups.data?.map(s => <option key={s.user_id} value={s.user_id}>{s.name}</option>)}</select></div>
            {v.status !== 'suspended' && <Button variant="secondary" onClick={() => setTarget(v)}>Pause access<span className="sr-only"> for {v.display_name}</span></Button>}
          </div>
          {sups.data?.length === 0 && <p className="text-sm text-muted">No supervisors exist yet. Give someone the supervisor role first.</p>}
        </Card></li>))}
      </ul>
      <ConfirmDialog open={!!target} title={`Pause ${target?.display_name ?? ''}?`} confirmLabel="Pause access" danger busy={suspend.isPending} confirmDisabled={reason.trim().length < 5}
        onConfirm={() => target && suspend.mutate({ id: target.user_id, reason: reason.trim() })} onCancel={() => { setTarget(null); setReason('') }}>
        <p>They are told to contact their supervisor. The reason is recorded in the audit log.</p>
        <Textarea label="Reason (required)" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} />
      </ConfirmDialog>
    </section>
  )
}
