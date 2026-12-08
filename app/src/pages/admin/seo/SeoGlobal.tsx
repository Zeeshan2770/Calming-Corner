import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Input, LoadingState, Textarea } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useDirtyGuard } from '@/features/admin/useDirtyGuard'
import { DEFAULT_GLOBAL, resolveMeta, validateGlobal, type SeoGlobal } from '@/features/seo/core'
import { SearchPreview, SocialPreview } from '@/features/seo/Previews'
import { useSeoData } from '@/features/seo/audit'
import { ImageUpload } from '@/components/ImageUpload'
import * as api from '@/services/seo'

const msg: Record<string, string> = { forbidden: 'Your account is not allowed to change SEO settings.', constraint: 'The database refused these values. Check the highlighted fields.' }

export default function SeoGlobalSettings() {
  const d = useSeoData(); const { user } = useAuth(); const qc = useQueryClient()
  const [v, setV] = useState<SeoGlobal>(DEFAULT_GLOBAL)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null), [failure, setFailure] = useState<string | null>(null)
  useEffect(() => { if (d.settings.data) setV(d.settings.data) }, [d.settings.data])
  const dirty = !!d.settings.data && JSON.stringify(v) !== JSON.stringify(d.settings.data)
  useDirtyGuard(dirty)
  const set = <K extends keyof SeoGlobal>(k: K, val: SeoGlobal[K]) => { setNotice(null); setV(p => ({ ...p, [k]: val })) }
  const save = useMutation({
    mutationFn: async () => { const e = validateGlobal(v); setErrors(e); if (Object.keys(e).length) throw new Error('invalid'); await api.saveSeoSettings({ ...v, canonicalBase: v.canonicalBase.replace(/\/+$/, '') }, user?.id ?? '') },
    onSuccess: () => { setFailure(null); setNotice('Saved. Pages pick this up within a few minutes. The sitemap and the static page copies are rebuilt on the next deploy.'); void qc.invalidateQueries({ queryKey: ['seo'] }) },
    onError: e => { setNotice(null); setFailure((e as Error).message === 'invalid' ? 'Some fields need attention. They are marked below.' : msg[(e as Error).message] ?? 'We could not save. Please try again.') },
  })
  const home = useMemo(() => resolveMeta(v, { path: '/', title: undefined }), [v])
  if (d.settings.isLoading) return <LoadingState />
  if (d.settings.isError) return <Alert tone="warn" title="We couldn't load the settings">Check that migration 15 has been applied, then <button className="underline" onClick={() => d.settings.refetch()}>try again</button>.</Alert>
  const hint = (n: number, lo: number, hi: number) => `${n} characters. Aim for ${lo} to ${hi}.`
  return (
    <form className="space-y-8" noValidate onSubmit={e => { e.preventDefault(); setNotice(null); save.mutate() }}>
      <Alert tone="info" title="Site-wide defaults">These apply to every page that does not have its own metadata. Page-specific values (set under Page metadata, or taken from an article's own title and summary) always win.</Alert>
      {notice && <Alert tone="good">{notice}</Alert>}{failure && <Alert tone="danger">{failure}</Alert>}

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Site identity</legend>
        <Input label="Website name" value={v.siteName} error={errors.siteName} onChange={e => set('siteName', e.target.value)} />
        <Input label="Canonical base URL" value={v.canonicalBase} error={errors.canonicalBase} placeholder="https://calmingcorner.netlify.app" inputMode="url" onChange={e => set('canonicalBase', e.target.value.trim())}
          hint="The live https address, with no path. Used for canonical links, the sitemap and structured data. Leave empty while the site has no final address." />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><label htmlFor="sg-lang" className="block text-sm font-medium">Default language</label>
            <select id="sg-lang" value={v.defaultLang} onChange={e => set('defaultLang', e.target.value as 'en' | 'ur')} className="min-h-[44px] w-full rounded-xl border border-line-strong bg-bg px-3"><option value="en">English</option><option value="ur">Urdu</option></select></div>
          <Input label="Locale" value={v.locale} error={errors.locale} hint="For example en_US or ur_PK." onChange={e => set('locale', e.target.value)} />
        </div>
      </fieldset>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Default title and description</legend>
        <Input label="Title template" value={v.titleTemplate} error={errors.titleTemplate} hint="%s is replaced with the page title, for example “%s | Calming Corner”. A title that already contains the site name is left alone." onChange={e => set('titleTemplate', e.target.value)} />
        <Input label="Default title (pages with no title of their own)" value={v.defaultTitle} error={errors.defaultTitle} hint={hint(v.defaultTitle.length, 15, 60)} onChange={e => set('defaultTitle', e.target.value)} />
        <Textarea label="Default meta description" value={v.defaultDescription} error={errors.defaultDescription} rows={3} hint={hint(v.defaultDescription.length, 70, 160)} onChange={e => set('defaultDescription', e.target.value)} />
      </fieldset>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Social sharing</legend>
        <ImageUpload label="sharing image (1200 × 630)" name="social-share" value={v.ogImageUrl} onUploaded={u => set('ogImageUrl', u)} />
        <Input label="Default sharing image (https address)" value={v.ogImageUrl} error={errors.ogImageUrl} inputMode="url" hint="About 1200 × 630 pixels, up to 10 MB. Filled in automatically when you upload above." onChange={e => set('ogImageUrl', e.target.value.trim())} />
        <Input label="Image description (alt text)" value={v.ogImageAlt} error={errors.ogImageAlt} onChange={e => set('ogImageAlt', e.target.value)} />
        <Input label="Open Graph site name" value={v.ogSiteName} onChange={e => set('ogSiteName', e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><label htmlFor="sg-card" className="block text-sm font-medium">X (Twitter) card</label>
            <select id="sg-card" value={v.twitterCard} onChange={e => set('twitterCard', e.target.value as SeoGlobal['twitterCard'])} className="min-h-[44px] w-full rounded-xl border border-line-strong bg-bg px-3"><option value="summary">Small card</option><option value="summary_large_image">Large image card</option></select></div>
          <Input label="X (Twitter) account, optional" value={v.twitterSite} error={errors.twitterSite} placeholder="@handle" onChange={e => set('twitterSite', e.target.value.trim())} />
        </div>
      </fieldset>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Search engines</legend>
        <label className="flex min-h-[44px] items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5" checked={v.allowIndexing} onChange={e => set('allowIndexing', e.target.checked)} />
          <span><b>Allow search engines to index the site</b><span className="block text-sm text-muted">Turn this off while the site is a private staging copy. When off, every page is marked noindex, robots.txt blocks everything and no sitemap is produced.</span></span></label>
        {!v.allowIndexing && <Alert tone="warn" title="Search engines will be blocked">Switch this on before launch or Calming Corner will not appear in search.</Alert>}
        <Textarea label="Extra robots.txt rules, optional" value={v.robotsExtra} error={errors.robotsExtra} rows={3} hint="One rule per line, only Disallow:, Allow: or Crawl-delay: lines are used. Private areas are always blocked and cannot be unblocked here." onChange={e => set('robotsExtra', e.target.value)} />
      </fieldset>

      <fieldset className="space-y-4"><legend className="text-lg font-semibold">Organization structured data</legend>
        <p className="text-sm text-muted">Only what you enter here is published. Nothing about ratings, reviews, addresses, staff or professional credentials is ever added.</p>
        <Input label="Organization name" value={v.orgName} onChange={e => set('orgName', e.target.value)} />
        <ImageUpload label="logo" name="logo" value={v.orgLogoUrl} onUploaded={u => set('orgLogoUrl', u)} />
        <Input label="Logo (https address), optional" value={v.orgLogoUrl} error={errors.orgLogoUrl} inputMode="url" onChange={e => set('orgLogoUrl', e.target.value.trim())} />
        <Textarea label="Official profile links, optional" value={v.orgSameAs.join('\n')} error={errors.orgSameAs} rows={3} hint="One https address per line, only accounts you actually run." onChange={e => set('orgSameAs', e.target.value.split('\n').map(x => x.trim()).filter(Boolean))} />
      </fieldset>

      <div className="grid gap-6 md:grid-cols-2"><SearchPreview meta={home} /><SocialPreview meta={home} /></div>
      <p className="text-sm text-muted">Verification tokens for Google and Bing are set under <b>Search engines</b>.</p>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-glass px-4 py-3 md:bottom-0">
        <Button type="submit" loading={save.isPending} disabled={!dirty}>Save settings</Button>
        <Button type="button" variant="secondary" disabled={!dirty || save.isPending} onClick={() => { if (d.settings.data) setV(d.settings.data); setErrors({}); setNotice(null); setFailure(null) }}>Reset</Button>
        {dirty && <span className="text-sm text-warn">Unsaved changes</span>}
      </div>
    </form>
  )
}
