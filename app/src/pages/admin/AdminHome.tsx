import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { TABLES } from '@/features/admin/config'
import { ADMIN_GROUPS } from '@/features/admin/nav'
import * as api from '@/services/admin'

const STATUS_TABLES = TABLES.filter(t => t.lifecycle === 'status').map(t => t.table)

export default function AdminHome() {
  const counts = useQuery({ queryKey: ['admin', 'review-counts'], queryFn: () => api.reviewCounts(STATUS_TABLES), staleTime: 30_000, retry: 0 })
  const waiting = TABLES.filter(t => (counts.data?.[t.table] ?? 0) > 0)
  return (
    <div className="max-w-4xl space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Manage Calming Corner</h1>
        <p className="text-muted">Choose what to manage. New items start as drafts, and only appear to the public once someone has reviewed and published them.</p>
      </header>

      <section aria-labelledby="ah-wait" className="space-y-3">
        <h2 id="ah-wait" className="text-lg font-semibold">Waiting for review</h2>
        {counts.isLoading && <p className="text-muted">Checking…</p>}
        {counts.isError && <p className="text-muted">We couldn't check this just now.</p>}
        {counts.data && waiting.length === 0 && <p className="text-muted">Nothing is waiting for review.</p>}
        {waiting.length > 0 && <ul className="flex flex-wrap gap-2">{waiting.map(t => (
          <li key={t.table}><Link viewTransition to={`/admin/content/${t.table}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-warn px-4 text-sm font-medium hover:bg-surface-2">{t.label}<Badge tone="warn">{counts.data![t.table]}</Badge></Link></li>
        ))}</ul>}
      </section>

      {ADMIN_GROUPS.map(g => (
        <section key={g.id} aria-labelledby={`ah-${g.id}`} className="space-y-3">
          <div><h2 id={`ah-${g.id}`} className="text-lg font-semibold">{g.title}</h2><p className="text-sm text-muted">{g.blurb}</p></div>
          <ul className="grid gap-3 sm:grid-cols-2">{g.links.map(l => (
            <li key={l.to}><Card interactive className="!p-0"><Link viewTransition to={l.to} className="flex min-h-[56px] items-center justify-between gap-3 rounded-card px-4 py-3 font-semibold">{l.label}<ArrowRight aria-hidden size={18} className="shrink-0 text-muted" /></Link></Card></li>
          ))}</ul>
        </section>
      ))}
    </div>
  )
}
