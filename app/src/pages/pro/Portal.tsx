import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, Chips, Input, ListEditor, LoadingState, Textarea } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { LocationsEditor } from '@/features/directory/LocationsEditor'
import { dirError, referralLabel } from '@/features/directory/filter'
import { LANGS } from '@/pages/volunteer/Apply'
import * as api from '@/services/directory'

const blank: api.ProInput = { display_name: '', kind: 'psychologist', bio: '', languages: ['en'], age_groups: [], specialties: [], cost_info: '', contact_email: '', contact_phone: '', website: '', accepts_referrals: false }
const toInput = (p: api.MyPro): api.ProInput => ({ display_name: p.display_name, kind: p.kind, bio: p.bio ?? '', languages: p.languages, age_groups: p.age_groups, specialties: p.specialties, cost_info: p.cost_info ?? '', contact_email: p.contact_email ?? '', contact_phone: p.contact_phone ?? '', website: p.website ?? '', accepts_referrals: p.accepts_referrals })
const statusText: Record<string, string> = { unverified: 'Not yet submitted for checking', pending: 'Waiting to be checked', verified: 'Verified', rejected: 'Not verified' }

export default function Portal() {
  const { user } = useAuth(); const uid = user?.id ?? ''; const qc = useQueryClient()
  const me = useQuery({ queryKey: ['me', uid, 'pro'], queryFn: () => api.getMyPro(uid), enabled: !!uid })
  const [form, setForm] = useState<api.ProInput | null>(null), [err, setErr] = useState<string | null>(null), [saved, setSaved] = useState(false)
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['me', uid] }); void qc.invalidateQueries({ queryKey: ['dir'] }) }
  const p = me.data
  const save = useMutation({ mutationFn: (i: api.ProInput) => (p ? api.updatePro(p.id, i) : api.createPro(uid, i)), onSuccess: () => { setErr(null); setSaved(true); setForm(null); refresh() }, onError: e => setErr(dirError(e)) })
  if (me.isLoading) return <LoadingState />
  if (me.isError) return <Alert tone="warn" title="We couldn't load your profile">Please try again.</Alert>
  const f = form ?? (p ? toInput(p) : blank)
  const set = <K extends keyof api.ProInput>(k: K, v: api.ProInput[K]) => { setSaved(false); setForm({ ...f, [k]: v }) }
  const valid = f.display_name.trim().length >= 2 && !(f.contact_email && !/^\S+@\S+\.\S+$/.test(f.contact_email)) && !(f.website && !/^https:\/\//.test(f.website))
  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-2"><h1 className="text-3xl font-semibold">{p ? 'Your professional profile' : 'List yourself as a professional'}</h1>
        <p className="text-muted">Calming Corner lists psychologists, counsellors and similar professionals after checking their licence or registration. Nothing is public until the team has verified and published your profile.</p></header>
      {p && <Card className="space-y-2"><h2 className="text-lg font-semibold">Status</h2>
        <p className="flex flex-wrap items-center gap-2"><Badge tone={p.verification === 'verified' ? 'good' : 'neutral'} icon={p.verification === 'verified' ? '✓' : undefined}>{statusText[p.verification]}</Badge><Badge tone={p.published ? 'good' : 'neutral'} icon={p.published ? '✓' : undefined}>{p.published ? 'Visible in the directory' : 'Not visible in the directory'}</Badge></p>
        {p.verification === 'verified' && !p.published && <p className="text-sm text-muted">You are verified. The team publishes your listing after a final review. This also happens again after you change what the public reads.</p>}
        {p.verification === 'pending' && <p className="text-sm text-muted">Add your evidence below so the team can check it.</p>}
        {p.verification === 'rejected' && <p className="text-sm text-muted">The team could not verify this profile. Contact Calming Corner if you think this is a mistake.</p>}</Card>}
      {p?.published && <Alert tone="warn" title="Editing a public profile">If you change your name, type, bio, specialties, cost, contact details, languages or age groups, your listing goes offline until the team re-checks it. Changing "accepts requests" doesn't.</Alert>}
      {err && <Alert tone="danger">{err}</Alert>}
      {saved && <Alert tone="good">Saved.</Alert>}
      <form className="space-y-5" onSubmit={e => { e.preventDefault(); if (valid) save.mutate(f) }} noValidate>
        <Input label="Name as shown to the public" value={f.display_name} maxLength={120} onChange={e => set('display_name', e.target.value)} required />
        <div className="space-y-1.5"><label htmlFor="pk" className="block text-sm font-medium">Type of professional</label><select id="pk" className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3" value={f.kind} onChange={e => set('kind', e.target.value)}>{api.PRO_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <Textarea label="About you" value={f.bio} maxLength={2000} onChange={e => set('bio', e.target.value)} hint="Describe your approach in plain words. Don't promise cures or results." />
        <fieldset className="space-y-2"><legend className="font-medium">Languages</legend><Chips label="Languages" options={LANGS} value={f.languages} onChange={v => set('languages', v)} /></fieldset>
        <fieldset className="space-y-2"><legend className="font-medium">Age groups you work with</legend><Chips label="Age groups" options={api.AGE_GROUPS.map(([value, label]) => ({ value, label }))} value={f.age_groups} onChange={v => set('age_groups', v)} /></fieldset>
        <ListEditor label="Specialties" items={f.specialties} onChange={v => set('specialties', v)} placeholder="e.g. exam stress" />
        <Input label="Cost (optional)" value={f.cost_info} onChange={e => set('cost_info', e.target.value)} hint="Shown as reported by you unless the team checks it." />
        <Input label="Contact email (optional, public)" type="email" value={f.contact_email} onChange={e => set('contact_email', e.target.value)} />
        <Input label="Contact phone (optional, public)" value={f.contact_phone} onChange={e => set('contact_phone', e.target.value)} />
        <Input label="Website (optional, https only)" value={f.website} onChange={e => set('website', e.target.value)} error={f.website && !/^https:\/\//.test(f.website) ? 'The address must start with https://' : undefined} />
        <label className="flex items-start gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5 mt-1" checked={f.accepts_referrals} onChange={e => set('accepts_referrals', e.target.checked)} /><span>People can send me a request through Calming Corner. I will see only the message they choose to share, not who they are.</span></label>
        <Button type="submit" disabled={!valid || save.isPending}>{save.isPending ? 'Saving…' : p ? 'Save changes' : 'Create my profile'}</Button>
      </form>
      {p && <Evidence proId={p.id} uid={uid} />}
      {p && <LocationsEditor owner={{ professional_id: p.id }} />}
      {p && <Incoming proId={p.id} />}
      <p className="text-sm text-muted">Need help yourself? <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</p>
    </div>
  )
}

function Evidence({ proId, uid }: { proId: string; uid: string }) {
  const qc = useQueryClient(); const q = useQuery({ queryKey: ['me', uid, 'evidence'], queryFn: () => api.listMyEvidence(proId) })
  const [type, setType] = useState('licence'), [num, setNum] = useState(''), [body, setBody] = useState(''), [file, setFile] = useState<File | null>(null), [err, setErr] = useState<string | null>(null)
  const m = useMutation({ mutationFn: () => api.submitEvidence(uid, proId, { evidence_type: type, licence_number: num, issuing_body: body }, file), onSuccess: () => { setNum(''); setBody(''); setFile(null); setErr(null); void qc.invalidateQueries({ queryKey: ['me', uid, 'evidence'] }) }, onError: e => setErr(dirError(e)) })
  const fileErr = file ? api.checkDoc(file) : null
  return (
    <section className="space-y-3" aria-labelledby="ev-h"><h2 id="ev-h" className="text-xl font-semibold">Verification evidence</h2>
      <p className="text-sm text-muted">Only the Calming Corner team can open what you upload. It is never shown to the public.</p>
      {err && <Alert tone="danger">{err}</Alert>}
      <ul className="space-y-2">{q.data?.map(e => <li key={e.id} className="rounded-xl bg-surface-2 px-4 py-2 text-sm"><span className="font-medium">{api.EVIDENCE_TYPES.find(x => x[0] === e.evidence_type)?.[1]}</span>{e.licence_number ? ` · ${e.licence_number}` : ''}{e.document_path ? ' · file attached' : ''} · <span className="text-muted">{statusText[e.status]}</span>{e.notes ? ` · ${e.notes}` : ''}</li>)}</ul>
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (!fileErr) m.mutate() }}>
        <div className="space-y-1.5"><label htmlFor="et" className="block text-sm font-medium">Type of evidence</label><select id="et" className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3" value={type} onChange={e => setType(e.target.value)}>{api.EVIDENCE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <Input label="Licence or registration number" value={num} onChange={e => setNum(e.target.value)} />
        <Input label="Issued by (e.g. the professional body)" value={body} onChange={e => setBody(e.target.value)} />
        <div className="space-y-1.5"><label htmlFor="ef" className="block text-sm font-medium">Document (PDF, JPG or PNG, up to 15 MB)</label><input id="ef" type="file" accept="application/pdf,image/jpeg,image/png" className="block w-full min-h-[44px]" onChange={e => setFile(e.target.files?.[0] ?? null)} />{fileErr && <p role="alert" className="text-sm text-danger">{fileErr}</p>}</div>
        <Button type="submit" variant="secondary" disabled={m.isPending || !!fileErr || (!num.trim() && !file)}>Submit evidence</Button>
      </form></section>
  )
}

