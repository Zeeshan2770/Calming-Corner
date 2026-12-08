import { ImageUpload } from '@/components/ImageUpload'
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert, Badge, Button, Card, ConfirmDialog, Input, LoadingState, Textarea } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useDirtyGuard } from '@/features/admin/useDirtyGuard'
import { LIMITS, auditPages, resolveMeta, validateOverride, type AuditPage, type SeoOverride } from '@/features/seo/core'
import { SearchPreview, SocialPreview } from '@/features/seo/Previews'
import { useSeoData } from '@/features/seo/audit'
import * as api from '@/services/seo'

const blank = (path: string): SeoOverride => ({ path, title: null, description: null, canonical_path: null, noindex: false, nofollow: false, og_title: null, og_description: null, og_image_url: null, structured_data_type: null, translations: {} })
const KIND = { static: 'Page', article: 'Article', policy: 'Policy', exercise: 'Calm tool', resource: 'Resource', faq: 'Question', topic: 'Topic', country: 'Help country' }
const n = (s: string) => s.trim() || null

export default function SeoPages() {
  const d = useSeoData(); const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState(''), [filter, setFilter] = useState<'all' | 'custom' | 'issues'>('all')
  const path = sp.get('path')
  const issues = useMemo(() => {
    const m = new Map<string, number>()
    if (d.pages) for (const f of auditPages(d.g, d.pages)) for (const p of f.paths ?? []) m.set(p, (m.get(p) ?? 0) + 1)
    return m
  }, [d.pages, d.g])
  if (d.loading) return <LoadingState />
  if (d.error || !d.pages) return <Alert tone="warn" title="We couldn't load pages">Check that migration 15 has been applied. <button className="underline" onClick={d.refetch}>Try again</button></Alert>
  const page = path ? d.pages.find(p => p.path === path) : undefined
  if (path && !page) return <Alert tone="warn" title="That page is not published or does not exist"><button className="underline" onClick={() => setSp({})}>Back to the list</button></Alert>
  if (page) return <Editor page={page} existing={d.overrides.data!.find(o => o.path === page.path) ?? null} g={d.g} onBack={() => setSp({})} />

  const needle = q.trim().toLowerCase()
  const rows = d.pages.filter(p => (!needle || `${p.label} ${p.path}`.toLowerCase().includes(needle)) && (filter === 'all' || (filter === 'custom' ? p.hasOverride : issues.has(p.path))))
  return (
    <div className="space-y-4">
      <p className="text-muted">Every published public page is listed. Articles, policies and tools already use their own title and summary; add custom metadata only where you want to change what search engines and social apps show.</p>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <Input label="Search pages" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Title or address" />
        <div className="space-y-1.5"><label htmlFor="sp-f" className="block text-sm font-medium">Show</label>
          <select id="sp-f" value={filter} onChange={e => setFilter(e.target.value as typeof filter)} className="min-h-[44px] w-full rounded-xl border border-line-strong bg-bg px-3"><option value="all">All pages</option><option value="custom">With custom metadata</option><option value="issues">With issues</option></select></div>
      </div>
      {rows.length === 0 && <p className="text-muted">No pages match.</p>}
      <ul className="space-y-3">{rows.map(p => (
        <li key={p.path}><Card className="flex flex-wrap items-center justify-between gap-3 !p-4">
          <div className="min-w-0"><Link viewTransition to={p.editPath} className="inline-flex min-h-[44px] items-center break-words font-semibold underline">{p.label}</Link>
            <p className="break-all text-sm text-muted">{p.path} · {KIND[p.kind]} · {p.meta.title.length} / {p.meta.description.length} characters</p></div>
          <div className="flex flex-wrap gap-2">{p.hasOverride && <Badge>Custom</Badge>}{!p.meta.indexable && <Badge tone="warn">noindex</Badge>}{issues.has(p.path) && <Badge tone="warn">{issues.get(p.path)} issue{issues.get(p.path)! > 1 ? 's' : ''}</Badge>}</div>
        </Card></li>
      ))}</ul>
    </div>
  )
}

