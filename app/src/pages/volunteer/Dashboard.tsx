import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Alert, Badge, Button, Card, Input, LoadingState, Textarea } from '@/components/ui'
import Markdown from '@/components/Markdown'
import { useAuth } from '@/features/auth/AuthContext'
import { usePeerChat } from '@/features/support/hooks'
import { useHasSupervisor, useModules, useMyTraining, useMyVolunteer, useSlots } from '@/features/volunteer/hooks'
import { useWrite } from '@/features/wellbeing/hooks'
import { DAYS, eligibility, errorText, statusText } from '@/features/volunteer/eligibility'
import * as api from '@/services/volunteer'

export default function VolunteerDashboard() {
  const { user } = useAuth(); const me = useMyVolunteer(); const v = me.data
  const modules = useModules(!!v), training = useMyTraining(!!v), slots = useSlots(!!v), sup = useHasSupervisor(!!v)
  const chatOn = usePeerChat().data === true
  const [err, setErr] = useState<string | null>(null)
  const status = useWrite((uid, s: 'available' | 'away' | 'offline') => api.setMyStatus(uid, s))
  const train = useWrite((uid, a: { id: string; s: 'in_progress' | 'completed' | 'not_started' }) => api.setTraining(uid, a.id, a.s))
  const addSlot = useWrite((uid, s: { weekday: number; start_time: string; end_time: string }) => api.addSlot(uid, s))
  const rmSlot = useWrite((_u, id: string) => api.removeSlot(id))
  const saveProfile = useWrite((uid, i: api.ApplyInput) => api.updateVolunteerProfile(uid, i))
  const [day, setDay] = useState('1'), [from, setFrom] = useState('18:00'), [to, setTo] = useState('20:00'), [slotErr, setSlotErr] = useState<string | null>(null)
  const [name, setName] = useState<string | null>(null), [bio, setBio] = useState<string | null>(null), [exp, setExp] = useState<string | null>(null), [saved, setSaved] = useState(false)

  if (me.isLoading) return <LoadingState />
  if (me.isError) return <Alert tone="warn" title="We couldn't load your volunteer area">Please try again in a moment.</Alert>
  if (!v || !user) return <Navigate to="/volunteer" replace />
  const mods = modules.data ?? [], tr = training.data ?? []
  const el = eligibility(v, mods, tr, !!sup.data)
  const act = (fn: (cb: { onError: (e: unknown) => void; onSuccess?: () => void }) => void) => { setErr(null); fn({ onError: e => setErr(errorText(e)) }) }
  const locked = v.status === 'suspended' || v.status === 'under_review'

  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Volunteer area</h1>
        <p className="flex flex-wrap items-center gap-2 text-muted">Trained Peer Support Volunteer · alias <strong className="text-ink">{v.display_name}</strong> <Badge tone={v.status === 'available' ? 'good' : v.status === 'suspended' ? 'warn' : 'neutral'} icon={v.status === 'available' ? '✓' : undefined}>{statusText[v.status]}</Badge></p></header>
      {err && <Alert tone="danger">{err}</Alert>}
      {v.status === 'available' && <p><Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/volunteer/queue">Go to the support queue</Link></p>}
      {chatOn ? <Alert tone="good" title="Peer chat is open">When you are available, people can be connected to you. Use the support queue to take a conversation.</Alert>
        : <Alert tone="info" title="Live chat is not open yet">Even when you are available, nobody can be connected to you until the Calming Corner team switches chat on after safeguarding is in place.</Alert>}
      {v.status === 'suspended' && <Alert tone="warn" title="Your volunteer access is paused">Please contact your supervisor or the Calming Corner team.</Alert>}

      <Card className="space-y-4" aria-labelledby="el-h"><h2 id="el-h" className="text-xl font-semibold">Before you can be available</h2>
        <ul className="space-y-2">{el.checks.map(c => <li key={c.id} className="flex gap-3"><span aria-hidden className="font-semibold">{c.done ? '✓' : '○'}</span><span><span className="sr-only">{c.done ? 'Done: ' : 'Not yet: '}</span>{c.label}{!c.done && c.hint && <span className="block text-sm text-muted">{c.hint}</span>}</span></li>)}</ul>
        <div role="group" aria-label="My status" className="flex flex-wrap gap-2 pt-2">
          {(['available', 'away', 'offline'] as const).map(s => (
            <Button key={s} variant={v.status === s ? 'primary' : 'secondary'} aria-pressed={v.status === s} disabled={locked || status.isPending || (s === 'available' && !el.eligible)}
              onClick={() => act(cb => status.mutate(s, cb))}>{v.status === s ? '✓ ' : ''}{statusText[s]}</Button>))}
        </div>
        {!el.eligible && !locked && <p className="text-sm text-muted">“Available” unlocks when every item above is done.</p>}
      </Card>

      <section className="space-y-4" aria-labelledby="tr-h"><h2 id="tr-h" className="text-xl font-semibold">Training</h2>
        {modules.isLoading && <LoadingState />}
        {modules.data?.length === 0 && <Alert tone="info" title="Training is being prepared">The modules are written with safeguarding staff and published after review. You'll be able to start them here.</Alert>}
        <p className="text-sm text-muted">You mark modules as done yourself. Your supervisor reviews your progress.</p>
        <ul className="space-y-3">{mods.map(m => {
          const t = tr.find(x => x.module_id === m.id)?.status ?? 'not_started', done = t === 'completed'
          return <li key={m.id}><Card className="!p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{m.title}{!m.required && <span className="text-sm text-muted"> (optional)</span>}</h3>
              <Badge tone={done ? 'good' : 'neutral'} icon={done ? '✓' : undefined}>{done ? 'Completed' : t === 'in_progress' ? 'In progress' : t === 'needs_review' ? 'Needs review' : 'Not started'}</Badge></div>
            {m.description && <p className="text-sm text-muted">{m.description}</p>}
            {m.content_md && <details><summary className="cursor-pointer min-h-[44px] flex items-center underline">Read this module</summary><div className="pt-2"><Markdown source={m.content_md} /></div></details>}
            <div className="flex flex-wrap gap-2">
              {!done && t === 'not_started' && <Button variant="secondary" disabled={train.isPending} onClick={() => act(cb => train.mutate({ id: m.id, s: 'in_progress' }, cb))}>Start<span className="sr-only"> {m.title}</span></Button>}
              {!done && <Button disabled={train.isPending} onClick={() => act(cb => train.mutate({ id: m.id, s: 'completed' }, cb))}>Mark complete<span className="sr-only">: {m.title}</span></Button>}
              {done && <Button variant="ghost" disabled={train.isPending} onClick={() => act(cb => train.mutate({ id: m.id, s: 'in_progress' }, cb))}>Reopen<span className="sr-only"> {m.title}</span></Button>}
            </div></Card></li>
        })}</ul>
      </section>

      <section className="space-y-4" aria-labelledby="av-h"><h2 id="av-h" className="text-xl font-semibold">When you can help</h2>
        <p className="text-sm text-muted">Times are saved in your device's time zone. This helps the team plan; it doesn't commit you.</p>
        {slots.data?.length === 0 && <p className="text-muted">No times added yet.</p>}
        <ul className="space-y-2">{slots.data?.map(s => <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-4 py-2"><span>{DAYS[s.weekday]}, {s.start_time.slice(0, 5)} to {s.end_time.slice(0, 5)}</span>
          <Button variant="ghost" aria-label={`Remove ${DAYS[s.weekday]} ${s.start_time.slice(0, 5)}`} onClick={() => rmSlot.mutate(s.id)}>Remove</Button></li>)}</ul>
        <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); if (to <= from) return setSlotErr('The end time must be after the start time.'); setSlotErr(null); addSlot.mutate({ weekday: Number(day), start_time: from, end_time: to }) }}>
          <div><label htmlFor="sl-d" className="block text-sm font-medium mb-1">Day</label><select id="sl-d" value={day} onChange={e => setDay(e.target.value)} className="min-h-[44px] rounded-xl bg-bg border border-line px-3">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></div>
          <div><label htmlFor="sl-f" className="block text-sm font-medium mb-1">From</label><input id="sl-f" type="time" value={from} onChange={e => setFrom(e.target.value)} className="min-h-[44px] rounded-xl bg-bg border border-line px-3" /></div>
          <div><label htmlFor="sl-t" className="block text-sm font-medium mb-1">To</label><input id="sl-t" type="time" value={to} onChange={e => setTo(e.target.value)} className="min-h-[44px] rounded-xl bg-bg border border-line px-3" /></div>
          <Button type="submit" variant="secondary" disabled={addSlot.isPending}>Add time</Button>
        </form>
        {slotErr && <p role="alert" className="text-sm text-danger">{slotErr}</p>}
      </section>

      <section className="space-y-4" aria-labelledby="pf-h"><h2 id="pf-h" className="text-xl font-semibold">Your volunteer profile</h2>
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); setSaved(false); saveProfile.mutate({ display_name: name ?? v.display_name, bio: bio ?? v.bio ?? '', experience: exp ?? v.experience ?? '', interests: v.interests, languages: v.languages }, { onSuccess: () => setSaved(true), onError: x => setErr(errorText(x)) }) }}>
          <Input label="Alias" value={name ?? v.display_name} maxLength={40} onChange={e => setName(e.target.value)} />
          <Textarea label="About you" value={bio ?? v.bio ?? ''} maxLength={1000} onChange={e => setBio(e.target.value)} />
          <Textarea label="Experience" value={exp ?? v.experience ?? ''} maxLength={2000} onChange={e => setExp(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={saveProfile.isPending}>Save profile</Button>{saved && <span role="status" className="ml-3 text-muted">Saved.</span>}
        </form>
      </section>
      <p className="text-sm text-muted">Need support yourself? Volunteers matter too. <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</p>
    </div>
  )
}
