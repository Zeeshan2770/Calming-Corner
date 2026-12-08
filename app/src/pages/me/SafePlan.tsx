import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, Chips, ListEditor, LoadingState } from '@/components/ui'
import { SUPPORT_PREFS } from '@/features/wellbeing/constants'
import { useContacts, useSafePlan, useWrite } from '@/features/wellbeing/hooks'
import { friendlyError } from '@/lib/errors'
import * as api from '@/services/wellbeing'
import type { SafePlan as Plan } from '@/types'

const blank: Plan = { helps_me: [], makes_harder: [], safe_places: [], support_preferences: [] }

export default function SafePlan() {
  const q = useSafePlan(), contacts = useContacts(), save = useWrite(api.saveSafePlan)
  const [plan, setPlan] = useState<Plan>(blank), [ready, setReady] = useState(false), [msg, setMsg] = useState<{ tone: 'good' | 'danger'; text: string } | null>(null)
  useEffect(() => { if (q.isSuccess && !ready) { setPlan(q.data ?? blank); setReady(true) } }, [q.isSuccess, q.data, ready])
  const set = <K extends keyof Plan>(k: K) => (v: Plan[K]) => { setPlan({ ...plan, [k]: v }); setMsg(null) }
  const onSave = async () => { try { await save.mutateAsync(plan); setMsg({ tone: 'good', text: 'Your safe plan is saved.' }) } catch (e) { setMsg({ tone: 'danger', text: friendlyError(e) }) } }

  if (q.isLoading) return <LoadingState />
  if (q.isError) return <Alert tone="warn" title="We couldn't load your safe plan">{friendlyError(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button></Alert>
  return (
    <div className="space-y-6 max-w-2xl">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">My safe plan</h1>
        <p className="text-muted">Your own words, for hard moments. Write it when you feel steady so it's there when you don't.</p></header>
      <Alert tone="info" title="Privacy">Only you can see this plan. Calming Corner never contacts anyone for you, and volunteers and staff can't read it.</Alert>
      <Card className="space-y-6">
        <section className="space-y-2"><h2 className="font-semibold text-lg">People I can contact</h2>
          {contacts.data?.length
            ? <ul className="space-y-1">{contacts.data.map(c => <li key={c.id} className="text-muted">{c.name} <span className="text-sm">({c.relationship.replace('_', ' ')})</span></li>)}</ul>
            : <p className="text-muted">No one added yet.</p>}
          <Link viewTransition to="/trusted-contacts" className="underline inline-flex items-center min-h-[44px]">Manage trusted contacts</Link>
        </section>
        <ListEditor label="Things that usually help me" items={plan.helps_me} onChange={set('helps_me')} placeholder="e.g. a short walk" />
        <ListEditor label="Things that make it harder" items={plan.makes_harder} onChange={set('makes_harder')} placeholder="e.g. staying up late" />
        <ListEditor label="Places where I feel safe" items={plan.safe_places} onChange={set('safe_places')} placeholder="e.g. my room, the library" />
        <section className="space-y-2"><h2 className="font-semibold text-lg">How I'd like support</h2>
          <Chips label="Support preferences" options={SUPPORT_PREFS} value={plan.support_preferences} onChange={set('support_preferences')} /></section>
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <Button onClick={onSave} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save my plan'}</Button>
      </Card>
      <p className="text-sm text-muted">In an emergency, use <Link viewTransition className="underline text-ink" to="/get-help">Get help now</Link>. A plan can't replace emergency or professional help.</p>
    </div>
  )
}
