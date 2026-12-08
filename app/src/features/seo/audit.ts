import { useQuery } from '@tanstack/react-query'
import { DEFAULT_GLOBAL, internalLinkExists, resolveMeta, scanMarkdown, type AuditPage, type Finding, type SeoGlobal, type SeoOverride } from './core'
import { planContentPages } from './pages'
import * as api from '@/services/seo'

export const pageEditPath = (path: string) => `/admin/seo/pages?path=${encodeURIComponent(path)}`

/** Every public page the site can serve, with the metadata it would really emit. Same list the build uses for the sitemap (features/seo/pages.ts). */
export function buildAuditPages(g: SeoGlobal, overrides: SeoOverride[], c: api.ContentIndex): AuditPage[] {
  const ov = new Map(overrides.map(o => [o.path, o]))
  return planContentPages(c).map(p => ({
    path: p.path, label: p.label, kind: p.kind, meta: resolveMeta(g, p.input, ov.get(p.path)), hasOverride: ov.has(p.path), editPath: pageEditPath(p.path), indexableByDefault: true, input: p.input,
  }))
}

export function contentFindings(pages: AuditPage[], c: api.ContentIndex): Finding[] {
  const known = new Set(pages.map(p => p.path))
  const broken: string[] = []; let noAlt = 0
  const scan = (from: string, md: string, editTo: string) => {
    const r = scanMarkdown(md); noAlt += r.imagesWithoutAlt
    for (const l of r.links) if (!internalLinkExists(l, known)) broken.push(`${from} → ${l}`)
    void editTo
  }
  for (const a of c.articles) scan(`/learn/${a.slug}`, a.body ?? '', '')
  for (const p of c.policies) scan(`/p/${p.slug}`, p.body_md ?? '', '')
  const out: Finding[] = []
  if (broken.length) out.push({ id: 'broken-links', severity: 'warn', title: `${broken.length} internal link${broken.length > 1 ? 's' : ''} point to pages that do not exist`, detail: broken.slice(0, 8).join(' · ') + (broken.length > 8 ? ' …' : ''), fixLabel: 'Open articles', fixTo: '/admin/content/articles', check: 'automated' })
  if (noAlt) out.push({ id: 'img-alt', severity: 'warn', title: `${noAlt} image${noAlt > 1 ? 's' : ''} in content have no alt text`, detail: 'Add a short description inside the square brackets: ![description](address).', fixLabel: 'Open articles', fixTo: '/admin/content/articles', check: 'automated' })
  return out
}

export interface SiteFiles {
  sitemap: { state: 'ok' | 'missing' | 'not-xml' | 'error'; urls: number; sample: string[] }
  robots: { state: 'ok' | 'missing' | 'error'; text: string; hasSitemapLine: boolean; blocksAll: boolean }
  build: { builtAt: string; version: string; seo: { dataSource: string; error: string | null; sitemapUrls: number; sitemapWritten: boolean; sitemapSkippedReason: string | null; prerenderedPages: number; canonicalBase: string | null } } | null
}
/** Looks at what is actually being served from this origin right now (not what the settings say should be served). */
export async function probeSiteFiles(): Promise<SiteFiles> {
  const get = async (p: string) => { try { const r = await fetch(p, { cache: 'no-store' }); return { r, text: r.ok ? await r.text() : '' } } catch { return null } }
  const [s, r, b] = await Promise.all([get('/sitemap.xml'), get('/robots.txt'), get('/build-info.json')])
  const isXml = !!s && (/xml/i.test(s.r.headers.get('content-type') ?? '') || s.text.trimStart().startsWith('<?xml')) && s.text.includes('<urlset')
  const locs = isXml ? [...s!.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]) : []
  let build: SiteFiles['build'] = null
  try { if (b?.r.ok && b.text.trimStart().startsWith('{')) build = JSON.parse(b.text) } catch { /* not valid JSON: treated as missing */ }
  const rtxt = r?.r.ok && !/<html/i.test(r.text) ? r.text : ''
  return {
    sitemap: { state: !s ? 'error' : !s.r.ok ? 'missing' : isXml ? 'ok' : 'not-xml', urls: locs.length, sample: locs.slice(0, 3) },
    robots: { state: !r ? 'error' : rtxt ? 'ok' : 'missing', text: rtxt, hasSitemapLine: /^sitemap:/im.test(rtxt), blocksAll: /^disallow:\s*\/\s*$/im.test(rtxt) },
    build,
  }
}

export function useSeoData() {
  const settings = useQuery({ queryKey: ['seo', 'settings', 'admin'], queryFn: api.fetchSeoSettings, staleTime: 0 })
  const overrides = useQuery({ queryKey: ['seo', 'overrides'], queryFn: api.listOverrides })
  const content = useQuery({ queryKey: ['seo', 'content-index'], queryFn: api.fetchContentIndex })
  const g = settings.data ?? DEFAULT_GLOBAL
  const pages = overrides.data && content.data ? buildAuditPages(g, overrides.data, content.data) : null
  return { settings, overrides, content, g, pages, loading: settings.isLoading || overrides.isLoading || content.isLoading, error: settings.isError || overrides.isError || content.isError, refetch: () => { void settings.refetch(); void overrides.refetch(); void content.refetch() } }
}

