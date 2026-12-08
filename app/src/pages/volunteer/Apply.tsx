import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Chips, Input, LoadingState, Textarea } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useMyVolunteer } from '@/features/volunteer/hooks'
import { useWrite } from '@/features/wellbeing/hooks'
import { errorText } from '@/features/volunteer/eligibility'
import * as api from '@/services/volunteer'

export const INTERESTS = [['exam-stress', 'Exam stress'], ['loneliness', 'Loneliness'], ['anxiety-support', 'Worry and anxiety'], ['relationships', 'Relationships'], ['family', 'Family pressure'], ['everyday-stress', 'Everyday stress']].map(([value, label]) => ({ value, label }))
export const LANGS = [['en', 'English'], ['ur', 'Urdu'], ['ur-Latn', 'Roman Urdu']].map(([value, label]) => ({ value, label }))

export default function Apply() {
  const { user } = useAuth(); const me = useMyVolunteer(); const nav = useNavigate()
  const [name, setName] = useState(''), [bio, setBio] = useState(''), [exp, setExp] = useState('')
  const [interests, setInterests] = useState<string[]>([]), [langs, setLangs] = useState<string[]>(['en'])
  const [conduct, setConduct] = useState(false), [safe, setSafe] = useState(false), [err, setErr] = useState<string | null>(null)
  const apply = useWrite((uid, i: api.ApplyInput) => api.applyVolunteer(uid, i))
  if (!user || me.isLoading) return <LoadingState />
  if (me.data) return <Navigate to="/volunteer/dashboard" replace />
  const nameErr = name.trim().length > 0 && (name.trim().length < 2 || name.trim().length > 40) ? 'Use 2 to 40 characters.' : undefined
  const can = name.trim().length >= 2 && !nameErr && conduct && safe && langs.length > 0
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); if (!can) return; setErr(null)
    apply.mutate({ display_name: name, bio, experience: exp, interests, languages: langs }, { onSuccess: () => nav('/volunteer/dashboard'), onError: x => setErr(errorText(x)) })
  }
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-6" noValidate>
      <header className="space-y-2"><h1 className="text-3xl font-semibold">Volunteer application</h1><p className="text-muted">Becoming a Trained Peer Support Volunteer takes an application, review, training and supervision. Applying does not give you access to anyone's conversations.</p></header>
      {err && <Alert tone="danger">{err}</Alert>}
      <Input label="Alias shown to people you support" value={name} maxLength={40} onChange={e => setName(e.target.value)} error={nameErr} hint="Not your real name. Don't use a name that identifies you." required />
      <Textarea label="A little about you (optional)" value={bio} maxLength={1000} onChange={e => setBio(e.target.value)} hint="Avoid personal contact details." />
      <Textarea label="Any relevant experience (optional)" value={exp} maxLength={2000} onChange={e => setExp(e.target.value)} hint="For example volunteering, peer mentoring or training. No formal qualification is required." />
      <fieldset className="space-y-2"><legend className="font-medium">Topics you'd feel comfortable supporting</legend><Chips label="Topics" options={INTERESTS} value={interests} onChange={setInterests} /></fieldset>
      <fieldset className="space-y-2"><legend className="font-medium">Languages you can support in</legend><Chips label="Languages" options={LANGS} value={langs} onChange={setLangs} /></fieldset>
      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Our commitments (summary)</h2>
        <p className="text-sm text-muted">Draft summary, to be finalised with safeguarding staff. You will be asked to read the full policy during training.</p>
        <ul className="list-disc ps-6 text-sm text-muted space-y-1"><li>I am a peer supporter, not a therapist. I will not diagnose, treat or give medical advice.</li><li>I will keep what people share private, and only share concerns about safety with the Calming Corner team.</li><li>I will not share personal contact details or move conversations elsewhere.</li><li>I will escalate any risk of harm straight away and point people to emergency services.</li><li>I will follow my supervisor's guidance, and I accept that my access can be paused at any time.</li></ul>
        <label className="flex items-start gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5 mt-1" checked={conduct} onChange={e => setConduct(e.target.checked)} /><span>I agree to follow the volunteer code of conduct.</span></label>
        <label className="flex items-start gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5 mt-1" checked={safe} onChange={e => setSafe(e.target.checked)} /><span>I agree to the safeguarding commitments above.</span></label>
      </Card>
      <Button type="submit" disabled={!can || apply.isPending}>{apply.isPending ? 'Sending…' : 'Send application'}</Button>
    </form>
  )
}
