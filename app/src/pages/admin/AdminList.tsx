import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Alert, Badge, ButtonLink, Card, EmptyState, Input, LoadingState } from '@/components/ui'
import { tableCfg } from '@/features/admin/config'
import * as api from '@/services/admin'
import { friendlyError } from '@/lib/errors'

export function statusLabel(r: api.Row): { text: string; tone: 'neutral' | 'good' | 'warn' } {
  if (typeof r.published === 'boolean') return r.published ? { text: 'Published', tone: 'good' } : { text: 'Not published', tone: 'neutral' }
  const s = String(r.status)
  return { text: ({ draft: 'Draft', review: 'In review', published: 'Published', archived: 'Archived' } as Record<string, string>)[s] ?? s, tone: s === 'published' ? 'good' : s === 'review' ? 'warn' : 'neutral' }
}

const PAGE = 15
type Sort = 'updated' | 'title'
const when = (s: unknown) => { const d = new Date(String(s)); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { dateStyle: 'medium' }) }

export default function AdminList() {
  const { table } = useParams(); const cfg = tableCfg(table)
  const q = useQuery({ queryKey: ['admin', table], queryFn: () => api.listRows(cfg!), enabled: !!cfg })
  const [search, setSearch] = useState(''), [status, setStatus] = useState('all'), [sort, setSort] = useState<Sort>('updated'), [page, setPage] = useState(0)
  useEffect(() => { setSearch(''); setStatus('all'); setPage(0) }, [table])
  const rows = useMemo(() => {
    if (!cfg || !q.data) return []
    const needle = search.trim().toLowerCase()
    const out = q.data.filter(r => {
      if (status !== 'all' && statusLabel(r).text !== status) return false
      return !needle || [r[cfg.titleField], cfg.listMeta ? r[cfg.listMeta] : ''].some(v => String(v ?? '').toLowerCase().includes(needle))
    })
    return sort === 'title' ? [...out].sort((a, b) => String(a[cfg.titleField]).localeCompare(String(b[cfg.titleField]))) : out   // server order is newest first
  }, [q.data, cfg, search, status, sort])
  useEffect(() => setPage(0), [search, status, sort])
  if (!cfg) return <Alert tone="warn" title="Unknown content type"><Link viewTransition className="underline" to="/admin">Back to Admin</Link></Alert>
  const statuses = ['all', ...new Set((q.data ?? []).map(r => statusLabel(r).text))]
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)), cur = Math.min(page, pages - 1), shown = rows.slice(cur * PAGE, cur * PAGE + PAGE)
  return (
    <section className="space-y-4" aria-labelledby="al-h">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 id="al-h" className="text-2xl font-semibold">{cfg.label}</h1><ButtonLink to={`/admin/content/${cfg.table}/new`}>New {cfg.singular}</ButtonLink></div>
      {q.isLoading && <LoadingState />}
      {q.isError && <Alert tone="warn" title="We couldn't load this list">{friendlyError(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button></Alert>}
      {q.data?.length === 0 && <EmptyState title={`No ${cfg.label.toLowerCase()} yet`}>Create the first one. It will stay a draft until it is reviewed and published.</EmptyState>}
      {(q.data?.length ?? 0) > 0 && (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
          <Input label="Search this list" type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Title or address" />
          <div className="space-y-1.5"><label htmlFor="al-status" className="block text-sm font-medium">Status</label>
            <select id="al-status" value={status} onChange={e => setStatus(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-line-strong bg-bg px-3">{statuses.map(s => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s}</option>)}</select></div>
          <div className="space-y-1.5"><label htmlFor="al-sort" className="block text-sm font-medium">Sort by</label>
            <select id="al-sort" value={sort} onChange={e => setSort(e.target.value as Sort)} className="min-h-[44px] w-full rounded-xl border border-line-strong bg-bg px-3"><option value="updated">Recently changed</option><option value="title">Title (A to Z)</option></select></div>
        </div>
      )}
      {(q.data?.length ?? 0) > 0 && rows.length === 0 && <EmptyState title="Nothing matches">Try a different search or status.</EmptyState>}
      <ul className="space-y-3">{shown.map(r => {
        const st = statusLabel(r), key = String(r[cfg.key])
        return <li key={key}><Card className="!p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0"><Link viewTransition className="font-semibold underline inline-flex items-center min-h-[44px] break-words" to={`/admin/content/${cfg.table}/${encodeURIComponent(key)}`}>{String(r[cfg.titleField])}</Link>
            <p className="text-sm text-muted">{[cfg.listMeta && r[cfg.listMeta] != null ? String(r[cfg.listMeta]) : '', r.updated_at ? `Changed ${when(r.updated_at)}` : ''].filter(Boolean).join(' · ')}</p></div>
          <Badge tone={st.tone} icon={st.tone === 'good' ? '✓' : undefined}>{st.text}</Badge>
        </Card></li>
      })}</ul>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3">
          <button className="min-h-[44px] rounded-full border border-line-strong px-4 disabled:opacity-40" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</button>
          <span className="text-sm text-muted" aria-live="polite">Page {cur + 1} of {pages} · {rows.length} items</span>
          <button className="min-h-[44px] rounded-full border border-line-strong px-4 disabled:opacity-40" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</button>
        </nav>
      )}
    </section>
  )
}
