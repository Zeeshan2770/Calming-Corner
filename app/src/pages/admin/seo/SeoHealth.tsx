import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { Alert, Badge, Button, Card, LoadingState } from '@/components/ui'
import { auditPages, validateJsonLd, type Finding } from '@/features/seo/core'
import { contentFindings, probeSiteFiles, useSeoData } from '@/features/seo/audit'
import { friendlyError } from '@/lib/errors'

const ICON = { error: <CircleAlert aria-hidden size={20} className="text-danger" />, warn: <TriangleAlert aria-hidden size={20} className="text-warn" />, info: <Info aria-hidden size={20} className="text-accent" /> }
const LABEL = { error: 'Needs fixing', warn: 'Should fix', info: 'Suggestion' }
const SRC = { automated: 'Automated check', manual: 'Set up by hand', unavailable: 'Not available' }

export default function SeoHealth() {
  const d = useSeoData()
  const files = useQuery({ queryKey: ['seo', 'site-files'], queryFn: probeSiteFiles, staleTime: 0 })
  if (d.loading) return <LoadingState />
  if (d.error || !d.pages || !d.content.data) return <Alert tone="warn" title="We couldn't load the SEO data">{friendlyError(d.settings.error ?? d.overrides.error ?? d.content.error)} Check that migration 15 has been applied. <Button size="sm" variant="secondary" onClick={d.refetch}>Try again</Button></Alert>
  const g = d.g, pages = d.pages
  const findings: Finding[] = [...auditPages(g, pages), ...contentFindings(pages, d.content.data)]
  const f = files.data
  // Site files, probed from the live origin.
  if (f) {
    if (f.sitemap.state !== 'ok') findings.push({ id: 'sitemap', severity: g.allowIndexing ? 'error' : 'info', title: f.sitemap.state === 'not-xml' ? 'The sitemap address returns a web page, not XML' : 'No sitemap is being served at /sitemap.xml', detail: f.build?.seo.sitemapSkippedReason ? `The last build skipped it: ${f.build.seo.sitemapSkippedReason}.` : 'It is created during the production build. Set the canonical base URL, then rebuild and redeploy.', fixLabel: 'Open global settings', fixTo: '/admin/seo/global', check: 'automated' })
    else if (!f.robots.hasSitemapLine && g.allowIndexing) findings.push({ id: 'robots-sitemap', severity: 'warn', title: 'robots.txt does not mention the sitemap', detail: 'Rebuild after setting the canonical base URL.', check: 'automated' })
    if (f.robots.state !== 'ok') findings.push({ id: 'robots', severity: 'warn', title: 'robots.txt is not being served', detail: 'Search engines will crawl with no guidance. Rebuild and redeploy.', check: 'automated' })
    if (f.robots.blocksAll && g.allowIndexing) findings.push({ id: 'robots-blocks', severity: 'error', title: 'robots.txt on the live site blocks everything', detail: 'The live file is older than your settings. Rebuild and redeploy.', check: 'automated' })
  }
  const sd = pages.filter(p => p.meta.jsonLd.length).flatMap(p => validateJsonLd(p.meta.jsonLd))
  const order = { error: 0, warn: 1, info: 2 }
  findings.sort((a, b) => order[a.severity] - order[b.severity])
  const errors = findings.filter(x => x.severity === 'error').length, warns = findings.filter(x => x.severity === 'warn').length
  const withOv = pages.filter(p => p.hasOverride).length, indexable = pages.filter(p => p.meta.indexable).length

  const status = (ok: boolean | null, good: string, bad: string) => ok === null ? <Badge>Checking…</Badge> : ok ? <Badge tone="good" icon="✓">{good}</Badge> : <Badge tone="warn">{bad}</Badge>
  return (
    <div className="space-y-6">
      <section aria-labelledby="sh-sum" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <h2 id="sh-sum" className="sr-only">Summary</h2>
        {[['Public pages', String(pages.length)], ['Indexable', String(indexable)], ['With custom metadata', String(withOv)], ['Open issues', `${errors} to fix · ${warns} to review`]].map(([k, v]) => (
          <Card key={k} className="!p-4"><p className="text-sm text-muted">{k}</p><p className="text-xl font-semibold">{v}</p></Card>
        ))}
      </section>

      <section aria-labelledby="sh-files" className="space-y-3">
        <h2 id="sh-files" className="text-lg font-semibold">Site files and structured data</h2>
        <Card className="!p-4"><ul className="divide-y divide-line">
          <li className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b>sitemap.xml</b> <span className="text-sm text-muted">{f?.sitemap.state === 'ok' ? `${f.sitemap.urls} addresses` : ''}</span></span>{status(f ? f.sitemap.state === 'ok' : null, 'Served', 'Not served')}</li>
          <li className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b>robots.txt</b></span>{status(f ? f.robots.state === 'ok' : null, 'Served', 'Not served')}</li>
          <li className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b>Last generated</b> <span className="text-sm text-muted">{f?.build ? `${new Date(f.build.builtAt).toLocaleString()} · ${f.build.seo.dataSource === 'database' ? 'from published content' : 'from the built-in page list only'}` : 'No build information found (run a production build)'}</span></span>{f?.build ? <Badge icon="✓">Build time</Badge> : <Badge>Unknown</Badge>}</li>
          <li className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b>Structured data</b> <span className="text-sm text-muted">basic checks on {pages.filter(p => p.meta.jsonLd.length).length} pages; not Google's Rich Results test</span></span>{status(sd.length === 0, 'No problems found', `${sd.length} problem${sd.length > 1 ? 's' : ''}`)}</li>
        </ul>
        <p className="pt-2 text-sm text-muted">These checks look at the files served from this address right now. On a local preview they may differ from the live site.</p></Card>
      </section>

      <section aria-labelledby="sh-find" className="space-y-3">
        <h2 id="sh-find" className="text-lg font-semibold">What to improve</h2>
        {findings.length === 0 && <Alert tone="good" title="No issues found">All automated checks passed. Search engines decide what appears in results, so this is not a ranking guarantee.</Alert>}
        <ul className="space-y-3">{findings.map(x => (
          <li key={x.id}><Card className="!p-4"><div className="flex gap-3">
            <span className="mt-0.5 shrink-0">{ICON[x.severity]}</span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold">{x.title}</p>
              {x.detail && <p className="break-words text-sm text-muted">{x.detail}</p>}
              <div className="flex flex-wrap items-center gap-2 pt-1"><Badge tone={x.severity === 'info' ? 'neutral' : 'warn'}>{LABEL[x.severity]}</Badge><Badge>{SRC[x.check]}</Badge>
                {x.fixTo && <Link viewTransition to={x.fixTo} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-sm font-medium underline">{x.fixLabel ?? 'Open'}</Link>}</div>
            </div></div></Card></li>
        ))}</ul>
      </section>

      <section aria-labelledby="sh-un" className="space-y-3">
        <h2 id="sh-un" className="text-lg font-semibold">Not connected</h2>
        <Card className="!p-4 space-y-2"><div className="flex items-start gap-3"><CircleCheck aria-hidden size={20} className="mt-0.5 shrink-0 text-muted" /><p className="text-sm text-muted">Search rankings, impressions, clicks and traffic are not shown, because no search or analytics service is connected and none is added by default. Connect Google Search Console and Bing Webmaster Tools under <Link viewTransition className="underline" to="/admin/seo/search-engines">Search engines</Link> to see those in their own dashboards.</p></div></Card>
      </section>
    </div>
  )
}
