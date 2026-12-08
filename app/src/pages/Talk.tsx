import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, HeartHandshake, LifeBuoy, UsersRound, Wind } from 'lucide-react'
import { Alert, Button, Card, EmptyState, LoadingState, Textarea } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { sKey, useMyRequests, usePeerChat, useSessions, useUid } from '@/features/support/hooks'
import { errorText, sessionLabel } from '@/features/support/logic'
import * as api from '@/services/support'

export default function Talk() {
  const { user } = useAuth(); const uid = useUid(); const qc = useQueryClient()
  const on = usePeerChat(), reqs = useMyRequests(), sessions = useSessions()
  const [cat, setCat] = useState('anxiety_stress'), [pref, setPref] = useState('volunteer'), [note, setNote] = useState(''), [err, setErr] = useState<string | null>(null)
  const refresh = () => qc.invalidateQueries({ queryKey: sKey(uid) })
  const create = useMutation({ mutationFn: () => api.createRequest(uid, { category: cat, preference: pref, note }), onSuccess: () => { setNote(''); setErr(null); void refresh() }, onError: e => setErr(errorText(e)) })
  const cancel = useMutation({ mutationFn: api.cancelRequest, onSuccess: () => void refresh(), onError: e => setErr(errorText(e)) })
  const sel = 'w-full min-h-[44px] rounded-xl bg-bg border border-line px-3'
  const others = [['/get-help', 'Get help now', 'Emergency and crisis numbers for your country.', LifeBuoy], ['/trusted-contacts', 'Reach someone you trust', 'Prepare a message to a friend or family member.', UsersRound], ['/calm', 'Calm Center', 'Breathing and grounding, right now.', Wind], ['/professional-help', 'Find professional help', 'Psychologists, counsellors and services.', HeartHandshake]] as const

  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Talk to someone</h1>
        <p className="text-muted">You can ask to talk with a Trained Peer Support Volunteer. They listen and support. They are not therapists, they cannot diagnose or treat, and Calming Corner is not an emergency service.</p></header>
      <Alert tone="warn" title="If you may be in danger">Don't wait for a reply here. Use <Link viewTransition className="underline" to="/get-help">Get help now</Link> or contact your local emergency services.</Alert>
      {on.isLoading && <LoadingState />}
      {on.data === false && (
        <Alert tone="info" title="Peer chat isn't open yet">We only open live chat once volunteers are trained, supervised and our safeguarding process is ready. Nothing you type here is sent anywhere. These options are available now:</Alert>)}
      {on.data === false && <ul className="grid gap-3 sm:grid-cols-2">{others.map(([to, t, d, Icon]) => <li key={to}><Card interactive className="group h-full !p-5"><span aria-hidden className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/25"><Icon size={20} strokeWidth={1.75} /></span><Link viewTransition className="inline-flex items-center gap-1.5 font-display font-semibold min-h-[44px] after:absolute after:inset-0 after:content-['']" to={to}>{t}<ArrowUpRight aria-hidden size={16} className="text-muted transition duration-300 group-hover:text-accent" /></Link><p className="text-sm text-muted">{d}</p></Card></li>)}</ul>}
      {on.data && !user && <Card className="space-y-3"><p>To ask for a volunteer you need an account, so we can keep the conversation private to you.</p><div className="flex gap-3"><Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/sign-in">Sign in</Link><Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/sign-up">Create an account</Link></div></Card>}
      {on.data && user && (
        <form className="space-y-5" onSubmit={e => { e.preventDefault(); setErr(null); create.mutate() }}>
          <h2 className="text-xl font-semibold">Ask for support</h2>
          {err && <Alert tone="danger">{err}</Alert>}
          <div className="space-y-1.5"><label htmlFor="t-cat" className="block text-sm font-medium">What is it about?</label><select id="t-cat" className={sel} value={cat} onChange={e => setCat(e.target.value)}>{api.CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <fieldset className="space-y-1"><legend className="text-sm font-medium">What would help most?</legend>
            {api.PREFERENCES.map(([v, l]) => <label key={v} className="flex items-center gap-3 min-h-[44px]"><input type="radio" name="pref" className="h-5 w-5" checked={pref === v} onChange={() => setPref(v)} />{l}</label>)}</fieldset>
          <Textarea label="Anything you'd like the volunteer to know (optional)" value={note} maxLength={500} onChange={e => setNote(e.target.value)} hint="Please don't include your full name, address or phone number." />
          <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Sending…' : 'Ask for a volunteer'}</Button>
        </form>)}
      {on.data && user && (
        <section aria-labelledby="my-h" className="space-y-3"><h2 id="my-h" className="text-xl font-semibold">Your requests</h2>
          {reqs.data?.length === 0 && <EmptyState title="No requests yet" />}
          <ul className="space-y-3">{reqs.data?.map(r => {
            const s = sessions.data?.find(x => x.request_id === r.id)
            return <li key={r.id}><Card className="!p-4 flex flex-wrap items-center justify-between gap-3">
              <div><p className="font-semibold">{api.CATEGORIES.find(c => c[0] === r.category)?.[1] ?? r.category}</p>
                <p className="text-sm text-muted" role="status">{s ? sessionLabel[s.status] : r.status === 'waiting' ? 'Waiting for a volunteer. You can leave this page and come back.' : r.status === 'closed' ? 'Cancelled' : sessionLabel[r.status]}</p></div>
              {s && ['assigned', 'active', 'paused', 'escalated'].includes(s.status) && <Link viewTransition className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-accent text-accent-ink font-semibold" to={`/chat/${s.id}`}>Open conversation</Link>}
              {s && ['completed', 'closed'].includes(s.status) && <Link viewTransition className="underline inline-flex items-center min-h-[44px]" to={`/chat/${s.id}`}>View</Link>}
              {!s && r.status === 'waiting' && <Button variant="secondary" disabled={cancel.isPending} onClick={() => cancel.mutate(r.id)}>Cancel request</Button>}
            </Card></li>
          })}</ul></section>)}
    </div>
  )
}