function Incoming({ proId }: { proId: string }) {
  const qc = useQueryClient(); const q = useQuery({ queryKey: ['pro-incoming', proId], queryFn: () => api.listIncomingReferrals(proId), refetchInterval: 15000 })
  const m = useMutation({ mutationFn: (a: { id: string; s: 'accepted' | 'declined' | 'completed' }) => api.setReferralStatus(a.id, a.s), onSuccess: () => void qc.invalidateQueries({ queryKey: ['pro-incoming', proId] }) })
  return (
    <section className="space-y-3" aria-labelledby="in-h"><h2 id="in-h" className="text-xl font-semibold">Requests from people</h2>
      <p className="text-sm text-muted">You see only the message the person chose to share, not who they are. Accepting tells them you're happy to hear from them through the contact details on your listing. Calming Corner does not pass on their contact details.</p>
      {q.data?.length === 0 && <p className="text-muted">No requests yet.</p>}
      <ul className="space-y-3">{q.data?.map(r => (
        <li key={r.id}><Card className="!p-4 space-y-2"><p className="whitespace-pre-wrap break-words">{r.message ?? 'No message.'}</p>
          <p className="text-sm text-muted"><time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString()}</time> · {referralLabel[r.status]}</p>
          <div className="flex flex-wrap gap-2">
            {r.status === 'requested' && <><Button variant="secondary" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, s: 'accepted' })}>Accept<span className="sr-only"> request from {new Date(r.created_at).toLocaleDateString()}</span></Button><Button variant="ghost" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, s: 'declined' })}>Decline<span className="sr-only"> request from {new Date(r.created_at).toLocaleDateString()}</span></Button></>}
            {r.status === 'accepted' && <Button variant="secondary" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, s: 'completed' })}>Mark completed</Button>}
          </div></Card></li>))}</ul></section>
  )
}
