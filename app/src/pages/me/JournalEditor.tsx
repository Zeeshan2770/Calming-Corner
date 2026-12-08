import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, ConfirmDialog, Input, LoadingState, Textarea } from '@/components/ui'
import { useOnline } from '@/features/pwa/register'
import { useJournalEntry, useWrite } from '@/features/wellbeing/hooks'
import { friendlyError } from '@/lib/errors'
import * as api from '@/services/wellbeing'
import { todayLocal } from '@/utils/date'
import type { JournalInput } from '@/types'

const MAX = 10000
const empty = { what_happened: '', what_helped: '', what_made_harder: '', notes: '' }

export default function JournalEditor() {
  const { id } = useParams(); const nav = useNavigate(); const editing = !!id
  const q = useJournalEntry(id)
  const create = useWrite((uid, a: { date: string; j: JournalInput }) => api.createJournal(uid, a.date, a.j))
  const update = useWrite((_u, a: { id: string; j: JournalInput }) => api.updateJournal(a.id, a.j))
  const del = useWrite((_u, jid: string) => api.deleteJournal(jid))
  const [f, setF] = useState(empty), [date, setDate] = useState(todayLocal()), [err, setErr] = useState<string | null>(null), [confirm, setConfirm] = useState(false), [loaded, setLoaded] = useState(!editing)
  const [base, setBase] = useState(empty), [pending, setPending] = useState<string | null>(null), [focus, setFocus] = useState(false)
  const online = useOnline()
  // Unsaved text is only ever held in this form (never stored), so the only protection against losing it is to ask before leaving it behind.
  // There is deliberately no "leave site?" prompt on closing the tab: it would also block the Leave quickly button.
  const dirty = JSON.stringify(f) !== JSON.stringify(base)
  const goBack = () => (dirty ? setPending('/journal') : nav('/journal'))
  // While there is unsaved text, any link that would leave this page asks first (menus, tabs, footer, the back link).
  // "Get help now" is never held up, and Leave quickly is a button, so neither is affected.
  useEffect(() => {
    if (!dirty) return
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || a.origin !== location.origin || a.pathname === '/get-help' || a.pathname === location.pathname) return
      e.preventDefault(); e.stopPropagation(); setPending(a.pathname + a.search)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [dirty])
  // Focus mode hides the page furniture (menus, footer) while writing. Get help and Leave quickly always stay.
  useEffect(() => { document.documentElement.dataset.focus = focus ? 'on' : ''; return () => { delete document.documentElement.dataset.focus } }, [focus])

  useEffect(() => {
    if (q.data && !loaded) { const loadedForm = { what_happened: q.data.what_happened ?? '', what_helped: q.data.what_helped ?? '', what_made_harder: q.data.what_made_harder ?? '', notes: q.data.notes ?? '' }; setF(loadedForm); setBase(loadedForm); setDate(q.data.entry_date.slice(0, 10)); setLoaded(true) }
  }, [q.data, loaded])

  // Privacy: text lives only in this form's memory until you press Save. No local drafts are stored.
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    setErr(null)
    if (!Object.values(f).some(v => v.trim())) return setErr('Write something in at least one box first.')
    if (date > todayLocal()) return setErr('The date can not be in the future.')
    try { editing ? await update.mutateAsync({ id: id!, j: f }) : await create.mutateAsync({ date, j: f }); nav('/journal') } catch (e) { setErr(friendlyError(e)) }
  }
  if (editing && q.isLoading) return <LoadingState />
  if (editing && (q.isError || (q.isSuccess && !q.data))) return <Alert tone="warn" title="We couldn't find that entry">It may have been deleted. <Link viewTransition className="underline" to="/journal">Back to your journal</Link></Alert>

  return (
    <div className="space-y-6 max-w-2xl">
      <Link viewTransition to="/journal" className="text-sm text-muted underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>Journal</Link>
      <h1 className="text-3xl font-semibold">{editing ? 'Edit entry' : 'New entry'}</h1>
      <Alert tone="info" title="Private">Only you can read this. It is saved to your account when you press Save, and not before.</Alert>
      {!online && <Alert tone="warn" title="You're offline">Your writing is still here, but it can't be saved until you're back online. Please keep this page open.</Alert>}
      <div><Button variant="quiet" aria-pressed={focus} onClick={() => setFocus(v => !v)}>{focus ? 'Leave focus mode' : 'Focus mode'}</Button></div>
      <Card className="space-y-5">
        <Input label="Date" type="date" max={todayLocal()} value={date} onChange={e => setDate(e.target.value)} disabled={editing} />
        <Textarea label="What happened?" value={f.what_happened} onChange={set('what_happened')} maxLength={MAX} className="min-h-[9rem] md:min-h-[11rem]" />
        <Textarea label="What helped?" value={f.what_helped} onChange={set('what_helped')} maxLength={MAX} className="min-h-[9rem] md:min-h-[11rem]" />
        <Textarea label="What made things harder?" value={f.what_made_harder} onChange={set('what_made_harder')} maxLength={MAX} className="min-h-[9rem] md:min-h-[11rem]" />
        <Textarea label="Anything else" value={f.notes} onChange={set('notes')} maxLength={MAX} className="min-h-[9rem] md:min-h-[11rem]" />
        {err && <Alert tone="danger">{err}</Alert>}
        <div className="flex flex-wrap gap-3">
          <Button onClick={save} disabled={create.isPending || update.isPending || !online}>{create.isPending || update.isPending ? 'Saving…' : 'Save'}</Button>
          <Button variant="secondary" onClick={goBack}>Cancel</Button>
          {editing && <Button variant="ghost" onClick={() => setConfirm(true)}>Delete entry</Button>}
        </div>
      </Card>
      <ConfirmDialog open={pending !== null} title="Leave without saving?" confirmLabel="Leave" danger onCancel={() => setPending(null)} onConfirm={() => nav(pending ?? '/journal')}>
        <p>What you've written on this page hasn't been saved, and it can't be recovered if you leave.</p>
      </ConfirmDialog>
      <ConfirmDialog open={confirm} title="Delete this entry?" confirmLabel="Delete" danger busy={del.isPending} onCancel={() => setConfirm(false)}
        onConfirm={async () => { try { await del.mutateAsync(id!); nav('/journal') } catch (e) { setErr(friendlyError(e)); setConfirm(false) } }}>
        <p>This removes it permanently. It can't be undone.</p>
      </ConfirmDialog>
    </div>
  )
}
