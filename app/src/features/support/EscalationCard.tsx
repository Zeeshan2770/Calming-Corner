import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, ConfirmDialog, Textarea } from '@/components/ui'
import { errorText } from './logic'
import { sKey, useUid } from './hooks'
import * as api from '@/services/support'

const sevTone = (s: string) => (s === 'concern' ? 'neutral' : 'warn') as 'neutral' | 'warn'

/** Staff view of one escalation. Reading messages needs a stated reason and is audit-logged by the database. */
export function EscalationCard({ e, session }: { e: api.Escalation; session?: api.Session }) {
  const uid = useUid(); const qc = useQueryClient()
  const [dlg, setDlg] = useState<'read' | 'resolve' | null>(null), [reason, setReason] = useState(''), [note, setNote] = useState(''), [next, setNext] = useState<'active' | 'completed' | 'closed'>('active')
  const [msgs, setMsgs] = useState<api.Message[] | null>(null), [err, setErr] = useState<string | null>(null)
  const refresh = () => qc.invalidateQueries({ queryKey: sKey(uid) })
  const bad = (x: unknown) => { setDlg(null); setErr(errorText(x)) }
  const ack = useMutation({ mutationFn: () => api.ackEscalation(e.id), onSuccess: () => { setErr(null); void refresh() }, onError: bad })
  const read = useMutation({ mutationFn: () => api.staffRead(e.session_id, reason.trim()), onSuccess: m => { setMsgs(m); setDlg(null); setErr(null) }, onError: bad })
  const resolve = useMutation({ mutationFn: () => api.resolveEscalation(e.id, note.trim(), next), onSuccess: () => { setDlg(null); setNote(''); setErr(null); void refresh() }, onError: bad })
  const label = (m: api.Message) => (session ? (m.sender_id === session.user_id ? 'Person supported' : `Volunteer (${session.volunteer_alias})`) : 'Participant')
  return (
    <Card className="!p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Escalation <span className="text-sm font-normal text-muted">· <time dateTime={e.created_at}>{new Date(e.created_at).toLocaleString()}</time></span></h3>
        <span className="flex gap-2"><Badge tone={sevTone(e.severity)} icon={e.severity === 'concern' ? undefined : '!'}>{e.severity}</Badge><Badge tone={e.status === 'resolved' ? 'good' : 'neutral'} icon={e.status === 'resolved' ? '✓' : undefined}>{e.status}</Badge></span>
      </div>
      <p>{e.reason}</p>
      {e.resolution_note && <p className="text-sm text-muted">Resolution: {e.resolution_note}</p>}
      {err && <Alert tone="danger">{err}</Alert>}
      {msgs && <div role="region" aria-label="Conversation (staff view)" className="rounded-xl bg-surface-2 p-3 space-y-2 max-h-72 overflow-y-auto">
        {msgs.length === 0 && <p className="text-muted">No messages.</p>}
        {msgs.map(m => <p key={m.id}><strong>{label(m)}:</strong> <span className="whitespace-pre-wrap break-words">{m.body}</span></p>)}
      </div>}
      {e.status !== 'resolved' && (
        <div className="flex flex-wrap gap-2">
          {e.status === 'open' && <Button variant="secondary" disabled={ack.isPending} onClick={() => ack.mutate()}>Acknowledge</Button>}
          <Button variant="secondary" onClick={() => { setReason(''); setDlg('read') }}>Read conversation</Button>
          <Button onClick={() => { setNote(''); setDlg('resolve') }}>Resolve</Button>
        </div>)}
      <ConfirmDialog open={dlg === 'read'} title="Open this conversation?" confirmLabel="Open conversation" busy={read.isPending} confirmDisabled={reason.trim().length < 10} onConfirm={() => read.mutate()} onCancel={() => setDlg(null)}>
        <p>Conversations are private. Opening one is recorded in the audit log with your reason and your name.</p>
        <Textarea label="Why do you need to read it? (at least 10 characters)" value={reason} maxLength={500} onChange={x => setReason(x.target.value)} />
      </ConfirmDialog>
      <ConfirmDialog open={dlg === 'resolve'} title="Resolve this escalation" confirmLabel="Resolve" busy={resolve.isPending} confirmDisabled={note.trim().length < 5} onConfirm={() => resolve.mutate()} onCancel={() => setDlg(null)}>
        <div className="space-y-1"><label htmlFor={`n-${e.id}`} className="block text-sm font-medium text-ink">What happens to the conversation?</label>
          <select id={`n-${e.id}`} value={next} onChange={x => setNext(x.target.value as typeof next)} className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3 text-ink"><option value="active">Let it continue</option><option value="completed">End it</option><option value="closed">Close it</option></select></div>
        <Textarea label="What was done? (required)" value={note} maxLength={2000} onChange={x => setNote(x.target.value)} />
      </ConfirmDialog>
    </Card>
  )
}

export function useEscalations() { const uid = useUid(); return useQuery({ queryKey: sKey(uid, 'escalations'), queryFn: api.listEscalations, enabled: !!uid, refetchInterval: 8000 }) }
