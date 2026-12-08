import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, ConfirmDialog, EmptyState, Input, LoadingState, Textarea } from '@/components/ui'
import { DEFAULT_MESSAGE, RELATIONSHIPS } from '@/features/wellbeing/constants'
import { useContacts, useWrite } from '@/features/wellbeing/hooks'
import { friendlyError } from '@/lib/errors'
import * as api from '@/services/wellbeing'
import type { ContactInput, Relationship, TrustedContact } from '@/types'

const blank: ContactInput = { name: '', relationship: 'trusted_person', phone: '', email: '', notes: '', message_template: DEFAULT_MESSAGE }
const digits = (p: string) => p.replace(/[^\d+]/g, '')

function ReachOut({ c, onClose }: { c: TrustedContact; onClose: () => void }) {
  const [msg, setMsg] = useState(c.message_template || DEFAULT_MESSAGE), [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const copy = async () => { try { await navigator.clipboard.writeText(msg); setCopied('yes') } catch { setCopied('no') } }
  const btn = 'inline-flex items-center justify-center min-h-[44px] px-5 rounded-full border border-line font-semibold hover:bg-surface-2'
  return (
    <Card className="space-y-4 !border-accent">
      <h2 className="text-xl font-semibold">Message {c.name}</h2>
      <Textarea label="Your message (edit it however you like)" value={msg} onChange={e => { setMsg(e.target.value); setCopied(null) }} maxLength={1000} />
      <p className="text-sm text-muted">Calming Corner never sends anything for you. These buttons open your own phone or email app, and you decide whether to send.</p>
      <div className="flex flex-wrap gap-2">
        {c.phone && <a className={btn} href={`sms:${digits(c.phone)}?body=${encodeURIComponent(msg)}`}>Open in Messages</a>}
        {c.phone && <a className={btn} href={`tel:${digits(c.phone)}`}>Call</a>}
        {c.email && <a className={btn} href={`mailto:${c.email}?subject=${encodeURIComponent('Could we talk?')}&body=${encodeURIComponent(msg)}`}>Open in Email</a>}
        <Button variant="secondary" onClick={copy}>Copy message</Button>
        <Button variant="ghost" onClick={onClose}>Close</Button>
      </div>
      <p role="status" className="text-sm">{copied === 'yes' ? 'Copied.' : copied === 'no' ? "Couldn't copy automatically. Please select the text and copy it." : ''}</p>
    </Card>
  )
}

export default function TrustedContacts() {
  const q = useContacts(), add = useWrite(api.addContact), upd = useWrite((_u, a: { id: string; c: ContactInput }) => api.updateContact(a.id, a.c)), del = useWrite((_u, id: string) => api.deleteContact(id))
  const [form, setForm] = useState<ContactInput | null>(null), [editId, setEditId] = useState<string | null>(null)
  const [reach, setReach] = useState<TrustedContact | null>(null), [toDelete, setToDelete] = useState<TrustedContact | null>(null), [err, setErr] = useState<string | null>(null)

  const openNew = () => { setForm(blank); setEditId(null); setErr(null) }
  const openEdit = (c: TrustedContact) => { setForm({ name: c.name, relationship: c.relationship, phone: c.phone ?? '', email: c.email ?? '', notes: c.notes ?? '', message_template: c.message_template }); setEditId(c.id); setErr(null) }
  const save = async () => {
    if (!form) return
    if (!form.name.trim()) return setErr('Please add a name.')
    if (!form.phone?.trim() && !form.email?.trim()) return setErr('Please add a phone number or an email address.')
    if (form.email?.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return setErr('That email address does not look right.')
    try { editId ? await upd.mutateAsync({ id: editId, c: form }) : await add.mutateAsync(form); setForm(null); setEditId(null) } catch (e) { setErr(friendlyError(e)) }
  }
  const f = form

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2"><h1 className="text-3xl font-semibold">Trusted contacts</h1>
          <p className="text-muted">People you'd feel okay reaching out to. They are never contacted automatically.</p></div>
        {!f && <Button onClick={openNew}>Add a contact</Button>}
      </header>
      <Alert tone="info" title="Private">Only you can see these details. They are not shared with volunteers, staff or other apps.</Alert>

      {f && (
        <Card className="space-y-4">
          <h2 className="text-xl font-semibold">{editId ? 'Edit contact' : 'Add a contact'}</h2>
          <Input label="Name" value={f.name} maxLength={80} onChange={e => setForm({ ...f, name: e.target.value })} />
          <label className="block space-y-1.5"><span className="block text-sm font-medium">Who are they to you?</span>
            <select value={f.relationship} onChange={e => setForm({ ...f, relationship: e.target.value as Relationship })} className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3">
              {RELATIONSHIPS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}</select></label>
          <Input label="Phone" type="tel" inputMode="tel" value={f.phone ?? ''} maxLength={40} onChange={e => setForm({ ...f, phone: e.target.value })} />
          <Input label="Email" type="email" value={f.email ?? ''} maxLength={254} onChange={e => setForm({ ...f, email: e.target.value })} hint="A phone number or an email is needed." />
          <Textarea label="Notes (optional)" value={f.notes ?? ''} maxLength={500} onChange={e => setForm({ ...f, notes: e.target.value })} rows={2} />
          <Textarea label="Message I'd send" value={f.message_template} maxLength={1000} onChange={e => setForm({ ...f, message_template: e.target.value })} />
          {err && <Alert tone="danger">{err}</Alert>}
          <div className="flex gap-3"><Button onClick={save} disabled={add.isPending || upd.isPending}>{add.isPending || upd.isPending ? 'Saving…' : 'Save contact'}</Button><Button variant="secondary" onClick={() => { setForm(null); setErr(null) }}>Cancel</Button></div>
        </Card>
      )}

      {reach && <ReachOut c={reach} onClose={() => setReach(null)} />}
      {q.isLoading && <LoadingState />}
      {q.isError && <Alert tone="warn" title="We couldn't load your contacts">{friendlyError(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button></Alert>}
      {q.data?.length === 0 && !f && <EmptyState title="No one added yet" action={<Button onClick={openNew}>Add a contact</Button>}>Adding someone now means it's easier to reach out later.</EmptyState>}
      <ul className="space-y-3">
        {q.data?.map(c => (
          <li key={c.id}><Card className="!p-5 space-y-3">
            <div><p className="font-semibold">{c.name}</p><p className="text-sm text-muted">{RELATIONSHIPS.find(r => r.value === c.relationship)?.label}{c.phone ? ` · ${c.phone}` : ''}{c.email ? ` · ${c.email}` : ''}</p></div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setReach(c)}>Reach out</Button>
              <Button variant="secondary" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}>Edit</Button>
              <Button variant="ghost" onClick={() => setToDelete(c)} aria-label={`Remove ${c.name}`}>Remove</Button>
            </div></Card></li>
        ))}
      </ul>
      <p className="text-sm text-muted">Need help right now? <Link viewTransition className="underline text-ink" to="/get-help">Get help now</Link>.</p>
      <ConfirmDialog open={!!toDelete} title={`Remove ${toDelete?.name ?? ''}?`} confirmLabel="Remove" danger busy={del.isPending} onCancel={() => setToDelete(null)}
        onConfirm={async () => { try { await del.mutateAsync(toDelete!.id); if (reach?.id === toDelete!.id) setReach(null) } catch (e) { setErr(friendlyError(e)) } setToDelete(null) }}>
        <p>They will be removed from your contacts and your safe plan.</p>
      </ConfirmDialog>
    </div>
  )
}
