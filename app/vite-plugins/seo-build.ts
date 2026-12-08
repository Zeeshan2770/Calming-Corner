// Build-time SEO output and build diagnostics.
//
//  * Writes sitemap.xml and robots.txt into the build, from the published content in Supabase (read with the PUBLIC key only,
//    so row-level security decides what is visible: drafts and private data can never leak into the sitemap).
//  * Writes a small static HTML copy of each indexable public page with its own <title>, description, canonical, social tags and
//    JSON-LD already in the <head>, so crawlers and link-preview bots that do not run JavaScript still see them. The app takes over
//    in the browser as normal.
//  * Writes build-info.json (version, chunk sizes, SEO build status) which the admin Performance screen displays.
//
// It never fails the build: if the database cannot be reached it falls back to the built-in page list and records why.
import { gzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { DEFAULT_GLOBAL, eligibleEntries, normalizeGlobal, renderHead, resolveMeta, robotsTxt, sitemapXml, type SeoGlobal, type SeoOverride } from '../src/features/seo/core'
import { EMPTY_SNAPSHOT, planContentPages, type ContentSnapshot, type ExerciseRow } from '../src/features/seo/pages'
import { renderBody } from '../src/features/seo/prerender'

interface Row { slug: string; title: string; summary: string; updated_at?: string | null }
interface Loaded { source: 'database' | 'built-in'; error?: string; global: SeoGlobal; overrides: SeoOverride[]; content: ContentSnapshot }

async function load(env: Record<string, string>): Promise<Loaded> {
  const siteUrl = (env.SEO_SITE_URL || env.URL || env.DEPLOY_PRIME_URL && '' || '').replace(/\/+$/, '')
  const fallbackGlobal = normalizeGlobal({ ...DEFAULT_GLOBAL, canonicalBase: env.SEO_SITE_URL ?? '' })
  void siteUrl
  const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key || /fake\.supabase\.test/.test(url)) return { source: 'built-in', error: 'Supabase settings not provided at build time', global: fallbackGlobal, overrides: [], content: EMPTY_SNAPSHOT }
  const headers: Record<string, string> = { apikey: key, accept: 'application/json' }
  if (key.startsWith('eyJ')) headers.authorization = `Bearer ${key}`
  const get = async <T>(path: string): Promise<T> => {
    const r = await fetch(`${url}/rest/v1/${path}`, { headers, signal: AbortSignal.timeout(15000) })
    if (!r.ok) throw new Error(`${path.split('?')[0]} -> HTTP ${r.status}`)
    return r.json() as Promise<T>
  }
  try {
    const [settings, overrides, articles, aCats, policies, resources, rCats, faqs, help, b, g, w] = await Promise.all([
      get<{ value: unknown }[]>('system_settings?select=value&key=eq.seo'),
      get<SeoOverride[]>('seo_overrides?select=*&limit=1000'),
      get<ContentSnapshot['articles']>('articles?select=slug,title,summary,body,updated_at,published_at,language,category_id&status=eq.published&limit=1000'),
      get<ContentSnapshot['articleCategories']>('article_categories?select=id,slug,name&limit=200'),
      get<ContentSnapshot['policies']>('cms_pages?select=slug,title,body_md,updated_at&status=eq.published&limit=200'),
      get<ContentSnapshot['resources']>('resources?select=id,title,description,url,kind,country_code,languages,category_id,updated_at&status=eq.published&limit=1000'),
      get<ContentSnapshot['resourceCategories']>('resource_categories?select=id,slug,name&limit=200'),
      get<ContentSnapshot['faqs']>('faqs?select=id,question,answer,category,updated_at&status=eq.published&order=sort_order&limit=1000'),
      get<{ country_code: string }[]>('emergency_resources?select=country_code&published=eq.true&limit=1000'),
      get<Row[]>('breathing_exercises?select=slug,title,summary,updated_at&status=eq.published&limit=500'),
      get<Row[]>('grounding_exercises?select=slug,title,summary,updated_at&status=eq.published&limit=500'),
      get<Row[]>('wellbeing_exercises?select=slug,title,summary,updated_at&status=eq.published&limit=500'),
    ])
    const global = normalizeGlobal(settings[0]?.value)
    if (!global.canonicalBase && env.SEO_SITE_URL) global.canonicalBase = env.SEO_SITE_URL.replace(/\/+$/, '')
    const tag = (kind: string, rows: Row[]): ExerciseRow[] => rows.map(r => ({ ...r, kind }))
    const content: ContentSnapshot = {
      articles, articleCategories: aCats, policies, resources, resourceCategories: rCats, faqs,
      countries: [...new Set(help.map(h => h.country_code))], exercises: [...tag('breathing', b), ...tag('grounding', g), ...tag('wellbeing', w)],
    }
    return { source: 'database', global, overrides, content }
  } catch (e) {
    return { source: 'built-in', error: (e as Error).message, global: fallbackGlobal, overrides: [], content: EMPTY_SNAPSHOT }
  }
}

