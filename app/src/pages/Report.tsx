import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Textarea } from '@/components/ui'
import { useUid } from '@/features/support/hooks'
import { errorText } from '@/features/support/logic'
import * as api from '@/services/support'

export default function Report() {
  const uid = useUid(); const [sp] = useSearchParams(); const session = sp.get('session')
  const [cat, setCat] = useState('user_safety'), [sev, setSev] = useState('medium'), [desc, setDesc] = useState(''), [err, setErr] = useState<string | null>(null), [done, setDone] = useState(false)
  const m = useMutation({ mutationFn: () => api.reportIncident(uid, { category: cat, severity: sev, description: desc, session_id: session }), onSuccess: () => setDone(true), onError: e => setErr(errorText(e)) })
  const sel = 'w-full min-h-[44px] rounded-xl bg-bg border border-line px-3'
  if (done) return <div className="max-w-2xl space-y-4"><h1 className="text-3xl font-semibold">Thank you</h1><Alert tone="good" title="Your report was received">Our safeguarding team will look at it. We may not be able to reply to you about the outcome. If anyone may be in danger right now, use <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</Alert></div>
  return (
    <form className="max-w-2xl space-y-5" onSubmit={e => { e.preventDefault(); setErr(null); m.mutate() }}>
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Report a concern</h1><p className="text-muted">Tell our safeguarding team about anything that worried you. Only trained safeguarding staff can read reports.</p></header>
      <Alert tone="warn" title="This is not an emergency line">If someone may be in danger right now, use <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</Alert>
      {err && <Alert tone="danger">{err}</Alert>}
      <div className="space-y-1.5"><label htmlFor="r-c" className="block text-sm font-medium">What is it about?</label><select id="r-c" className={sel} value={cat} onChange={e => setCat(e.target.value)}>{api.INCIDENT_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div className="space-y-1.5"><label htmlFor="r-s" className="block text-sm font-medium">How serious does it feel?</label><select id="r-s" className={sel} value={sev} onChange={e => setSev(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></div>
      <Textarea label="What happened?" rows={6} value={desc} maxLength={5000} onChange={e => setDesc(e.target.value)} hint="At least 10 characters. Say what you saw or heard." error={desc.length > 0 && desc.trim().length < 10 ? 'Please write a little more.' : undefined} />
      {session && <p className="text-sm text-muted">This report will be linked to the conversation you came from.</p>}
      <Button type="submit" disabled={desc.trim().length < 10 || m.isPending}>{m.isPending ? 'Sending…' : 'Send report'}</Button>
    </form>
  )
}
