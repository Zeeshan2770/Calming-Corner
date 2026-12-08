import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Alert, Card, Chips, LoadingState } from '@/components/ui'
import { COUNTRIES } from '@/config/site'
import { useI18n } from '@/i18n'
import type { Key } from '@/i18n/en'
import { fetchEmergencyResources } from '@/services/emergencyResources'
import { isSupabaseConfigured } from '@/lib/supabase'
import { availableFilters, FILTERS, groupResources, guessCountry, loadList, saveList } from '@/features/help/logic'
import { HelpCard } from '@/features/help/HelpCard'
import { COUNTRY_SLUGS, PATHS } from '@/features/seo/pages'

/** Country name in the chosen language. The browser knows these, so no hand-written list is needed. Falls back to the configured English name. */
function countryName(code: string, lang: string, fallback: string) {
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? fallback } catch { return fallback }
}

const DEFAULT_COUNTRY = 'PK'
const CODES = COUNTRIES.map(c => c.code)

/** The saved country wins. Otherwise a suggestion from the device language or time zone (no location lookup). */
function initialCountry(): { code: string; chosen: boolean; guessed: boolean } {
  try { const s = localStorage.getItem('sh-country'); if (s && CODES.includes(s)) return { code: s, chosen: true, guessed: false } } catch { /* ignore */ }
  let tz: string | undefined
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone } catch { /* ignore */ }
  const g = guessCountry(CODES, typeof navigator !== 'undefined' ? navigator.languages : undefined, tz)
  return g ? { code: g, chosen: false, guessed: true } : { code: DEFAULT_COUNTRY, chosen: false, guessed: false }
}

export default function GetHelp() {
  const { t, lang } = useI18n()
  const [init] = useState(initialCountry)
  const [country, setCountryState] = useState(init.code)
  const [chosen, setChosen] = useState(init.chosen)
  const [filter, setFilter] = useState<string[]>([])
  const setCountry = (c: string) => {
    setCountryState(c); setChosen(true); setFilter([])
    try { localStorage.setItem('sh-country', c) } catch { /* ignore */ }   // remembered only once the person picks it
  }

  const q = useQuery({
    queryKey: ['emergency', country],
    queryFn: async () => { const rows = await fetchEmergencyResources(country); saveList(country, rows); return rows },
    enabled: isSupabaseConfigured,
    retry: 1,
    retryDelay: 800,
  })
  const failed = q.isError || !isSupabaseConfigured
  // Show the copy saved on this device straight away. Waiting for a slow or failed request to give up could take many seconds.
  const saved = useMemo(() => loadList(country), [country])
  const [slow, setSlow] = useState(false)
  useEffect(() => { setSlow(false); const t = setTimeout(() => setSlow(true), 1200); return () => clearTimeout(t) }, [country])
  const all = q.data ?? saved?.rows
  const showingSaved = !q.data && !!saved
  const savedNotice = showingSaved && (failed || slow || (typeof navigator !== 'undefined' && navigator.onLine === false))
  const filters = useMemo(() => availableFilters(all ?? []), [all])
  const active = FILTERS.find(f => f.id === filter[0])
  const rows = useMemo(() => (all && active ? all.filter(active.test) : all), [all, active])
  const groups = useMemo(() => groupResources(rows ?? []), [rows])
  const shownCountry = countryName(country, lang, COUNTRIES.find(c => c.code === country)?.name ?? country)

  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold md:text-4xl">{t('help.h1')}</h1>
        <p className="measure text-muted">{t('help.sub')}</p>
      </header>

      <Alert tone="danger" title={t('help.danger.title')}>
        {t('help.danger.body')}
      </Alert>

      <Card className="space-y-5">
        <h2 className="text-xl font-semibold">{t('help.services')}</h2>
        <div className="space-y-2">
          <label htmlFor="country" className="block text-sm font-medium">{t('help.country')}</label>
          <select id="country" value={country} onChange={e => setCountry(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-line-strong bg-bg px-3">
            {COUNTRIES.map(c => <option key={c.code} value={c.code}>{countryName(c.code, lang, c.name)}</option>)}
          </select>
          {!chosen && <p className="text-sm text-muted">{t('help.countryNote.a', { name: shownCountry })}{init.guessed ? t('help.countryNote.b') : ''}{t('help.countryNote.c')}</p>}
        </div>

        {q.isLoading && !saved && <LoadingState />}
        {failed && !saved && (
          <Alert tone="warn" title={t('help.fail.title')}>
            {t('help.fail.body')}
          </Alert>
        )}
        {savedNotice && (
          <Alert tone="warn" title={t('help.saved.title')}>
            {t(failed ? 'help.saved.failed' : 'help.saved.slow', { date: new Date(saved!.savedAt).toLocaleDateString() })}
          </Alert>
        )}
        {all && all.length === 0 && (
          <Alert tone="warn" title={t('help.empty.title')}>
            {t('help.empty.body')}
          </Alert>
        )}

        {filters.length > 1 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">{t('help.show')}</p>
            <Chips label={t('help.show')} single value={filter} onChange={setFilter} options={filters.map(f => ({ value: f.id, label: t(`help.f.${f.id}` as Key) }))} />
            <p className="text-sm text-muted" aria-live="polite">{active ? t('help.showing', { n: rows?.length ?? 0, m: all?.length ?? 0 }) : ''}</p>
          </div>
        )}

        {groups.map(g => (
          <section key={g.kind} aria-labelledby={`g-${g.kind}`} className="space-y-3">
            <h3 id={`g-${g.kind}`} className="text-lg font-semibold">{t(`help.group.${g.kind}` as Key)}</h3>
            <ul className="space-y-3">{g.rows.map(r => <HelpCard key={r.id} r={r} big={g.kind === 'emergency_services'} />)}</ul>
          </section>
        ))}
      </Card>

      <nav aria-label="Help numbers by country" className="space-y-1">
        <h2 className="text-xl font-semibold">Help numbers by country</h2>
        <ul className="flex flex-wrap gap-x-5">{COUNTRY_SLUGS.map(c => <li key={c.code}><Link viewTransition className="inline-flex items-center min-h-[44px] underline" to={PATHS.country(c.slug)}>{countryName(c.code, lang, c.name)}</Link></li>)}</ul>
      </nav>

      <Card className="space-y-3">
        <h2 className="text-xl font-semibold">{t('help.other.h')}</h2>
        <ul className="space-y-2 text-muted">
          <li><strong className="text-ink">{t('help.other.trust')}</strong> {t('help.other.trustText')}</li>
          <li><strong className="text-ink">{t('help.other.pro')}</strong> {t('help.other.proPre')}<Link viewTransition className="inline-block py-2.5 text-ink underline" to="/professional-help">{t('help.other.proLink')}</Link>.</li>
          <li><strong className="text-ink">{t('help.other.calm')}</strong> <Link viewTransition className="inline-block py-2.5 text-ink underline" to="/calm">{t('help.other.calmLink')}</Link>.</li>
        </ul>
      </Card>
    </div>
  )
}
