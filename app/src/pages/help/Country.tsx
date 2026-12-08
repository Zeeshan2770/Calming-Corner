import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Alert, Card, EmptyState, LoadingState } from '@/components/ui'
import { HelpCard } from '@/features/help/HelpCard'
import { groupResources, loadList, saveList } from '@/features/help/logic'
import { COUNTRY_SLUGS, PATHS, countryFromSlug } from '@/features/seo/pages'
import { usePageSeo } from '@/features/seo/SeoManager'
import { fetchEmergencyResources } from '@/services/emergencyResources'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useI18n } from '@/i18n'
import type { Key } from '@/i18n/en'

const link = 'underline inline-flex items-center min-h-[44px]'

/**
 * One page per country, at its own address (for example /get-help/pakistan). It shows exactly what /get-help shows for that country:
 * only published numbers, the date each was last checked, and the copy saved on this device when the connection is poor.
 */
export default function HelpCountry() {
  const { t } = useI18n()
  const { country = '' } = useParams()
  const c = countryFromSlug(country)
  const q = useQuery({
    queryKey: ['emergency', c?.code], enabled: isSupabaseConfigured && !!c, retry: 1, retryDelay: 800,
    queryFn: async () => { const rows = await fetchEmergencyResources(c!.code); saveList(c!.code, rows); return rows },
  })
  const saved = useMemo(() => (c ? loadList(c.code) : null), [c])
  const all = q.data ?? saved?.rows
  const groups = useMemo(() => groupResources(all ?? []), [all])
  const hasNumbers = !!all && all.length > 0
  usePageSeo(c ? (q.isLoading && !saved ? null : {
    title: `Helplines and emergency numbers in ${c.name}`, type: 'CollectionPage', forceNoindex: !(q.data && q.data.length > 0),
    description: `Emergency and crisis support numbers for ${c.name}, with call, text and website options. Calming Corner is not an emergency service.`,
    trail: [{ name: 'Get help now', path: '/get-help' }] }) : { forceNoindex: true, title: 'Country not found' })
  if (!c) return <EmptyState title="We don't have a page for that country" action={<Link viewTransition className={link} to="/get-help">Choose a country</Link>}>You can pick your country on the Get help now page.</EmptyState>
  return (
    <div className="max-w-3xl space-y-8">
      <Link viewTransition to="/get-help" className={link}><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>Get help now</Link>
      <header className="space-y-3"><h1 className="text-3xl font-semibold md:text-4xl">Helplines and emergency numbers in {c.name}</h1><p className="measure text-muted">{t('help.sub')}</p></header>
      <Alert tone="danger" title={t('help.danger.title')}>{t('help.danger.body')}</Alert>
      <Card className="space-y-5">
        {q.isLoading && !saved && <LoadingState />}
        {(q.isError || !isSupabaseConfigured) && !saved && <Alert tone="warn" title={t('help.fail.title')}>{t('help.fail.body')}</Alert>}
        {!q.data && saved && (q.isError || q.isLoading) && <Alert tone="warn" title={t('help.saved.title')}>{t(q.isError ? 'help.saved.failed' : 'help.saved.slow', { date: new Date(saved.savedAt).toLocaleDateString() })}</Alert>}
        {all && all.length === 0 && <Alert tone="warn" title={t('help.empty.title')}>{t('help.empty.body')}</Alert>}
        {groups.map(g => (
          <section key={g.kind} aria-labelledby={`g-${g.kind}`} className="space-y-3">
            <h2 id={`g-${g.kind}`} className="text-lg font-semibold">{t(`help.group.${g.kind}` as Key)}</h2>
            <ul className="space-y-3">{g.rows.map(r => <HelpCard key={r.id} r={r} big={g.kind === 'emergency_services'} />)}</ul>
          </section>
        ))}
      </Card>
      {hasNumbers && <nav aria-label="Other countries" className="space-y-1"><h2 className="text-lg font-semibold">Other countries</h2><ul className="flex flex-wrap gap-x-5">{COUNTRY_SLUGS.filter(o => o.code !== c.code).map(o => <li key={o.code}><Link viewTransition className={link} to={PATHS.country(o.slug)}>{o.name}</Link></li>)}</ul></nav>}
    </div>
  )
}
