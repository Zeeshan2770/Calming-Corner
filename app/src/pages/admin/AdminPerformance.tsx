import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, LoadingState } from '@/components/ui'
import { THRESHOLDS, rate, readVitals, summarizeResources, type Rating, type ResourceSummary, type VitalsSnapshot } from '@/features/perf/vitals'

interface BuildInfo {
  version: string; builtAt: string; commit: string | null; chunkCount: number
  chunks: { file: string; bytes: number; gzip: number; entry: boolean }[]
  assets: { file: string; bytes: number }[]
  totals: { jsBytes: number; jsGzip: number }
}
const kb = (b: number) => `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB`
const JS_WARN = 500 * 1024, IMG_WARN = 100 * 1024

async function loadBuild(): Promise<BuildInfo | null> {
  try { const r = await fetch('/build-info.json', { cache: 'no-store' }); const t = r.ok ? await r.text() : ''; return t.trimStart().startsWith('{') ? JSON.parse(t) : null } catch { return null }
}
const TONE: Record<Rating, 'good' | 'warn' | 'neutral'> = { good: 'good', 'needs-improvement': 'warn', poor: 'warn' }
const WORD: Record<Rating, string> = { good: 'Good', 'needs-improvement': 'Needs improvement', poor: 'Poor' }

function Vital({ name, unit, value, k, note }: { name: string; unit: 'ms' | ''; value: number | null; k: keyof typeof THRESHOLDS; note?: string }) {
  const r = rate(k, value), [good, poor] = THRESHOLDS[k]
  const fmt = (x: number) => (unit === 'ms' ? `${Math.round(x)} ms` : x.toFixed(3))
  return (
    <Card className="space-y-1 !p-4">
      <p className="text-sm text-muted">{name}</p>
      <p className="text-2xl font-semibold tabular-nums">{value == null ? 'No data yet' : fmt(value)}</p>
      <div className="min-h-[1.75rem]">{r && <Badge tone={TONE[r]} icon={r === 'good' ? '✓' : undefined}>{WORD[r]}</Badge>}</div>
      <p className="text-xs text-muted">Good up to {unit === 'ms' ? `${good} ms` : good}, poor over {unit === 'ms' ? `${poor} ms` : poor}.{note ? ` ${note}` : ''}</p>
    </Card>
  )
}

