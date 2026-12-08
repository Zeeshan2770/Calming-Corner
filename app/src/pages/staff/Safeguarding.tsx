import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, EmptyState, LoadingState, Textarea } from '@/components/ui'
import { EscalationCard, useEscalations } from '@/features/support/EscalationCard'
import { sKey, useSessions, useUid } from '@/features/support/hooks'
import { errorText } from '@/features/support/logic'
import * as api from '@/services/support'

const SEV = { low: 0, medium: 1, high: 2, critical: 3 } as const
const catLabel = (c: string) => api.INCIDENT_CATEGORIES.find(x => x[0] === c)?.[1] ?? c

export default function Safeguarding() {
  const inc = useQuery({ queryKey: ['safeguarding', 'incidents'], queryFn: api.listIncidents, refetchInterval: 10000 })
  const esc = useEscalations(), sessions = useSessions()
  const open = (inc.data ?? []).filter(i => !['resolved', 'closed'].includes(i.status)).sort((a, b) => SEV[b.severity] - SEV[a.severity] || a.created_at.localeCompare(b.created_at))
  const closed = (inc.data ?? []).filter(i => ['resolved', 'closed'].includes(i.status))
  const openEsc = (esc.data ?? []).filter(e => e.status !== 'resolved')
  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Safeguarding</h1><p className="text-muted">Reports and escalations. Everything opened here is recorded in the audit log.</p></header>
      <section aria-labelledby="e-h" className="space-y-3"><h2 id="e-h" className="text-xl font-semibold">Open escalations</h2>
        {esc.isLoading && <LoadingState />}
        {esc.data && openEsc.length === 0 && <p className="text-muted">No open escalations.</p>}
        {openEsc.map(e => <EscalationCard key={e.id} e={e} session={sessions.data?.find(s => s.id === e.session_id)} />)}</section>
      <section aria-labelledby="i-h" className="space-y-3"><h2 id="i-h" className="text-xl font-semibold">Open reports</h2>
        {inc.isLoading && <LoadingState />}
        {inc.isError && <Alert tone="warn" title="We couldn't load reports">Please try again.</Alert>}
        {inc.data && open.length === 0 && <EmptyState title="No open reports" />}
        <ul className="space-y-3">{open.map(i => <IncidentRow key={i.id} i={i} />)}</ul></section>
      {closed.length > 0 && <section aria-labelledby="c-h" className="space-y-3"><h2 id="c-h" className="text-xl font-semibold">Closed reports</h2><ul className="space-y-3">{closed.map(i => <IncidentRow key={i.id} i={i} />)}</ul></section>}
    </div>
  )
}
function IncidentRow({ i }: { i: api.Incident }) {
  return <li><Card className="!p-4 flex flex-wrap items-center justify-between gap-3">
    <div className="min-w-0"><Link viewTransition className="font-semibold underline inline-flex items-center min-h-[44px]" to={`/safeguarding/incidents/${i.id}`}>{catLabel(i.category)}<span className="sr-only">, reported {new Date(i.created_at).toLocaleDateString()}</span></Link>
      <p className="text-sm text-muted line-clamp-2 break-words">{i.description}</p></div>
    <span className="flex gap-2"><Badge tone={i.severity === 'low' || i.severity === 'medium' ? 'neutral' : 'warn'} icon={i.severity === 'critical' || i.severity === 'high' ? '!' : undefined}>{i.severity}</Badge><Badge>{i.status}</Badge></span></Card></li>
}

export function IncidentDetail() {
  const { id = '' } = useParams(); const uid = useUid(); const qc = useQueryClient()
  const q = useQuery({ queryKey: ['safeguarding', 'incident', id], queryFn: () => api.getIncident(id) })
  const notes = useQuery({ queryKey: ['safeguarding', 'notes', id], queryFn: () => api.listNotes(id) })
  const [note, setNote] = useState(''), [resolution, setResolution] = useState(''), [err, setErr] = useState<string | null>(null)
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['safeguarding'] }) }
  const upd = useMutation({ mutationFn: (p: Parameters<typeof api.updateIncident>[1]) => api.updateIncident(id, p), onSuccess: () => { setErr(null); refresh() }, onError: e => setErr(errorText(e)) })
  const add = useMutation({ mutationFn: () => api.addNote(uid, id, note), onSuccess: () => { setNote(''); setErr(null); refresh() }, onError: e => setErr(errorText(e)) })
  void sKey
  if (q.isLoading) return <LoadingState />
  const i = q.data
  if (!i) return <EmptyState title="Report not found" action={<Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/safeguarding">Back</Link>} />
  const closed = i.status === 'resolved' || i.status === 'closed'
  return (
    <div className="max-w-3xl space-y-6">
      <Link viewTransition to="/safeguarding" className="underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>Safeguarding</Link>
      <header className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{catLabel(i.category)}</h1><Badge tone={i.severity === 'critical' || i.severity === 'high' ? 'warn' : 'neutral'}>{i.severity}</Badge><Badge>{i.status}</Badge></header>
      {err && <Alert tone="danger">{err}</Alert>}
      <Card className="space-y-2"><p className="whitespace-pre-wrap break-words">{i.description}</p><p className="text-sm text-muted">Reported <time dateTime={i.created_at}>{new Date(i.created_at).toLocaleString()}</time>{i.session_id ? ' · linked to a conversation' : ''}</p>{i.resolution && <p className="text-sm">Resolution: {i.resolution}</p>}</Card>
      {!closed && <div className="flex flex-wrap gap-2" role="group" aria-label="Case actions">
        {i.assigned_to !== uid && <Button variant="secondary" disabled={upd.isPending} onClick={() => upd.mutate({ assigned_to: uid })}>Assign to me</Button>}
        {i.status === 'open' && <Button variant="secondary" disabled={upd.isPending} onClick={() => upd.mutate({ status: 'triage' })}>Start triage</Button>}
        {(i.status === 'open' || i.status === 'triage') && <Button variant="secondary" disabled={upd.isPending} onClick={() => upd.mutate({ status: 'investigating' })}>Start investigating</Button>}
      </div>}
      {i.assigned_to && <p className="text-sm text-muted">{i.assigned_to === uid ? 'Assigned to you.' : 'Assigned to another team member.'}</p>}
      <section aria-labelledby="n-h" className="space-y-3"><h2 id="n-h" className="text-xl font-semibold">Case notes</h2>
        <p className="text-sm text-muted">Notes cannot be edited or deleted.</p>
        {notes.data?.length === 0 && <p className="text-muted">No notes yet.</p>}
        <ul className="space-y-2">{notes.data?.map(n => <li key={n.id} className="rounded-xl bg-surface-2 p-3"><p className="whitespace-pre-wrap break-words">{n.note}</p><p className="text-xs text-muted"><time dateTime={n.created_at}>{new Date(n.created_at).toLocaleString()}</time></p></li>)}</ul>
        <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (note.trim()) add.mutate() }}><Textarea label="Add a note" value={note} maxLength={5000} onChange={e => setNote(e.target.value)} /><Button type="submit" variant="secondary" disabled={!note.trim() || add.isPending}>Add note</Button></form></section>
      {!closed && <section aria-labelledby="res-h" className="space-y-3"><h2 id="res-h" className="text-xl font-semibold">Resolve</h2>
        <Textarea label="Resolution (what was decided or done)" value={resolution} maxLength={5000} onChange={e => setResolution(e.target.value)} />
        <Button disabled={resolution.trim().length < 5 || upd.isPending} onClick={() => upd.mutate({ status: 'resolved', resolution: resolution.trim() })}>Mark resolved</Button></section>}
    </div>
  )
}
