import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, ConfirmDialog, Input, LoadingState } from '@/components/ui'
import { COUNTRIES } from '@/config/site'
import { useAuth } from '@/features/auth/AuthContext'
import { useNotifPrefs, useProfile, useWrite } from '@/features/wellbeing/hooks'
import { friendlyError } from '@/lib/errors'
import * as api from '@/services/wellbeing'
import type { NotificationPrefs, Profile } from '@/types'

const defaults: NotificationPrefs = { training_reminders: true, system_messages: true, new_message_alerts: true, email_enabled: false }
const deleteMsg = { last_super_admin: "You're the only super admin, so the account can't be deleted until another one exists.", reassign_volunteers_first: 'You supervise volunteers. Please ask an admin to reassign them first.', unavailable: "We couldn't delete the account right now. Please try again later, or contact us." }

export default function Settings() {
  const { user, signOut } = useAuth(); const nav = useNavigate(); const qc = useQueryClient()
  const prof = useProfile(), prefsQ = useNotifPrefs()
  const saveProfile = useWrite((uid, p: Partial<Profile>) => api.updateProfile(uid, p)), savePrefs = useWrite(api.saveNotificationPrefs)
  const [p, setP] = useState<Profile>({ display_name: '', preferred_language: 'en', country_code: null }), [n, setN] = useState(defaults)
  const [pReady, setPReady] = useState(false), [nReady, setNReady] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'good' | 'danger'; text: string } | null>(null)
  const [confirm, setConfirm] = useState(false), [typed, setTyped] = useState(''), [deleting, setDeleting] = useState(false), [delErr, setDelErr] = useState<string | null>(null)

  useEffect(() => { if (prof.isSuccess && !pReady) { if (prof.data) setP({ ...prof.data, display_name: prof.data.display_name ?? '' }); setPReady(true) } }, [prof.isSuccess, prof.data, pReady])
  useEffect(() => { if (prefsQ.isSuccess && !nReady) { if (prefsQ.data) setN(prefsQ.data); setNReady(true) } }, [prefsQ.isSuccess, prefsQ.data, nReady])

  const saveAll = async () => {
    try { await saveProfile.mutateAsync(p); await savePrefs.mutateAsync(n); setMsg({ tone: 'good', text: 'Settings saved.' }) } catch (e) { setMsg({ tone: 'danger', text: friendlyError(e) }) }
  }
  const exportData = async () => {
    try {
      const data = await api.exportMyData(user!.id)
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a'); a.href = url; a.download = 'calming-corner-my-data.json'; a.click(); URL.revokeObjectURL(url)
      setMsg({ tone: 'good', text: 'Your data was downloaded to your device.' })
    } catch (e) { setMsg({ tone: 'danger', text: friendlyError(e) }) }
  }
  const doDelete = async () => {
    setDeleting(true); setDelErr(null)
    const r = await api.deleteMyAccount().catch(() => ({ ok: false as const, reason: 'unavailable' as const }))
    if (r.ok) { qc.clear(); await signOut(); nav('/') } else { setDelErr(deleteMsg[r.reason]); setDeleting(false) }
  }
  const Check = ({ id, label, k, note }: { id: string; label: string; k: keyof NotificationPrefs; note?: string }) => (
    <label htmlFor={id} className="flex items-center gap-3 min-h-[44px]"><input id={id} type="checkbox" className="h-5 w-5" checked={n[k]} onChange={e => setN({ ...n, [k]: e.target.checked })} />
      <span>{label}{note && <span className="block text-sm text-muted">{note}</span>}</span></label>
  )

  if (prof.isLoading || prefsQ.isLoading) return <LoadingState />
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-3xl font-semibold">Settings</h1>
      <Card className="space-y-4"><h2 className="text-xl font-semibold">About you</h2>
        <p className="text-sm text-muted">Signed in as {user?.email}. We keep as little as possible about you.</p>
        <Input label="Name or nickname (optional)" value={p.display_name ?? ''} maxLength={60} onChange={e => setP({ ...p, display_name: e.target.value })} />
        <label className="block space-y-1.5"><span className="block text-sm font-medium">Country (used to show the right emergency services)</span>
          <select value={p.country_code ?? ''} onChange={e => setP({ ...p, country_code: e.target.value || null })} className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3">
            <option value="">Not set</option>{COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
      </Card>
      <Card className="space-y-2"><h2 className="text-xl font-semibold">Notifications</h2>
        <p className="text-sm text-muted">Important alerts about your safety and account are always on.</p>
        <Check id="n1" k="new_message_alerts" label="New message alerts" /><Check id="n2" k="system_messages" label="Updates from Calming Corner" />
        <Check id="n3" k="training_reminders" label="Training reminders (volunteers)" /><Check id="n4" k="email_enabled" label="Also send by email" note="Off by default." />
      </Card>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <Button onClick={saveAll} disabled={saveProfile.isPending || savePrefs.isPending}>{saveProfile.isPending || savePrefs.isPending ? 'Saving…' : 'Save settings'}</Button>

      <Card className="space-y-3"><h2 className="text-xl font-semibold">Your data</h2>
        <p className="text-muted">Your mood entries, journal, safe plan and contacts belong to you. You can download a copy, or delete your account and everything in it.</p>
        <div className="flex flex-wrap gap-3"><Button variant="secondary" onClick={exportData}>Download my data</Button><Button variant="secondary" onClick={() => { setTyped(''); setDelErr(null); setConfirm(true) }}>Delete my account</Button></div>
      </Card>

      <ConfirmDialog open={confirm} title="Delete your account?" confirmLabel="Delete everything" danger busy={deleting} confirmDisabled={typed !== 'DELETE'} onCancel={() => setConfirm(false)} onConfirm={doDelete}>
        <p>This permanently deletes your account, mood entries, journal, safe plan and contacts. It can't be undone. Consider downloading your data first.</p>
        <Input label='Type DELETE to confirm' value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" />
        {delErr && <Alert tone="danger">{delErr}</Alert>}
      </ConfirmDialog>
    </div>
  )
}