export default function AdminPerformance() {
  const build = useQuery({ queryKey: ['perf', 'build'], queryFn: loadBuild, staleTime: 0 })
  const [v, setV] = useState<VitalsSnapshot>(readVitals), [net, setNet] = useState<ResourceSummary>(summarizeResources)
  const [sw, setSw] = useState<string>('Checking…')
  const refresh = () => { setV(readVitals()); setNet(summarizeResources()) }
  useEffect(() => { const t = setInterval(refresh, 4000); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return setSw('Not supported in this browser')
    void navigator.serviceWorker.getRegistration().then(r => setSw(r ? (r.waiting ? 'Active, update waiting' : 'Active') : 'Not registered (normal in development)')).catch(() => setSw('Could not check'))
  }, [])
  const b = build.data
  const bigJs = b?.chunks.filter(c => c.bytes > JS_WARN) ?? [], bigAssets = b?.assets.filter(a => /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(a.file) && a.bytes > IMG_WARN) ?? [], big = b?.assets.filter(a => /\.(woff2?|ttf|otf)$/i.test(a.file) && a.bytes > 150 * 1024) ?? []
  return (
    <div className="max-w-4xl space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Performance</h1>
        <p className="text-muted">Real measurements from this browser, and facts from the last build. Nothing here is estimated or invented, and every number says where it comes from.</p>
      </header>

      <section aria-labelledby="pf-build" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2"><h2 id="pf-build" className="text-lg font-semibold">Build report</h2><Badge>From the build</Badge></div>
        {build.isLoading && <LoadingState />}
        {!build.isLoading && !b && <Alert tone="info" title="No build report found">It is created by <code>npm run build</code> and is not available in the development server. Open the production site or <code>npm run preview</code> to see it.</Alert>}
        {b && <>
          <Card className="!p-4"><dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">App version</dt><dd className="font-medium">{b.version}{b.commit ? ` (${b.commit.slice(0, 7)})` : ''}</dd></div>
            <div><dt className="text-muted">Built</dt><dd className="font-medium">{new Date(b.builtAt).toLocaleString()}</dd></div>
            <div><dt className="text-muted">JavaScript, all files</dt><dd className="font-medium">{kb(b.totals.jsBytes)} ({kb(b.totals.jsGzip)} compressed), {b.chunkCount} files</dd></div>
            <div><dt className="text-muted">Loaded on first visit</dt><dd className="font-medium">{(() => { const e = b.chunks.filter(c => c.entry); return `${kb(e.reduce((s, c) => s + c.gzip, 0))} compressed` })()}</dd></div>
          </dl></Card>
          {bigJs.length === 0 && bigAssets.length === 0 && big.length === 0 && <Alert tone="good">No file is over the warning sizes (JavaScript 500 KB, images 100 KB, fonts 150 KB).</Alert>}
          {bigJs.map(c => <Alert key={c.file} tone="warn" title={`Large script: ${c.file} (${kb(c.bytes)})`}>{c.entry ? 'This loads on every visit. Look for libraries that could be loaded only on the pages that use them.' : 'This is loaded on demand, but is still large.'}</Alert>)}
          {bigAssets.map(a => <Alert key={a.file} tone="warn" title={`Large image: ${a.file} (${kb(a.bytes)})`}>Compress it, or serve a smaller size or a modern format such as WebP.</Alert>)}
          {big.map(a => <Alert key={a.file} tone="warn" title={`Large font: ${a.file} (${kb(a.bytes)})`}>Use a subset that contains only the needed characters.</Alert>)}
          <details className="rounded-2xl border border-line bg-surface p-4"><summary className="min-h-[44px] cursor-pointer font-medium leading-[44px]">Largest files ({Math.min(10, b.chunks.length)} of {b.chunkCount})</summary>
            <ul className="mt-2 divide-y divide-line text-sm">{b.chunks.slice(0, 10).map(c => <li key={c.file} className="flex flex-wrap justify-between gap-x-4 py-2"><span className="break-all">{c.file}{c.entry && <Badge>first load</Badge>}</span><span className="tabular-nums text-muted">{kb(c.bytes)} · {kb(c.gzip)} compressed</span></li>)}</ul></details>
        </>}
      </section>

      <section aria-labelledby="pf-vit" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2"><h2 id="pf-vit" className="text-lg font-semibold">Core Web Vitals in this browser</h2><Badge tone="warn">Measured here, one session</Badge></div>
        <p className="text-sm text-muted">These describe this device and connection since this tab was opened. They are a spot check, not data about your visitors. For real visitor data use the Chrome UX Report or PageSpeed Insights once the site has traffic.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Vital name="Largest Contentful Paint (LCP)" unit="ms" value={v.lcp} k="lcp" note="Measured on the first page of this tab." />
          <Vital name="Interaction to Next Paint (INP)" unit="ms" value={v.inp} k="inp" note="Approximate: the slowest click, tap or key press so far. Interact with the site, then come back." />
          <Vital name="Cumulative Layout Shift (CLS)" unit="" value={v.cls} k="cls" />
          <Vital name="First Contentful Paint" unit="ms" value={v.fcp} k="fcp" />
          <Vital name="Time to first byte" unit="ms" value={v.ttfb} k="ttfb" />
        </div>
        <div><Button size="sm" variant="secondary" onClick={refresh}>Refresh now</Button></div>
      </section>

      <section aria-labelledby="pf-net" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2"><h2 id="pf-net" className="text-lg font-semibold">Network activity of this tab</h2><Badge tone="warn">Measured here</Badge></div>
        <Card className="!p-4 space-y-3 text-sm">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            <div><dt className="text-muted">Requests</dt><dd className="font-medium">{net.requests}</dd></div>
            <div><dt className="text-muted">Transferred</dt><dd className="font-medium">{kb(net.transferBytes)}</dd></div>
            <div><dt className="text-muted">Database and sign-in calls</dt><dd className="font-medium">{net.apiRequests}</dd></div>
            <div><dt className="text-muted">Scripts / images / fonts</dt><dd className="font-medium">{kb(net.jsBytes)} / {kb(net.imageBytes)} / {kb(net.fontBytes)}</dd></div>
          </dl>
          {net.duplicates.length > 0
            ? <Alert tone="warn" title="The same database request was made more than once">{net.duplicates.map(d => `${d.name} ×${d.count}`).join(' · ')}. Repeats are normal after a data change; if they happen on plain page loads, two components are fetching the same data.</Alert>
            : <p className="text-muted">No repeated database requests seen in this tab.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="font-medium">Largest</p><ul className="text-muted">{net.largest.map(r => <li key={r.name} className="flex justify-between gap-3"><span className="break-all">{r.name}</span><span className="shrink-0 tabular-nums">{kb(r.bytes)}</span></li>)}</ul></div>
            <div><p className="font-medium">Slowest</p><ul className="text-muted">{net.slowest.map(r => <li key={r.name} className="flex justify-between gap-3"><span className="break-all">{r.name}</span><span className="shrink-0 tabular-nums">{r.ms} ms</span></li>)}</ul></div>
          </div>
        </Card>
      </section>

      <section aria-labelledby="pf-pwa" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2"><h2 id="pf-pwa" className="text-lg font-semibold">Offline support</h2><Badge tone="warn">Checked here</Badge></div>
        <Card className="!p-4 text-sm">Service worker: <b>{sw}</b>. It stores only the app's own files. Database, sign-in and personal data are never cached.</Card>
      </section>

      <section aria-labelledby="pf-audit" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2"><h2 id="pf-audit" className="text-lg font-semibold">Full audits</h2><Badge>Not run from here</Badge></div>
        <Card className="space-y-2 !p-5 text-sm">
          <p>No Lighthouse or PageSpeed score is shown because none has been run by this app. To get one:</p>
          <ol className="list-decimal space-y-1 ps-5">
            <li>Deploy, then open the live home page in Chrome, press F12, choose <b>Lighthouse</b>, tick <i>Mobile</i> and run it. Repeat three times; single runs vary.</li>
            <li>Or run <code>npx lighthouse https://your-site.example --form-factor=mobile --view</code> from a computer.</li>
            <li>Or paste the address into PageSpeed Insights, which also shows real-visitor data once Google has enough.</li>
          </ol>
          <p className="text-muted">Test the home page, Get help and the Calm Center at least. Do not test signed-in pages on a shared computer.</p>
        </Card>
      </section>
    </div>
  )
}
