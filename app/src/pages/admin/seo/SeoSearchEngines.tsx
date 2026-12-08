import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, Input, LoadingState } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useDirtyGuard } from '@/features/admin/useDirtyGuard'
import { validateGlobal, type SeoGlobal } from '@/features/seo/core'
import { probeSiteFiles, useSeoData } from '@/features/seo/audit'
import * as api from '@/services/seo'

export default function SeoSearchEngines() {
  const d = useSeoData(); const { user } = useAuth(); const qc = useQueryClient()
  const files = useQuery({ queryKey: ['seo', 'site-files'], queryFn: probeSiteFiles, staleTime: 0 })
  const [g, setG] = useState(''), [b, setB] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({}), [notice, setNotice] = useState<string | null>(null), [failure, setFailure] = useState<string | null>(null)
  useEffect(() => { if (d.settings.data) { setG(d.settings.data.googleVerification); setB(d.settings.data.bingVerification) } }, [d.settings.data])
  const dirty = !!d.settings.data && (g !== d.settings.data.googleVerification || b !== d.settings.data.bingVerification)
  useDirtyGuard(dirty)
  const save = useMutation({
    mutationFn: async () => {
      const next: SeoGlobal = { ...d.g, googleVerification: g.trim(), bingVerification: b.trim() }
      const e = validateGlobal(next); const mine = { googleVerification: e.googleVerification, bingVerification: e.bingVerification }
      setErrors(Object.fromEntries(Object.entries(mine).filter(([, x]) => x)) as Record<string, string>)
      if (mine.googleVerification || mine.bingVerification) throw new Error('invalid')
      await api.saveSeoSettings(next, user?.id ?? '')
    },
    onSuccess: () => { setFailure(null); setNotice('Saved. The tags appear on the home page after the next deploy (and within minutes for people already browsing).'); void qc.invalidateQueries({ queryKey: ['seo'] }) },
    onError: e => { setNotice(null); setFailure(({ invalid: 'Check the highlighted fields.', forbidden: 'Your account is not allowed to change this. Sign in with an administrator account.', constraint: 'The database refused these values. Check that the canonical base URL on the Global settings tab starts with https://.' } as Record<string, string>)[(e as Error).message] ?? 'We could not save. Check your connection and try again.') },
  })
  if (d.settings.isLoading) return <LoadingState />
  const base = d.g.canonicalBase, sm = files.data?.sitemap
  const saved = d.settings.data
  return (
    <div className="space-y-8">
      <Alert tone="info" title="Nothing is connected automatically">Calming Corner does not log in to Google or Bing for you and does not send them any data. You prove you own the site with a verification tag, then add the sitemap in each tool yourself. Rankings and clicks stay in those tools.</Alert>

      <form className="space-y-4" noValidate onSubmit={e => { e.preventDefault(); setNotice(null); save.mutate() }}>
        <h2 className="text-lg font-semibold">Verification tags</h2>
        {notice && <Alert tone="good">{notice}</Alert>}{failure && <Alert tone="danger">{failure}</Alert>}
        <Input label="Google Search Console token" value={g} error={errors.googleVerification} hint="Paste only the content value from the HTML tag method, not the whole tag." onChange={e => { setNotice(null); setG(e.target.value) }} />
        <Input label="Bing Webmaster Tools token" value={b} error={errors.bingVerification} hint="Paste only the content value of the msvalidate.01 tag." onChange={e => { setNotice(null); setB(e.target.value) }} />
        <div className="flex flex-wrap items-center gap-3"><Button type="submit" loading={save.isPending} disabled={!dirty}>Save tokens</Button>{dirty && <span className="text-sm text-warn">Unsaved changes</span>}</div>
        <ul className="space-y-1 text-sm">
          <li>Google: {saved?.googleVerification ? <Badge tone="good" icon="✓">Tag configured</Badge> : <Badge>No tag</Badge>} <span className="text-muted">Having a tag does not prove Google has verified the site.</span></li>
          <li>Bing: {saved?.bingVerification ? <Badge tone="good" icon="✓">Tag configured</Badge> : <Badge>No tag</Badge>}</li>
        </ul>
      </form>

      <section aria-labelledby="se-how" className="space-y-3">
        <h2 id="se-how" className="text-lg font-semibold">How to connect</h2>
        <Card className="space-y-3 !p-5 text-sm">
          <p><b>1. Set your live address</b> in Global settings{base ? <> (currently <code className="break-all">{base}</code>)</> : <> (not set yet)</>}, then deploy.</p>
          <p><b>2. Google Search Console:</b> add your site as a “URL prefix” property, choose the <i>HTML tag</i> method, copy the <code>content</code> value into the box above, save, deploy, then press Verify in Search Console.</p>
          <p><b>3. Bing Webmaster Tools:</b> add the site, choose the <i>HTML meta tag</i> option, paste the value above, save, deploy and verify. Bing can also import a site from Search Console.</p>
          <p><b>4. Submit the sitemap:</b> in both tools, add <code className="break-all">{base ? `${base}/sitemap.xml` : 'https://your-site.example/sitemap.xml'}</code>. It is also listed in robots.txt.</p>
          <p><b>5. Check back later:</b> results take days to weeks. Use the tools' own reports for impressions, clicks and indexing problems.</p>
        </Card>
      </section>

      <section aria-labelledby="se-status" className="space-y-3">
        <h2 id="se-status" className="text-lg font-semibold">Sitemap on this site</h2>
        <Card className="!p-4 text-sm"><ul className="space-y-2">
          <li>/sitemap.xml: {!sm ? <Badge>Checking…</Badge> : sm.state === 'ok' ? <Badge tone="good" icon="✓">Served, {sm.urls} addresses</Badge> : <Badge tone="warn">Not served</Badge>}</li>
          <li>/robots.txt: {!files.data ? <Badge>Checking…</Badge> : files.data.robots.state === 'ok' ? <Badge tone="good" icon="✓">Served</Badge> : <Badge tone="warn">Not served</Badge>}</li>
          {sm?.state === 'ok' && sm.sample.length > 0 && <li className="break-all text-muted">First addresses: {sm.sample.join(', ')}</li>}
        </ul>
        <p className="mt-3 text-muted">Whether Google or Bing has read the sitemap cannot be seen from here.</p></Card>
      </section>
    </div>
  )
}
