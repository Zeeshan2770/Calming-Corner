import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, ConfirmDialog, EmptyState, LoadingState, Textarea } from '@/components/ui'
import { sKey, useMessages, useSession, useUid } from '@/features/support/hooks'
import { canWrite, errorText, isMine, sessionLabel } from '@/features/support/logic'
import * as api from '@/services/support'

export default function Chat() {
  const { id = '' } = useParams(); const uid = useUid(); const qc = useQueryClient()
  const sq = useSession(id), mq = useMessages(id)
  const [text, setText] = useState(''), [err, setErr] = useState<string | null>(null)
  const [dlg, setDlg] = useState<'end' | 'escalate' | null>(null), [sev, setSev] = useState<'concern' | 'urgent' | 'emergency'>('concern'), [reason, setReason] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const s = sq.data
  const role = s ? isMine(s, uid) : 'none'
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [mq.data?.length])
  const refresh = () => qc.invalidateQueries({ queryKey: sKey(uid) })
  const send = useMutation({ mutationFn: () => api.sendMessage(uid, id, text), onSuccess: () => { setText(''); setErr(null); void refresh() }, onError: e => setErr(errorText(e)) })
  const status = useMutation({ mutationFn: (to: api.SStatus) => api.setSessionStatus(id, to), onSuccess: () => { setErr(null); setDlg(null); void refresh() }, onError: e => { setDlg(null); setErr(errorText(e)) } })
  const esc = useMutation({ mutationFn: () => api.escalate(id, role === 'user' ? 'urgent' : sev, reason.trim()), onSuccess: () => { setDlg(null); setReason(''); setErr(null); void refresh() }, onError: e => { setDlg(null); setErr(errorText(e)) } })

  if (sq.isLoading) return <LoadingState />
  if (!s || role === 'none') return <EmptyState title="We couldn't find that conversation" action={<Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/talk">Back</Link>}>It may not exist, or it may not be yours.</EmptyState>
  const open = canWrite(s.status), ended = s.status === 'completed' || s.status === 'closed'
  const other = role === 'user' ? s.volunteer_alias : 'The person you are supporting'
  return (
    <div className="max-w-3xl space-y-4">
      <header className="space-y-1"><h1 className="text-2xl font-semibold">{role === 'user' ? `Conversation with ${s.volunteer_alias}` : 'Support conversation'}</h1>
        <p className="text-sm text-muted" role="status">{sessionLabel[s.status]}</p></header>
      <Alert tone="warn" title={role === 'user' ? 'This is peer support, not therapy or an emergency service' : 'Remember: you are a peer supporter'}>
        {role === 'user' ? <>If you may be in danger, use <Link viewTransition className="underline" to="/get-help">Get help now</Link> or contact emergency services.</> : 'Do not diagnose, advise on medication or share contact details. If anyone may be in danger, escalate straight away.'}</Alert>
      {s.status === 'escalated' && <Alert tone="info" title="A team member is looking after this conversation">{role === 'user' ? 'You are not in trouble. You can keep writing here. If you may be in danger, use Get help now.' : 'Staff have been notified. Keep the person company, and follow your supervisor\'s guidance.'}</Alert>}
      {err && <Alert tone="danger">{err}</Alert>}
      <div role="log" aria-label="Messages" aria-live="polite" className="rounded-card border border-line bg-surface p-4 space-y-3 min-h-[240px] max-h-[55vh] overflow-y-auto">
        {mq.isLoading && <p className="text-muted">Loading messages…</p>}
        {mq.data?.length === 0 && <p className="text-muted">{s.status === 'assigned' ? (role === 'volunteer' ? 'Say hello when you are ready, then press Start conversation.' : 'Your volunteer is ready. Say hello whenever you like.') : 'No messages yet.'}</p>}
        {mq.data?.map(m => { const mine = m.sender_id === uid
          return <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-4 py-2 ${mine ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
            <p className="text-xs font-semibold opacity-80">{mine ? 'You' : other}<span className="sr-only"> said</span></p><p className="whitespace-pre-wrap break-words">{m.body}</p>
            <p className="text-xs opacity-90"><time dateTime={m.created_at}>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></p></div></div> })}
        <div ref={end} />
      </div>
      {open && (
        <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (text.trim()) send.mutate() }}>
          <Textarea label="Your message" value={text} maxLength={4000} onChange={e => setText(e.target.value)} />
          <Button type="submit" disabled={!text.trim() || send.isPending}>Send</Button>
        </form>)}
      {s.status === 'paused' && <Alert tone="info">This conversation is paused. {role === 'volunteer' ? 'Resume it when you are ready.' : 'Your volunteer will resume it.'}</Alert>}
      {ended && <Alert tone="good" title="This conversation has ended">Thank you for taking this step. You can ask again any time from <Link viewTransition className="underline" to="/talk">Talk to someone</Link>.</Alert>}
      <div className="flex flex-wrap gap-2 pt-2" role="group" aria-label="Conversation actions">
        {role === 'volunteer' && s.status === 'assigned' && <Button onClick={() => status.mutate('active')} disabled={status.isPending}>Start conversation</Button>}
        {role === 'volunteer' && s.status === 'active' && <Button variant="secondary" onClick={() => status.mutate('paused')} disabled={status.isPending}>Pause</Button>}
        {role === 'volunteer' && s.status === 'paused' && <Button onClick={() => status.mutate('active')} disabled={status.isPending}>Resume</Button>}
        {(s.status === 'active' || s.status === 'paused') && <Button variant="secondary" onClick={() => setDlg('end')}>End conversation</Button>}
        {s.status === 'assigned' && role === 'user' && <Button variant="secondary" onClick={() => status.mutate('closed')} disabled={status.isPending}>Close without talking</Button>}
        {!ended && <Button variant="secondary" onClick={() => { setSev('concern'); setReason(''); setDlg('escalate') }}>{role === 'user' ? 'I need urgent help' : 'Escalate to my supervisor'}</Button>}
        <Link viewTransition className="inline-flex items-center min-h-[44px] px-3 underline" to={`/report?session=${s.id}`}>Report a concern</Link>
      </div>
      <ConfirmDialog open={dlg === 'end'} title="End this conversation?" confirmLabel="End conversation" busy={status.isPending} onConfirm={() => status.mutate('completed')} onCancel={() => setDlg(null)}><p>You can always start a new request later.</p></ConfirmDialog>
      <ConfirmDialog open={dlg === 'escalate'} title={role === 'user' ? 'Alert the Calming Corner team?' : 'Escalate this conversation'} confirmLabel="Send alert" danger busy={esc.isPending} confirmDisabled={reason.trim().length < 5}
        onConfirm={() => esc.mutate()} onCancel={() => setDlg(null)}>
        <p>{role === 'user' ? 'A supervisor and our safeguarding team will be told straight away, and they will look after this conversation. This does not call emergency services. If you are in immediate danger, use Get help now.' : 'Your supervisor is notified immediately and staff can then review this conversation.'}</p>
        {role === 'volunteer' && <div className="space-y-1"><label htmlFor="sev" className="block text-sm font-medium text-ink">How serious is it?</label>
          <select id="sev" value={sev} onChange={e => setSev(e.target.value as typeof sev)} className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3 text-ink"><option value="concern">Concern</option><option value="urgent">Urgent</option><option value="emergency">Emergency: someone may be in immediate danger</option></select></div>}
        <Textarea label={role === 'user' ? 'What is happening? (short)' : 'What happened? (short)'} value={reason} maxLength={1000} onChange={e => setReason(e.target.value)} />
      </ConfirmDialog>
    </div>
  )
}
