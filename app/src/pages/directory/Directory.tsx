import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Building2 } from 'lucide-react'
import { Alert, Badge, Card, Chip, EmptyState, LoadingState, Reveal } from '@/components/ui'
import { useLocs, useOrgs, usePros } from '@/features/directory/hooks'
import { costText, filterOrgs, filterPros, noFilters, placeText, verifiedText, type Filters } from '@/features/directory/filter'
import { AGE_GROUPS, label, ORG_KINDS, PRO_KINDS, type Loc } from '@/services/directory'
import { friendlyError } from '@/lib/errors'

export default function Directory() {
  const pros = usePros(), orgs = useOrgs(), locs = useLocs()
  const [sp, setSp] = useSearchParams()
  const f: Filters = { ...noFilters, q: sp.get('q') ?? '', kind: sp.get('kind') ?? '', language: sp.get('language') ?? '', age: sp.get('age') ?? '', city: sp.get('city') ?? '', country: sp.get('country') ?? '', mode: (sp.get('mode') ?? '') as Filters['mode'], referrals: sp.get('referrals') === '1' }
  const set = (k: string, v: string) => { const n = new URLSearchParams(window.location.search); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }) }
  const L = locs.data ?? []
  const languages = useMemo(() => [...new Set((pros.data ?? []).flatMap(p => p.languages))].sort(), [pros.data])
  const countries = useMemo(() => [...new Set(L.map(l => l.country_code))].sort(), [L])
  const list = filterPros(pros.data ?? [], L, f), orgList = filterOrgs(orgs.data ?? [], L, f)
  const orgName = (id: string | null) => orgs.data?.find(o => o.id === id)?.name
  const where = (l: Loc[]) => l.slice(0, 2).map(placeText).join(' / ')
  const sel = 'w-full min-h-[44px] rounded-xl bg-bg border border-line px-3'
  const any = Object.entries(f).some(([k, v]) => v && v !== noFilters[k as keyof Filters])
  const loading = pros.isLoading || orgs.isLoading
  return (
    <div className="space-y-6">
      <header className="space-y-2 max-w-3xl"><h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-tight">Find professional help</h1>
        <p className="text-muted">Psychologists, counsellors and services whose licence or registration Calming Corner has checked. Being listed is not an endorsement, and verification does not guarantee any outcome.</p></header>
      <Alert tone="warn" title="Not for emergencies">If you may be in danger, use <Link viewTransition className="underline" to="/get-help">Get help now</Link> or contact your local emergency services.</Alert>
      <form role="search" className="glass glass-light grid gap-3 rounded-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4" onSubmit={e => e.preventDefault()}>
        <div><label htmlFor="d-q" className="block text-sm font-medium mb-1">Search</label><input id="d-q" type="search" className={sel} value={f.q} onChange={e => set('q', e.target.value)} /></div>
        <div><label htmlFor="d-k" className="block text-sm font-medium mb-1">Type of professional</label><select id="d-k" className={sel} value={f.kind} onChange={e => set('kind', e.target.value)}><option value="">Any</option>{PRO_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><label htmlFor="d-l" className="block text-sm font-medium mb-1">Language</label><select id="d-l" className={sel} value={f.language} onChange={e => set('language', e.target.value)}><option value="">Any</option>{languages.map(l => <option key={l}>{l}</option>)}</select></div>
        <div><label htmlFor="d-a" className="block text-sm font-medium mb-1">Age group</label><select id="d-a" className={sel} value={f.age} onChange={e => set('age', e.target.value)}><option value="">Any</option>{AGE_GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><label htmlFor="d-c" className="block text-sm font-medium mb-1">Country</label><select id="d-c" className={sel} value={f.country} onChange={e => set('country', e.target.value)}><option value="">Any</option>{countries.map(c => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="d-city" className="block text-sm font-medium mb-1">City</label><input id="d-city" className={sel} value={f.city} onChange={e => set('city', e.target.value)} /></div>
        <div><label htmlFor="d-m" className="block text-sm font-medium mb-1">How</label><select id="d-m" className={sel} value={f.mode} onChange={e => set('mode', e.target.value)}><option value="">In person or online</option><option value="in_person">In person</option><option value="online">Online</option></select></div>
        <div className="flex items-end"><label className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5" checked={f.referrals} onChange={e => set('referrals', e.target.checked ? '1' : '')} />Accepts requests through Calming Corner</label></div>
      </form>
      {any && <Chip pressed={false} onClick={() => setSp({}, { replace: true })}>Clear filters</Chip>}
      {loading && <LoadingState />}
      {(pros.isError || orgs.isError) && <Alert tone="warn" title="We couldn't load the directory">{friendlyError(pros.error ?? orgs.error)}</Alert>}
      {!loading && pros.data && <p role="status" className="text-sm text-muted">{list.length} {list.length === 1 ? 'professional' : 'professionals'} and {orgList.length} {orgList.length === 1 ? 'organization' : 'organizations'} shown</p>}
      {pros.data?.length === 0 && orgs.data?.length === 0 && <EmptyState title="No verified listings yet">We only list people and services after checking their licence or registration. Check back soon, or try <Link viewTransition className="underline" to="/get-help">Get help now</Link> and <Link viewTransition className="underline" to="/resources">Resources</Link>.</EmptyState>}
      {list.length > 0 && <section aria-labelledby="pr-h" className="space-y-3"><h2 id="pr-h" className="text-xl font-semibold">Professionals</h2>
        <ul className="grid gap-4 md:grid-cols-2">{list.map((p, i) => {
          const mine = L.filter(l => l.professional_id === p.id || (p.organization_id && l.organization_id === p.organization_id)), c = costText(p)
          return <li key={p.id}><Reveal delay={Math.min(i, 6) * 50} className="h-full"><Card interactive className="group h-full space-y-2">
            <div className="flex items-center gap-3"><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-lg font-semibold text-white ring-1 ring-white/20" style={{ background: 'linear-gradient(135deg, rgb(var(--violet)), rgb(var(--indigo)))' }}>{p.display_name.trim().charAt(0).toUpperCase()}</span>
            <h3 className="font-display text-lg font-semibold"><Link viewTransition className="inline-flex min-h-[44px] items-center gap-1.5 after:absolute after:inset-0 after:content-['']" to={`/professional-help/p/${p.id}`}>{p.display_name}<ArrowUpRight aria-hidden size={16} className="text-muted transition duration-300 group-hover:text-accent" /></Link></h3></div>
            <p className="text-sm text-muted">{label(PRO_KINDS, p.kind)}{orgName(p.organization_id) ? ` · ${orgName(p.organization_id)}` : ''}</p>
            <p><Badge tone="good" icon="✓">Verified</Badge> <span className="text-sm text-muted">{verifiedText(p.verified_at)}</span></p>
            {p.specialties.length > 0 && <p className="text-sm">{p.specialties.join(', ')}</p>}
            {mine.length > 0 && <p className="text-sm text-muted">{where(mine)}</p>}
            <p className="text-sm text-muted">Cost: {c.text}</p>
            {p.accepts_referrals && <p className="text-sm">Accepts requests through Calming Corner</p>}
          </Card></Reveal></li>
        })}</ul></section>}
      {orgList.length > 0 && <section aria-labelledby="or-h" className="space-y-3"><h2 id="or-h" className="text-xl font-semibold">Organizations and services</h2>
        <ul className="grid gap-4 md:grid-cols-2">{orgList.map(o => (
          <li key={o.id}><Card interactive className="group h-full space-y-2">
            <div className="flex items-center gap-3"><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky/20 text-sky ring-1 ring-sky/30"><Building2 size={22} strokeWidth={1.75} /></span>
            <h3 className="font-display text-lg font-semibold"><Link viewTransition className="inline-flex min-h-[44px] items-center gap-1.5 after:absolute after:inset-0 after:content-['']" to={`/professional-help/o/${o.id}`}>{o.name}<ArrowUpRight aria-hidden size={16} className="text-muted transition duration-300 group-hover:text-accent" /></Link></h3></div>
            <p className="text-sm text-muted">{label(ORG_KINDS, o.kind)}</p><p><Badge tone="good" icon="✓">Verified</Badge></p>
            {o.description && <p className="text-sm line-clamp-3">{o.description}</p>}
            {L.some(l => l.organization_id === o.id) && <p className="text-sm text-muted">{where(L.filter(l => l.organization_id === o.id))}</p>}
          </Card></li>))}</ul></section>}
      <p className="text-sm text-muted">Are you a psychologist or counsellor? <Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/pro">Apply to be listed</Link>.</p>
      {!loading && (pros.data?.length || orgs.data?.length) && list.length === 0 && orgList.length === 0 && <EmptyState title="Nothing matches those filters">Try clearing a filter.</EmptyState>}
    </div>
  )
}
