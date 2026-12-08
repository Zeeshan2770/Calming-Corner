import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, ConfirmDialog, LoadingState } from '@/components/ui'
import { usePeerChat, useUid } from '@/features/support/hooks'
import { errorText, readinessChecks } from '@/features/support/logic'
import * as api from '@/services/support'

export default function AdminChat() {
  const uid = useUid(); const qc = useQueryClient()
  const on = usePeerChat(); const r = useQuery({ queryKey: ['admin', 'readiness'], queryFn: api.readiness })
  const [dlg, setDlg] = useState(false), [ack, setAck] = useState(false), [err, setErr] = useState<string | null>(null)
  const set = useMutation({ mutationFn: (v: boolean) => api.setPeerChat(uid, v), onSuccess: () => { setDlg(false); setAck(false); setErr(null); void qc.invalidateQueries({ queryKey: ['peer-chat-enabled'] }) }, onError: e => { setDlg(false); setErr(errorText(e)) } })
  if (on.isLoading || r.isLoading) return <LoadingState />
  const { checks, ready } = r.data ? readinessChecks(r.data) : { checks: [], ready: false }
  return (
    <section className="max-w-3xl space-y-6" aria-labelledby="c-h">
      <h1 id="c-h" className="text-2xl font-semibold">Peer chat switch</h1>
      <p className="flex items-center gap-2">Peer chat is currently <Badge tone={on.data ? 'good' : 'neutral'} icon={on.data ? '✓' : undefined}>{on.data ? 'ON' : 'OFF'}</Badge></p>
      {err && <Alert tone="danger">{err}</Alert>}
      {r.isError && <Alert tone="warn" title="We couldn't check readiness">Please try again.</Alert>}
      <Card className="space-y-3"><h2 className="text-lg font-semibold">Readiness</h2>
        <ul className="space-y-2">{checks.map(c => <li key={c.id} className="flex gap-3"><span aria-hidden className="font-semibold">{c.done ? '✓' : '○'}</span><span><span className="sr-only">{c.done ? 'Ready: ' : 'Not ready: '}</span>{c.label} <span className="text-sm text-muted">({c.detail})</span></span></li>)}</ul>
        <p className="text-sm text-muted">These checks help, but they do not replace a safeguarding review. Switching chat on lets people reach volunteers straight away.</p></Card>
      {!on.data && <Button disabled={!ready} onClick={() => { setAck(false); setDlg(true) }}>Switch peer chat on</Button>}
      {!on.data && !ready && <p className="text-sm text-muted">The switch unlocks when every item above is ready.</p>}
      {on.data && <Button variant="secondary" disabled={set.isPending} onClick={() => set.mutate(false)}>Switch peer chat off</Button>}
      {on.data && <p className="text-sm text-muted">Switching off stops new requests. Open conversations remain visible to their participants.</p>}
      <ConfirmDialog open={dlg} title="Switch peer chat on?" confirmLabel="Switch on" busy={set.isPending} confirmDisabled={!ack} onConfirm={() => set.mutate(true)} onCancel={() => setDlg(false)}>
        <p>People will be able to ask for a volunteer immediately.</p>
        <label className="flex items-start gap-3 text-ink"><input type="checkbox" className="h-5 w-5 mt-0.5" checked={ack} onChange={e => setAck(e.target.checked)} /><span>Safeguarding policy, volunteer training and supervision have been reviewed by qualified people.</span></label>
      </ConfirmDialog>
    </section>
  )
}