export function seoBuild(env: Record<string, string>): Plugin {
  let data: Promise<Loaded> | undefined
  const ensure = () => (data ??= load(env))
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
  const builtAt = new Date().toISOString()
  return {
    name: 'safehaven-seo-build', apply: 'build', enforce: 'post',
    async generateBundle(_o, bundle) {
      const d = await ensure(); const g = d.global
      const ov = new Map(d.overrides.map(o => [o.path, o]))
      // One list for the sitemap, the static pages and the admin screens (src/features/seo/pages.ts).
      const pages = planContentPages(d.content)

      const eligible = eligibleEntries(g, pages.map(p => p.entry), d.overrides)
      const canSitemap = !!g.canonicalBase && eligible.length > 0
      if (canSitemap) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(g.canonicalBase, eligible) })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(g, canSitemap) })

      // Static head for each eligible page, based on the final index.html.
      const shell = bundle['index.html']
      let prerendered = 0
      if (shell && shell.type === 'asset') {
        const html = String(shell.source)
        const strip = (h: string) => h.replace(/<title>[^<]*<\/title>\s*/i, '').replace(/<meta name="description"[^>]*>\s*/i, '')
        // The page's own words go inside the app's root element: crawlers that do not run JavaScript read them, and the app replaces them on start.
        const withHead = (h: string, head: string, body: string) => strip(h).replace('</head>', `    ${head}\n  </head>`).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
        // Indexing switched off (staging): the shell itself says noindex, so crawlers that never run JavaScript also see it.
        if (!g.allowIndexing) shell.source = strip(html).replace('</head>', '    <title data-seo>' + (g.defaultTitle || g.siteName).replace(/[<>&"]/g, '') + '</title>\n    <meta name="robots" content="noindex,nofollow" data-seo>\n  </head>')
        const okPaths = new Set(eligible.map(e => e.path))
        for (const p of pages) {
          const final = ov.get(p.input.path)?.canonical_path || p.input.path
          if (!okPaths.has(final) || final !== p.input.path) continue
          const head = renderHead(g, resolveMeta(g, p.input, ov.get(p.input.path))), body = renderBody(p.body, p.input.path)
          if (p.input.path === '/') { shell.source = withHead(html, head, body); continue }
          this.emitFile({ type: 'asset', fileName: `${p.input.path.slice(1)}/index.html`, source: withHead(html, head, body) }); prerendered++
        }
      }

      // Diagnostics for the admin Performance screen.
      const chunks = Object.values(bundle).filter(o => o.type === 'chunk').map(o => ({ file: o.fileName, bytes: Buffer.byteLength((o as { code: string }).code), gzip: gzipSync((o as { code: string }).code).length, entry: (o as { isEntry: boolean }).isEntry }))
        .sort((a, b) => b.bytes - a.bytes)
      const assets = Object.values(bundle).filter(o => o.type === 'asset' && !/\.html$|\.xml$|\.txt$/.test(o.fileName)).map(o => ({ file: o.fileName, bytes: Buffer.byteLength((o as { source: string | Uint8Array }).source) })).sort((a, b) => b.bytes - a.bytes)
      const info = {
        version: pkg.version, builtAt, commit: env.COMMIT_REF || env.VERCEL_GIT_COMMIT_SHA || env.GITHUB_SHA || null,
        chunks: chunks.slice(0, 40), chunkCount: chunks.length, assets: assets.slice(0, 25),
        totals: { jsBytes: chunks.reduce((s, c) => s + c.bytes, 0), jsGzip: chunks.reduce((s, c) => s + c.gzip, 0) },
        seo: { dataSource: d.source, error: d.error ?? null, canonicalBase: g.canonicalBase || null, sitemapUrls: canSitemap ? eligible.length : 0, sitemapWritten: canSitemap, sitemapSkippedReason: canSitemap ? null : !g.canonicalBase ? 'Canonical base URL is not set' : 'No eligible pages', prerenderedPages: prerendered + (shell ? 1 : 0), indexingAllowed: g.allowIndexing,
          pagesByKind: pages.filter(p => eligible.some(e => e.path === p.path)).reduce<Record<string, number>>((m, p) => ({ ...m, [p.kind]: (m[p.kind] ?? 0) + 1 }), {}) },
      }
      this.emitFile({ type: 'asset', fileName: 'build-info.json', source: JSON.stringify(info) })
      if (d.source === 'built-in') this.warn(`SEO: using the built-in page list (${d.error}). Set VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY at build time for a full sitemap.`)
      if (!g.canonicalBase) this.warn('SEO: no canonical base URL (set it in Admin → SEO → Global settings, or SEO_SITE_URL at build time); sitemap.xml was not written.')
    },
  }
}