function Editor({ page, existing, g, onBack }: { page: AuditPage; existing: SeoOverride | null; g: ReturnType<typeof useSeoData>['g']; onBack: () => void }) {
  const { user } = useAuth(); const qc = useQueryClient()
  const initial = useMemo(() => existing ?? blank(page.path), [existing, page.path])
  const [v, setV] = useState<SeoOverride>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({}), [notice, setNotice] = useState<string | null>(null), [failure, setFailure] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false), [leave, setLeave] = useState(false)
  useEffect(() => setV(initial), [initial])
  const dirty = JSON.stringify(v) !== JSON.stringify(initial)
  useDirtyGuard(dirty)
  const set = (p: Partial<SeoOverride>) => { setNotice(null); setV(x => ({ ...x, ...p })) }
  const setUr = (k: 'title' | 'description', val: string) => set({ translations: { ...v.translations, ur: { ...v.translations.ur, [k]: val || undefined } } })
  const clean = (o: SeoOverride): SeoOverride => ({ ...o, title: n(o.title ?? ''), description: n(o.description ?? ''), canonical_path: n(o.canonical_path ?? ''), og_title: n(o.og_title ?? ''), og_description: n(o.og_description ?? ''), og_image_url: n(o.og_image_url ?? ''),
    translations: o.translations.ur && (o.translations.ur.title || o.translations.ur.description) ? { ur: { ...(o.translations.ur.title ? { title: o.translations.ur.title.trim() } : {}), ...(o.translations.ur.description ? { description: o.translations.ur.description.trim() } : {}) } } : {} })
  const save = useMutation({
    mutationFn: async () => { const c = clean(v); const e = validateOverride(c); setErrors(e); if (Object.keys(e).length) throw new Error('invalid'); await api.saveOverride(c, user?.id ?? '') },
    onSuccess: () => { setFailure(null); setNotice('Saved.'); void qc.invalidateQueries({ queryKey: ['seo'] }) },
    onError: e => { setNotice(null); setFailure((e as Error).message === 'invalid' ? 'Some fields need attention. They are marked below.' : (e as Error).message === 'forbidden' ? 'Your account is not allowed to change SEO settings.' : 'We could not save. Please try again.') },
  })
  const remove = useMutation({ mutationFn: () => api.deleteOverride(page.path), onSuccess: () => { setRemoving(false); void qc.invalidateQueries({ queryKey: ['seo'] }); onBack() }, onError: () => { setRemoving(false); setFailure('We could not remove it. Please try again.') } })
  const live = resolveMeta(g, page.input, clean(v))
  const defaults = resolveMeta(g, page.input, null)
  const hint = (len: number, lo: number, hi: number) => `${len} characters. Aim for ${lo} to ${hi}.`
  const ur = v.translations.ur
  return (
    <form className="space-y-6" noValidate onSubmit={e => { e.preventDefault(); setNotice(null); save.mutate() }}>
      <button type="button" className="inline-flex min-h-[44px] items-center underline" onClick={() => (dirty ? setLeave(true) : onBack())}><span aria-hidden className="me-1 inline-block">←</span>All pages</button>
      <header className="space-y-1"><h2 className="text-xl font-semibold">{page.label}</h2><p className="break-all text-sm text-muted">{page.path} · {KIND[page.kind]}{dirty && <> · <span className="text-warn">Unsaved changes</span></>}</p></header>
      {notice && <Alert tone="good">{notice}</Alert>}{failure && <Alert tone="danger">{failure}</Alert>}
      <Alert tone="info" title="What the page uses without custom metadata">Title: “{defaults.title}”. Description: “{defaults.description}”. Leave a field empty to keep these.</Alert>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Search results</legend>
        <Input label="SEO title" value={v.title ?? ''} error={errors.title} maxLength={LIMITS.hardTitle} hint={hint((v.title ?? '').length, LIMITS.title.min, LIMITS.title.max)} onChange={e => set({ title: e.target.value })} />
        <Textarea label="Meta description" value={v.description ?? ''} error={errors.description} maxLength={LIMITS.hardDescription} rows={3} hint={hint((v.description ?? '').length, LIMITS.description.min, LIMITS.description.max)} onChange={e => set({ description: e.target.value })} />
        <Input label="Canonical path, optional" value={v.canonical_path ?? ''} error={errors.canonical_path} placeholder={page.path} hint="Only if this page is a copy of another one on this site, for example /learn/sleep. The page is then left out of the sitemap." onChange={e => set({ canonical_path: e.target.value.trim() })} />
        <label className="flex min-h-[44px] items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5" checked={v.noindex} onChange={e => set({ noindex: e.target.checked })} /><span><b>Hide from search results (noindex)</b><span className="block text-sm text-muted">Also removes the page from the sitemap.</span></span></label>
        <label className="flex min-h-[44px] items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5" checked={v.nofollow} onChange={e => set({ nofollow: e.target.checked })} /><span><b>Do not follow links on this page (nofollow)</b></span></label>
        {v.noindex && ['/', '/get-help'].includes(page.path) && <Alert tone="warn" title="This is an important page">Hiding the home page or Get help from search makes it harder for people in need to find support.</Alert>}
      </fieldset>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Social sharing</legend>
        <Input label="Sharing title, optional" value={v.og_title ?? ''} error={errors.og_title} onChange={e => set({ og_title: e.target.value })} />
        <Textarea label="Sharing description, optional" value={v.og_description ?? ''} error={errors.og_description} rows={2} onChange={e => set({ og_description: e.target.value })} />
        <ImageUpload label="sharing image (1200 × 630)" name={`share${v.path.replace(/\//g, '-') || '-home'}`} value={v.og_image_url ?? ''} onUploaded={u => set({ og_image_url: u })} />
        <Input label="Sharing image (https address), optional" value={v.og_image_url ?? ''} error={errors.og_image_url} inputMode="url" hint="Leave empty to use the site-wide image." onChange={e => set({ og_image_url: e.target.value.trim() })} />
      </fieldset>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Structured data</legend>
        <div className="space-y-1.5"><label htmlFor="sp-sd" className="block text-sm font-medium">Type</label>
          <select id="sp-sd" value={v.structured_data_type ?? ''} onChange={e => set({ structured_data_type: (e.target.value || null) as SeoOverride['structured_data_type'] })} className="min-h-[44px] w-full rounded-xl border border-line-strong bg-bg px-3">
            <option value="">Automatic</option><option value="WebPage">Web page</option><option value="CollectionPage">Collection page (a list)</option><option value="Article">Article</option></select>
          <p className="text-sm text-muted">Choose Article only for genuine articles. A breadcrumb trail is added automatically. Needs a canonical base URL in Global settings.</p></div>
      </fieldset>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Urdu version, optional</legend>
        <p className="text-sm text-muted">Used when the page is shown in Urdu. If empty, the English text above is used.</p>
        <Input label="Urdu title" dir="rtl" lang="ur" value={ur?.title ?? ''} onChange={e => setUr('title', e.target.value)} />
        <Textarea label="Urdu description" dir="rtl" lang="ur" rows={2} value={ur?.description ?? ''} onChange={e => setUr('description', e.target.value)} />
      </fieldset>

      <div className="grid gap-6 md:grid-cols-2"><SearchPreview meta={live} /><SocialPreview meta={live} /></div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-glass px-4 py-3 md:bottom-0">
        <Button type="submit" loading={save.isPending} disabled={!dirty}>Save metadata</Button>
        <Button type="button" variant="secondary" disabled={!dirty || save.isPending} onClick={() => { setV(initial); setErrors({}); setNotice(null) }}>Reset</Button>
        {existing && <Button type="button" variant="ghost" size="sm" className="ms-auto text-danger" onClick={() => setRemoving(true)}>Remove custom metadata</Button>}
      </div>
      <ConfirmDialog open={removing} danger title="Remove custom metadata?" confirmLabel="Remove" busy={remove.isPending} onConfirm={() => remove.mutate()} onCancel={() => setRemoving(false)}><p>The page goes back to using its own title and summary.</p></ConfirmDialog>
      <ConfirmDialog open={leave} danger title="Leave without saving?" confirmLabel="Leave" onConfirm={() => { setLeave(false); onBack() }} onCancel={() => setLeave(false)}><p>Your changes have not been saved.</p></ConfirmDialog>
    </form>
  )
}
