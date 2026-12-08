import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Badge, Button, ConfirmDialog, Input, LoadingState, Textarea } from '@/components/ui'
import { Trash2 } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { tableCfg, type Field } from '@/features/admin/config'
import { emptyForm, fromForm, toForm, workflowPatch, type Action, type Errors, type FormValues } from '@/features/admin/form'
import * as api from '@/services/admin'
import { statusLabel } from './AdminList'
import { LocationsEditor } from '@/features/directory/LocationsEditor'

const msg = (e: unknown) => ({
  duplicate: 'That web address is already used. Choose another.',
  constraint: 'The database refused this change. Check the fields, and remember that publishing needs a review.',
}[String((e as Error)?.message)] ?? 'We could not save. Please try again.')

export default function AdminEdit() {
  const { table, key: rawKey } = useParams(); const cfg = tableCfg(table)
  const key = rawKey ? decodeURIComponent(rawKey) : undefined
  const creating = !key
  const { user } = useAuth(); const uid = user?.id ?? ''
  const nav = useNavigate(); const qc = useQueryClient()
  const [v, setV] = useState<FormValues>(() => (cfg ? emptyForm(cfg) : {}))
  const [errors, setErrors] = useState<Errors>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<Action | null>(null)
  const [checked, setChecked] = useState(false)
  const [leaveTo, setLeaveTo] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const row = useQuery({ queryKey: ['admin', table, key], queryFn: () => api.getRow(cfg!, key!), enabled: !!cfg && !creating })
  useEffect(() => { if (cfg && row.data) setV(toForm(cfg, row.data)) }, [row.data, cfg])
  // Unsaved-change guard: compare the form with what was last loaded or saved.
  const saved = cfg ? JSON.stringify(creating ? emptyForm(cfg) : row.data ? toForm(cfg, row.data) : null) : ''
  const dirty = !!cfg && (creating || !!row.data) && JSON.stringify(v) !== saved
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h)
  }, [dirty])
  const del = useMutation({
    mutationFn: () => api.deleteRow(cfg!, key!),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admin', table] }); nav(`/admin/content/${cfg!.table}`, { replace: true }) },
    onError: () => { setDeleting(false); setFailure('We could not delete this item. It may be in use. Please try again.') },
  })

  const run = useMutation({
    mutationFn: async (action: Action) => {
      const { values, errors: errs } = fromForm(cfg!, v, { creating })
      if (Object.keys(errs).length) { setErrors(errs); throw new Error('invalid') }
      setErrors({})
      const patch = workflowPatch(cfg!, action, uid)
      if (!creating && cfg!.key === 'slug') delete values.slug
      if (creating) return { action, row: await api.createRow(cfg!, { ...values, ...patch }, uid) }
      return { action, row: await api.updateRow(cfg!, key!, { ...values, ...patch }, uid) }
    },
    onSuccess: ({ action, row: r }) => {
      void qc.invalidateQueries({ queryKey: ['admin', table] }); void qc.invalidateQueries({ queryKey: ['content'] }); void qc.invalidateQueries({ queryKey: ['dir'] }); void qc.invalidateQueries({ queryKey: ['emergency'] }); void qc.invalidateQueries({ queryKey: ['calm-content'] })
      setConfirm(null); setChecked(false); setFailure(null)
      setNotice({ save: 'Saved.', review: 'Sent for review.', publish: 'Published.', archive: 'Archived.', unpublish: 'Moved back to draft.' }[action])
      if (creating) nav(`/admin/content/${cfg!.table}/${encodeURIComponent(String(r[cfg!.key]))}`, { replace: true })
      else qc.setQueryData(['admin', table, key], r)
    },
    onError: e => { setConfirm(null); if ((e as Error).message !== 'invalid') { setFailure(msg(e)); setNotice(null) } else setFailure('Some fields need attention. They are marked below.') },
  })
  const act = (a: Action) => { setNotice(null); setFailure(null); run.mutate(a) }

  if (!cfg) return <Alert tone="warn" title="Unknown content type"><Link viewTransition className="underline" to="/admin">Back to Admin</Link></Alert>
  if (!creating && row.isLoading) return <LoadingState />
  if (!creating && row.isError) return <Alert tone="warn" title="We couldn't load this item"><button className="underline" onClick={() => row.refetch()}>Try again</button></Alert>
  if (!creating && !row.data) return <Alert tone="warn" title="Item not found"><Link viewTransition className="underline" to={`/admin/content/${cfg.table}`}>Back to the list</Link></Alert>

  const st = row.data ? statusLabel(row.data) : { text: 'New (not saved)', tone: 'neutral' as const }
  const isLive = row.data ? (cfg.lifecycle !== 'status' ? row.data.published === true : row.data.status === 'published') : false
  const set = (name: string, val: string | boolean) => setV(p => ({ ...p, [name]: val }))
  const busy = run.isPending
  const emergency = cfg.lifecycle !== 'status', isEmerg = cfg.lifecycle === 'emergency'
  // Only never-published drafts of ordinary content can be deleted. Published items are unpublished or archived instead, and site pages are kept.
  const canDelete = !creating && cfg.lifecycle === 'status' && cfg.table !== 'cms_pages' && row.data?.status === 'draft'

  const render = (f: Field) => {
    const err = errors[f.name], id = `f-${f.name}`
    if (f.type === 'textarea' || f.type === 'lines') return <Textarea key={f.name} id={id} label={f.label} value={String(v[f.name] ?? '')} rows={f.rows ?? 4} hint={f.hint} error={err} onChange={e => set(f.name, e.target.value)} />
    if (f.type === 'checkbox') return <label key={f.name} className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5" checked={!!v[f.name]} onChange={e => set(f.name, e.target.checked)} />{f.label}</label>
    if (f.type === 'select') return (
      <div key={f.name} className="space-y-1.5"><label htmlFor={id} className="block text-sm font-medium">{f.label}</label>
        <select id={id} value={String(v[f.name] ?? '')} onChange={e => set(f.name, e.target.value)} className="w-full min-h-[44px] rounded-xl bg-bg border border-line px-3">
          {!f.required && <option value="">(none)</option>}{f.options!.map(o => <option key={o}>{o}</option>)}</select>{err && <p className="text-sm text-danger">{err}</p>}</div>)
    if (f.type === 'pattern') return (
      <fieldset key={f.name} className="space-y-2"><legend className="text-sm font-medium">{f.label}</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{([['inhale', 'Breathe in'], ['hold_in', 'Hold after in'], ['exhale', 'Breathe out'], ['hold_out', 'Hold after out']] as const).map(([k, l]) =>
          <Input key={k} id={`p-${k}`} label={l} type="number" min={0} max={30} value={String(v[`pattern.${k}`] ?? '')} onChange={e => set(`pattern.${k}`, e.target.value)} />)}</div>
        {err && <p className="text-sm text-danger">{err}</p>}</fieldset>)
    return <Input key={f.name} id={id} label={f.label} type={f.type === 'number' ? 'number' : 'text'} value={String(v[f.name] ?? '')} hint={f.hint} error={err} maxLength={f.max}
      disabled={f.name === 'slug' && !creating && cfg.key === 'slug'} onChange={e => set(f.name, e.target.value)} />
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Link viewTransition to={`/admin/content/${cfg.table}`} onClick={e => { if (dirty) { e.preventDefault(); setLeaveTo(`/admin/content/${cfg.table}`) } }} className="underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1">←</span>{cfg.label}</Link>
      <header className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{creating ? `New ${cfg.singular}` : `Edit ${cfg.singular}`}</h1><Badge tone={st.tone} icon={st.tone === 'good' ? '✓' : undefined}>{st.text}</Badge>{dirty && <Badge tone="warn">Unsaved changes</Badge>}</header>
      {isEmerg && <Alert tone="warn" title="Emergency numbers are safety-critical">Only publish a number after you have checked it against the official source. Never guess or copy it from memory.</Alert>}
      {notice && <Alert tone="good">{notice}</Alert>}
      {failure && <Alert tone="danger">{failure}</Alert>}
      <form className="space-y-5" onSubmit={e => { e.preventDefault(); act('save') }} noValidate>
        {cfg.fields.map(render)}
        {/* Sticky so Save and Publish stay reachable while scrolling a long form. On phones it sits above the bottom navigation bar. */}
        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-glass px-4 py-3 md:bottom-0">
          <Button type="submit" variant="secondary" disabled={busy}>{emergency ? 'Save' : 'Save draft'}</Button>
          {!emergency && !isLive && <Button type="button" variant="secondary" disabled={busy} onClick={() => act('review')}>Send for review</Button>}
          {!isLive && <Button type="button" disabled={busy} onClick={() => { setChecked(false); setConfirm('publish') }}>{emergency ? 'Verify and publish' : 'Publish'}</Button>}
          {isLive && <Button type="button" variant="secondary" disabled={busy} onClick={() => act('unpublish')}>{emergency ? 'Unpublish' : 'Unpublish (back to draft)'}</Button>}
          {!emergency && !creating && row.data?.status !== 'archived' && <Button type="button" variant="ghost" disabled={busy} onClick={() => act('archive')}>Archive</Button>}
          {dirty && !creating && <Button type="button" variant="quiet" disabled={busy} onClick={() => { if (row.data) setV(toForm(cfg, row.data)); setErrors({}) }}>Discard changes</Button>}
          {canDelete && <Button type="button" variant="ghost" size="sm" className="ms-auto text-danger" iconLeft={<Trash2 aria-hidden size={16} />} disabled={busy} onClick={() => setDeleting(true)}>Delete draft</Button>}
        </div>
      </form>
      {cfg.table === 'organizations' && row.data && <LocationsEditor owner={{ organization_id: String(row.data.id) }} />}
      <ConfirmDialog open={leaveTo !== null} title="Leave without saving?" confirmLabel="Leave" danger onConfirm={() => { const to = leaveTo!; setLeaveTo(null); nav(to) }} onCancel={() => setLeaveTo(null)}>
        <p>You have changes that have not been saved. If you leave now they will be lost.</p>
      </ConfirmDialog>
      <ConfirmDialog open={deleting} title={`Delete this ${cfg.singular}?`} confirmLabel="Delete" danger busy={del.isPending} onConfirm={() => del.mutate()} onCancel={() => setDeleting(false)}>
        <p>This draft will be removed permanently. This cannot be undone.</p>
      </ConfirmDialog>
      <ConfirmDialog open={confirm === 'publish'} title={isEmerg ? 'Verify and publish this number?' : emergency ? `Verify and publish this ${cfg.singular}?` : `Publish this ${cfg.singular}?`} confirmLabel="Publish" busy={busy} confirmDisabled={!checked}
        onConfirm={() => act('publish')} onCancel={() => setConfirm(null)}>
        <p>{isEmerg ? 'People in distress will see this number straight away.' : 'Everyone will be able to read this straight away.'}</p>
        <label className="flex items-start gap-3 text-ink"><input type="checkbox" className="h-5 w-5 mt-0.5" checked={checked} onChange={e => setChecked(e.target.checked)} />
          <span>{isEmerg ? 'I checked this number against the official source today.' : emergency ? "I checked this organization's registration or credentials against an official source today." : 'A qualified person has reviewed this content, and I am recording that review today.'}</span></label>
      </ConfirmDialog>
    </div>
  )
}
