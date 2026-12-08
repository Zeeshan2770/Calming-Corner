// Pure SEO logic. No React, no browser APIs, no path aliases: it is imported by the app, by the admin screens, by the
// unit tests and by scripts/generate-seo.mjs (which runs it under Node at build time). Keep it that way.

export interface SeoGlobal {
  siteName: string
  /** e.g. "%s | Calming Corner". %s is replaced with the page title. */
  titleTemplate: string
  defaultTitle: string
  defaultDescription: string
  /** https origin with no trailing slash, e.g. https://safehaven.example */
  canonicalBase: string
  defaultLang: 'en' | 'ur'
  locale: string
  ogImageUrl: string
  ogImageAlt: string
  ogSiteName: string
  twitterCard: 'summary' | 'summary_large_image'
  twitterSite: string
  /** Site-wide switch. When false every page is noindex and robots.txt disallows everything (use while staging). */
  allowIndexing: boolean
  robotsExtra: string
  /** Organization structured data. Only what the owner types here is ever emitted; nothing is invented. */
  orgName: string
  orgLogoUrl: string
  orgSameAs: string[]
  /** Webmaster verification tokens (the content="" value only). */
  googleVerification: string
  bingVerification: string
}

export const DEFAULT_GLOBAL: SeoGlobal = {
  siteName: 'Calming Corner',
  titleTemplate: '%s | Calming Corner',
  defaultTitle: 'Calming Corner: a safe place to pause, breathe, connect, and keep going',
  defaultDescription: 'Calming Corner is a calm space with breathing and grounding tools, clear help numbers, and trustworthy information about wellbeing. It is not an emergency service.',
  canonicalBase: '',
  defaultLang: 'en',
  locale: 'en_US',
  ogImageUrl: '',
  ogImageAlt: '',
  ogSiteName: 'Calming Corner',
  twitterCard: 'summary',
  twitterSite: '',
  allowIndexing: true,
  robotsExtra: '',
  orgName: 'Calming Corner',
  orgLogoUrl: '',
  orgSameAs: [],
  googleVerification: '',
  bingVerification: '',
}

export interface SeoOverride {
  path: string
  title: string | null
  description: string | null
  canonical_path: string | null
  noindex: boolean
  nofollow: boolean
  og_title: string | null
  og_description: string | null
  og_image_url: string | null
  structured_data_type: 'WebPage' | 'Article' | 'CollectionPage' | null
  translations: { ur?: { title?: string; description?: string } }
}

/* ------------------------------------------------------------------ route policy ------------------------------------------------------------------ */

export interface StaticRoute { path: string; title: string; description: string; type: 'WebPage' | 'CollectionPage'; changefreq: string; priority: number }

/** Public, indexable pages whose content does not come from the database. Titles and descriptions are the built-in defaults. */
export const STATIC_ROUTES: StaticRoute[] = [
  { path: '/', title: 'A safe place to pause, breathe and get support', description: 'Calm breathing and grounding tools, clear help numbers and plain information about wellbeing, in English and Urdu. Not an emergency service.', type: 'WebPage', changefreq: 'weekly', priority: 1 },
  { path: '/get-help', title: 'Get help now', description: 'Find emergency and crisis helpline numbers for your country, with call, text and website options. If you may be in danger, use these first.', type: 'WebPage', changefreq: 'monthly', priority: 0.9 },
  { path: '/calm', title: 'Calm Center: breathing and grounding tools', description: 'Guided breathing, grounding and relaxation exercises you can start in seconds, with gentle pacing and no sign-in needed.', type: 'CollectionPage', changefreq: 'weekly', priority: 0.8 },
  { path: '/learn', title: 'Learn: reviewed wellbeing articles', description: 'Plain-language articles about stress, sleep, exams and feelings, reviewed before they are published.', type: 'CollectionPage', changefreq: 'weekly', priority: 0.8 },
  { path: '/talk', title: 'Talk to someone', description: 'Ways to reach a trained person for support, and how Calming Corner peer support works.', type: 'WebPage', changefreq: 'monthly', priority: 0.7 },
  { path: '/professional-help', title: 'Professional help directory', description: 'Verified professionals and organizations that offer mental health care, with details to help you choose.', type: 'CollectionPage', changefreq: 'weekly', priority: 0.7 },
  { path: '/resources', title: 'Trusted resources', description: 'Reviewed websites, helplines, apps and books for wellbeing and support.', type: 'CollectionPage', changefreq: 'weekly', priority: 0.7 },
  { path: '/faq', title: 'Frequently asked questions', description: 'Answers about what Calming Corner is, what it is not, privacy, and how to get urgent help.', type: 'WebPage', changefreq: 'monthly', priority: 0.6 },
  { path: '/about', title: 'About Calming Corner', description: 'Who builds Calming Corner, why, and how it is kept safe, private and honest.', type: 'WebPage', changefreq: 'monthly', priority: 0.5 },
  { path: '/volunteer', title: 'Become a volunteer', description: 'Learn how volunteers are trained, supervised and supported before they talk with anyone.', type: 'WebPage', changefreq: 'monthly', priority: 0.4 },
  { path: '/p', title: 'Policies and information', description: 'Privacy, terms, safeguarding and accessibility information for Calming Corner.', type: 'CollectionPage', changefreq: 'monthly', priority: 0.4 },
]

/** Routes that are public but should never be indexed (personal, transactional or thin). Anything else under these prefixes is noindex too. */
export const NOINDEX_PREFIXES = [
  '/admin', '/dashboard', '/mood', '/journal', '/safe-plan', '/trusted-contacts', '/referrals', '/saved', '/settings',
  '/chat', '/report', '/supervisor', '/safeguarding', '/pro', '/sign-in', '/sign-up', '/search', '/volunteer/queue', '/volunteer/apply',
  '/volunteer/dashboard', '/professional-help/p', '/professional-help/o', '/calm/rescue', '/calm/breathing/custom', '/feeling', '/not-sure',
]

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p) || '/'
export const isPrivatePath = (path: string) => { const p = norm(path); return NOINDEX_PREFIXES.some(x => p === x || p.startsWith(`${x}/`)) }

/* ------------------------------------------------------------------ validation ------------------------------------------------------------------ */

export const LIMITS = { title: { min: 15, max: 60 }, description: { min: 70, max: 160 }, hardTitle: 120, hardDescription: 320 }

export const isHttpsUrl = (s: string) => { try { const u = new URL(s); return u.protocol === 'https:' && !!u.hostname } catch { return false } }
const isBase = (s: string) => isHttpsUrl(s) && !s.includes('?') && !s.includes('#')
export const isPathOnly = (s: string) => /^\/[a-z0-9/_-]*$/.test(s) && s.length <= 200

export type Errors = Record<string, string>

export function validateGlobal(g: SeoGlobal): Errors {
  const e: Errors = {}
  if (!g.siteName.trim()) e.siteName = 'Enter the site name.'
  if (g.titleTemplate && !g.titleTemplate.includes('%s')) e.titleTemplate = 'The template must contain %s where the page title goes.'
  if (g.titleTemplate.length > 80) e.titleTemplate = 'Keep the template under 80 characters.'
  if (!g.defaultTitle.trim()) e.defaultTitle = 'Enter a default title.'
  else if (g.defaultTitle.length > LIMITS.hardTitle) e.defaultTitle = `Keep it under ${LIMITS.hardTitle} characters.`
  if (!g.defaultDescription.trim()) e.defaultDescription = 'Enter a default description.'
  else if (g.defaultDescription.length > LIMITS.hardDescription) e.defaultDescription = `Keep it under ${LIMITS.hardDescription} characters.`
  if (g.canonicalBase && !isBase(g.canonicalBase.replace(/\/+$/, ''))) e.canonicalBase = 'Use the full https address of the site, for example https://safehaven.example (no path, query or #).'
  for (const k of ['ogImageUrl', 'orgLogoUrl'] as const) if (g[k] && !isHttpsUrl(g[k])) e[k] = 'Use a full https:// image address.'
  if (g.ogImageUrl && !g.ogImageAlt.trim()) e.ogImageAlt = 'Describe the image for people who cannot see it.'
  if (g.twitterSite && !/^@[A-Za-z0-9_]{1,15}$/.test(g.twitterSite)) e.twitterSite = 'Use the form @handle (letters, numbers, underscore).'
  if (!/^[a-z]{2}_[A-Z]{2}$/.test(g.locale)) e.locale = 'Use a locale such as en_US or ur_PK.'
  for (const k of ['googleVerification', 'bingVerification'] as const) if (g[k] && !/^[A-Za-z0-9_-]{8,128}$/.test(g[k])) e[k] = 'Paste only the token (the content="…" value), not the whole tag.'
  if (g.orgSameAs.some(u => !isHttpsUrl(u))) e.orgSameAs = 'Every profile link must be a full https:// address.'
  if (g.robotsExtra.length > 500 || /[<>]/.test(g.robotsExtra)) e.robotsExtra = 'Keep extra robots lines plain text, under 500 characters.'
  return e
}

export function validateOverride(o: Pick<SeoOverride, 'path' | 'title' | 'description' | 'canonical_path' | 'og_image_url' | 'og_title' | 'og_description'>): Errors {
  const e: Errors = {}
  if (!isPathOnly(o.path)) e.path = 'Not a valid page address.'
  if ((o.title?.length ?? 0) > LIMITS.hardTitle) e.title = `Keep it under ${LIMITS.hardTitle} characters.`
  if ((o.description?.length ?? 0) > LIMITS.hardDescription) e.description = `Keep it under ${LIMITS.hardDescription} characters.`
  if ((o.og_title?.length ?? 0) > LIMITS.hardTitle) e.og_title = `Keep it under ${LIMITS.hardTitle} characters.`
  if ((o.og_description?.length ?? 0) > LIMITS.hardDescription) e.og_description = `Keep it under ${LIMITS.hardDescription} characters.`
  if (o.canonical_path && !isPathOnly(o.canonical_path)) e.canonical_path = 'Use a path on this site such as /learn/sleep (lowercase letters, numbers, - and _).'
  if (o.og_image_url && !isHttpsUrl(o.og_image_url)) e.og_image_url = 'Use a full https:// image address.'
  return e
}

/** Merge a possibly partial / hand-edited settings object over the defaults and coerce types, so bad stored data can never crash a page. */
export function normalizeGlobal(raw: unknown): SeoGlobal {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const s = (k: keyof SeoGlobal) => (typeof r[k] === 'string' ? (r[k] as string) : DEFAULT_GLOBAL[k] as string)
  return {
    siteName: s('siteName'), titleTemplate: s('titleTemplate'), defaultTitle: s('defaultTitle'), defaultDescription: s('defaultDescription'),
    canonicalBase: s('canonicalBase').replace(/\/+$/, ''),
    defaultLang: r.defaultLang === 'ur' ? 'ur' : 'en', locale: s('locale'), ogImageUrl: s('ogImageUrl'), ogImageAlt: s('ogImageAlt'), ogSiteName: s('ogSiteName'),
    twitterCard: r.twitterCard === 'summary_large_image' ? 'summary_large_image' : 'summary', twitterSite: s('twitterSite'),
    allowIndexing: r.allowIndexing === false ? false : true, robotsExtra: s('robotsExtra'),
    orgName: s('orgName'), orgLogoUrl: s('orgLogoUrl'),
    orgSameAs: Array.isArray(r.orgSameAs) ? r.orgSameAs.filter((x): x is string => typeof x === 'string').slice(0, 10) : [],
    googleVerification: s('googleVerification'), bingVerification: s('bingVerification'),
  }
}

/* ------------------------------------------------------------------ resolving metadata ------------------------------------------------------------------ */

export interface PageInput {
  path: string
  /** Page-specific text from the real content (article title and summary, page title...). */
  title?: string | null
  description?: string | null
  type?: 'WebPage' | 'Article' | 'CollectionPage'
  /** True when the page does not exist / is private, forcing noindex. */
  forceNoindex?: boolean
  /** Article dates, only when they come from the content. */
  datePublished?: string | null
  dateModified?: string | null
  /** Breadcrumb trail after "Home", e.g. [{ name: 'Learn', path: '/learn' }]. */
  trail?: { name: string; path: string }[]
  lang?: 'en' | 'ur'
  /** A question page: emits FAQPage structured data from the visible question and answer (never anything that is not on the page). */
  faq?: { question: string; answer: string }
}

export interface PageMeta {
  title: string
  description: string
  canonical: string | null
  robots: string
  indexable: boolean
  lang: 'en' | 'ur'
  locale: string
  og: { title: string; description: string; image: string | null; imageAlt: string; url: string | null; siteName: string; type: 'website' | 'article'; locale: string }
  twitter: { card: string; site: string | null; title: string; description: string; image: string | null }
  jsonLd: object[]
  /** Where each value came from, for the admin preview and health checks. */
  source: { title: 'override' | 'content' | 'default'; description: 'override' | 'content' | 'default' }
}

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()
export const applyTemplate = (tpl: string, title: string, siteName: string) => {
  if (!tpl || !tpl.includes('%s')) return title
  // A title that already ends with the site name would otherwise read "Calming Corner | Calming Corner".
  if (siteName && title.toLowerCase().includes(siteName.toLowerCase())) return title
  return tpl.replace('%s', title)
}
export const absoluteUrl = (base: string, path: string) => (base ? `${base.replace(/\/+$/, '')}${path === '/' ? '/' : path}` : null)

export function resolveMeta(g: SeoGlobal, page: PageInput, override?: SeoOverride | null): PageMeta {
  const lang = page.lang ?? g.defaultLang
  const tr = lang === 'ur' ? override?.translations?.ur : undefined
  const oTitle = clean(tr?.title) || clean(override?.title), oDesc = clean(tr?.description) || clean(override?.description)
  const cTitle = clean(page.title), cDesc = clean(page.description)
  const rawTitle = oTitle || cTitle, description = oDesc || cDesc || clean(g.defaultDescription)
  const title = rawTitle ? applyTemplate(g.titleTemplate, rawTitle, g.siteName) : clean(g.defaultTitle)
  const indexable = g.allowIndexing && !isPrivatePath(page.path) && !page.forceNoindex && !override?.noindex
  const robots = `${indexable ? 'index' : 'noindex'},${override?.nofollow || !indexable ? 'nofollow' : 'follow'}`
  const canonicalPath = override?.canonical_path || page.path
  const canonical = indexable ? absoluteUrl(g.canonicalBase, canonicalPath) : null
  const image = override?.og_image_url || g.ogImageUrl || null
  const ogTitle = clean(override?.og_title) || title, ogDesc = clean(override?.og_description) || description
  const meta: PageMeta = {
    title, description, canonical, robots, indexable, lang, locale: lang === 'ur' ? 'ur_PK' : g.locale,
    og: { title: ogTitle, description: ogDesc, image, imageAlt: image === g.ogImageUrl ? g.ogImageAlt : '', url: canonical, siteName: g.ogSiteName || g.siteName, type: (override?.structured_data_type ?? page.type) === 'Article' ? 'article' : 'website', locale: lang === 'ur' ? 'ur_PK' : g.locale },
    twitter: { card: image ? g.twitterCard : 'summary', site: g.twitterSite || null, title: ogTitle, description: ogDesc, image },
    jsonLd: [],
    source: { title: oTitle ? 'override' : cTitle ? 'content' : 'default', description: oDesc ? 'override' : cDesc ? 'content' : 'default' },
  }
  meta.jsonLd = indexable ? buildJsonLd(g, page, meta, override) : []
  return meta
}

/* ------------------------------------------------------------------ structured data ------------------------------------------------------------------ */

/** Only facts that exist are emitted. No ratings, reviews, addresses, medical credentials or invented authors. */
export function buildJsonLd(g: SeoGlobal, page: PageInput, meta: Pick<PageMeta, 'title' | 'description' | 'canonical' | 'lang'>, override?: SeoOverride | null): object[] {
  const base = g.canonicalBase
  if (!base) return []
  const out: object[] = []
  if (page.path === '/') {
    out.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: g.siteName, url: `${base}/`, inLanguage: g.defaultLang })
    const org: Record<string, unknown> = { '@context': 'https://schema.org', '@type': 'Organization', name: g.orgName || g.siteName, url: `${base}/` }
    if (g.orgLogoUrl) org.logo = g.orgLogoUrl
    if (g.orgSameAs.length) org.sameAs = g.orgSameAs
    out.push(org)
  } else {
    const type = override?.structured_data_type ?? page.type ?? 'WebPage'
    const node: Record<string, unknown> = { '@context': 'https://schema.org', '@type': page.faq ? 'FAQPage' : type, name: meta.title, description: meta.description, inLanguage: meta.lang }
    if (meta.canonical) node.url = meta.canonical
    if (page.faq) node.mainEntity = [{ '@type': 'Question', name: page.faq.question, acceptedAnswer: { '@type': 'Answer', text: page.faq.answer } }]
    if (type === 'Article') {
      node.headline = (page.title ?? meta.title).slice(0, 110)
      if (page.datePublished) node.datePublished = page.datePublished
      if (page.dateModified) node.dateModified = page.dateModified
      node.publisher = { '@type': 'Organization', name: g.orgName || g.siteName }
      if (meta.canonical) node.mainEntityOfPage = meta.canonical
    }
    out.push(node)
    const trail = [{ name: 'Home', path: '/' }, ...(page.trail ?? []), { name: page.title ? clean(page.title) : meta.title, path: page.path }]
    if (trail.length > 1) out.push({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: absoluteUrl(base, t.path) })),
    })
  }
  return out
}

/** JSON for a <script type="application/ld+json"> block. "<" and the two JS line separators are escaped so content can never close the tag. */
export const serializeJsonLd = (data: object | object[]) =>
  JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

export interface JsonLdIssue { type: string; problem: string }
/** Basic structural checks. This is NOT Google's Rich Results test; it catches missing required fields and bad URLs. */
export function validateJsonLd(blocks: object[]): JsonLdIssue[] {
  const issues: JsonLdIssue[] = []
  for (const b of blocks as Record<string, unknown>[]) {
    const t = String(b['@type'] ?? '(none)')
    if (b['@context'] !== 'https://schema.org') issues.push({ type: t, problem: 'Missing or wrong @context.' })
    const need: Record<string, string[]> = { WebSite: ['name', 'url'], Organization: ['name', 'url'], WebPage: ['name', 'url'], CollectionPage: ['name', 'url'], FAQPage: ['name', 'url', 'mainEntity'], Article: ['headline', 'url', 'publisher'], BreadcrumbList: ['itemListElement'] }
    for (const k of need[t] ?? []) if (b[k] == null || b[k] === '') issues.push({ type: t, problem: `Missing "${k}".` })
    for (const k of ['url', 'logo', 'mainEntityOfPage']) if (typeof b[k] === 'string' && !isHttpsUrl(b[k] as string)) issues.push({ type: t, problem: `"${k}" is not an absolute https URL.` })
    if (t === 'BreadcrumbList' && Array.isArray(b.itemListElement)) (b.itemListElement as { item?: unknown }[]).forEach((it, i) => { if (typeof it.item !== 'string' || !isHttpsUrl(it.item)) issues.push({ type: t, problem: `Item ${i + 1} has no absolute URL.` }) })
  }
  return issues
}

/* ------------------------------------------------------------------ head rendering (prerender + preview) ------------------------------------------------------------------ */

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** Static <head> tags for a page. Used at build time so crawlers that do not run JavaScript (social previews, some search engines) still see them. */
export function renderHead(g: SeoGlobal, m: PageMeta): string {
  const t: string[] = []
  const meta = (attr: 'name' | 'property', k: string, v: string | null | undefined) => { if (v) t.push(`<meta ${attr}="${k}" content="${escapeHtml(v)}" data-seo>`) }
  t.push(`<title data-seo>${escapeHtml(m.title)}</title>`)
  meta('name', 'description', m.description)
  meta('name', 'robots', m.robots)
  if (m.canonical) t.push(`<link rel="canonical" href="${escapeHtml(m.canonical)}" data-seo>`)
  meta('property', 'og:site_name', m.og.siteName); meta('property', 'og:type', m.og.type); meta('property', 'og:title', m.og.title)
  meta('property', 'og:description', m.og.description); meta('property', 'og:url', m.og.url); meta('property', 'og:locale', m.og.locale)
  meta('property', 'og:image', m.og.image); meta('property', 'og:image:alt', m.og.image ? m.og.imageAlt : '')
  meta('name', 'twitter:card', m.twitter.card); meta('name', 'twitter:site', m.twitter.site); meta('name', 'twitter:title', m.twitter.title)
  meta('name', 'twitter:description', m.twitter.description); meta('name', 'twitter:image', m.twitter.image)
  meta('name', 'google-site-verification', g.googleVerification); meta('name', 'msvalidate.01', g.bingVerification)
  for (const b of m.jsonLd) t.push(`<script type="application/ld+json" data-seo>${serializeJsonLd(b)}</script>`)
  return t.join('\n    ')
}

/* ------------------------------------------------------------------ sitemap + robots ------------------------------------------------------------------ */

export interface SitemapEntry { path: string; lastmod?: string | null; changefreq?: string; priority?: number }
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
const isoDate = (s: string | null | undefined) => { if (!s) return null; const d = new Date(s); return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10) }

/** Entries that may appear in the sitemap: not private, not noindex, deduplicated, and (when canonicalised elsewhere) listed once under the canonical path. */
export function eligibleEntries(g: SeoGlobal, entries: SitemapEntry[], overrides: SeoOverride[] = []): SitemapEntry[] {
  if (!g.allowIndexing) return []
  const ov = new Map(overrides.map(o => [norm(o.path), o]))
  const seen = new Set<string>(), out: SitemapEntry[] = []
  for (const e of entries) {
    const path = norm(e.path), o = ov.get(path)
    if (!isPathOnly(path) || isPrivatePath(path) || o?.noindex) continue
    const final = o?.canonical_path ? norm(o.canonical_path) : path
    if (isPrivatePath(final) || seen.has(final)) continue
    seen.add(final); out.push({ ...e, path: final })
  }
  return out.sort((a, b) => a.path.localeCompare(b.path))
}

export function sitemapXml(base: string, entries: SitemapEntry[]): string {
  const rows = entries.map(e => {
    const lm = isoDate(e.lastmod)
    return `  <url>\n    <loc>${xml(absoluteUrl(base, e.path)!)}</loc>${lm ? `\n    <lastmod>${lm}</lastmod>` : ''}${e.changefreq ? `\n    <changefreq>${e.changefreq}</changefreq>` : ''}${e.priority != null ? `\n    <priority>${e.priority.toFixed(1)}</priority>` : ''}\n  </url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`
}

export function robotsTxt(g: SeoGlobal, hasSitemap: boolean): string {
  const lines = ['User-agent: *']
  if (!g.allowIndexing) lines.push('Disallow: /')
  else {
    // Disallowing stops crawling; the pages are also noindex (meta + header), so a stray link cannot get them listed with content.
    lines.push('Allow: /')
    for (const p of ['/admin', '/dashboard', '/mood', '/journal', '/safe-plan', '/trusted-contacts', '/referrals', '/saved', '/settings', '/chat', '/report', '/supervisor', '/safeguarding', '/pro', '/sign-in', '/sign-up', '/search', '/volunteer/queue', '/volunteer/apply', '/volunteer/dashboard']) lines.push(`Disallow: ${p}`)
  }
  for (const l of g.robotsExtra.split('\n').map(x => x.trim()).filter(x => /^(Disallow|Allow|Crawl-delay):/i.test(x))) lines.push(l)
  if (hasSitemap && g.canonicalBase && g.allowIndexing) lines.push('', `Sitemap: ${g.canonicalBase}/sitemap.xml`)
  return `${lines.join('\n')}\n`
}

/* ------------------------------------------------------------------ health checks ------------------------------------------------------------------ */

export interface AuditPage { path: string; label: string; kind: 'static' | 'article' | 'policy' | 'exercise' | 'resource' | 'faq' | 'topic' | 'country'; meta: PageMeta; hasOverride: boolean; editPath: string; indexableByDefault: boolean
  /** The page's own text before any override, so an edit can be previewed against it. */
  input: PageInput }
export interface Finding { id: string; severity: 'error' | 'warn' | 'info'; title: string; detail: string; fixLabel?: string; fixTo?: string; paths?: string[]; check: 'automated' | 'manual' | 'unavailable' }

export function auditPages(g: SeoGlobal, pages: AuditPage[]): Finding[] {
  const f: Finding[] = []
  const to = (p: AuditPage) => p.editPath
  const live = pages.filter(p => p.indexableByDefault)

  if (!g.canonicalBase) f.push({ id: 'canon-base', severity: 'error', title: 'Canonical base URL is not set', detail: 'Without it, pages have no canonical URL, the sitemap cannot be generated and structured data is switched off. Set it to your live https address.', fixLabel: 'Open global settings', fixTo: '/admin/seo/global', check: 'automated' })
  if (!g.allowIndexing) f.push({ id: 'indexing-off', severity: 'warn', title: 'Search engines are blocked site-wide', detail: 'Indexing is switched off, so every page is noindex and robots.txt disallows everything. Right for staging, wrong for launch.', fixLabel: 'Open global settings', fixTo: '/admin/seo/global', check: 'automated' })
  if (!g.ogImageUrl) f.push({ id: 'og-default', severity: 'warn', title: 'No default social-sharing image', detail: 'Shared links will show without a preview image. Add a 1200×630 image on an https address.', fixLabel: 'Open global settings', fixTo: '/admin/seo/global', check: 'automated' })

  const noTitle = live.filter(p => p.meta.source.title === 'default' && p.path !== '/')
  if (noTitle.length) f.push({ id: 'no-title', severity: 'error', title: `${noTitle.length} page${noTitle.length > 1 ? 's use' : ' uses'} the site default title`, detail: 'Each page should have its own title.', paths: noTitle.map(p => p.path), fixLabel: 'Edit', fixTo: to(noTitle[0]), check: 'automated' })
  const noDesc = live.filter(p => p.meta.source.description === 'default')
  if (noDesc.length) f.push({ id: 'no-desc', severity: 'warn', title: `${noDesc.length} page${noDesc.length > 1 ? 's use' : ' uses'} the site default description`, detail: 'A description written for the page usually gets a better search snippet.', paths: noDesc.map(p => p.path), fixLabel: 'Edit', fixTo: to(noDesc[0]), check: 'automated' })

  const dupe = (key: 'title' | 'description') => {
    const m = new Map<string, string[]>()
    for (const p of live) { const k = p.meta[key].toLowerCase(); m.set(k, [...(m.get(k) ?? []), p.path]) }
    return [...m.values()].filter(v => v.length > 1)
  }
  for (const key of ['title', 'description'] as const) for (const group of dupe(key)) f.push({ id: `dupe-${key}-${group[0]}`, severity: 'warn', title: `Duplicate ${key} on ${group.length} pages`, detail: group.join(', '), paths: group, fixLabel: 'Edit', fixTo: pages.find(p => p.path === group[0])?.editPath, check: 'automated' })

  const badLen = (key: 'title' | 'description') => live.filter(p => { const n = p.meta[key].length; return n > LIMITS[key].max })
  const longT = badLen('title'), longD = badLen('description')
  if (longT.length) f.push({ id: 'long-title', severity: 'info', title: `${longT.length} title${longT.length > 1 ? 's' : ''} over ${LIMITS.title.max} characters`, detail: 'Search results usually cut long titles. This is guidance, not a rule.', paths: longT.map(p => p.path), fixLabel: 'Edit', fixTo: to(longT[0]), check: 'automated' })
  if (longD.length) f.push({ id: 'long-desc', severity: 'info', title: `${longD.length} description${longD.length > 1 ? 's' : ''} over ${LIMITS.description.max} characters`, detail: 'Search results usually cut long descriptions.', paths: longD.map(p => p.path), fixLabel: 'Edit', fixTo: to(longD[0]), check: 'automated' })

  const wrongNoindex = pages.filter(p => p.indexableByDefault && !p.meta.indexable && g.allowIndexing)
  if (wrongNoindex.length) f.push({ id: 'noindex-public', severity: 'error', title: `${wrongNoindex.length} public page${wrongNoindex.length > 1 ? 's are' : ' is'} marked noindex`, detail: 'These pages will not appear in search or in the sitemap. Make sure that is intended.', paths: wrongNoindex.map(p => p.path), fixLabel: 'Edit', fixTo: to(wrongNoindex[0]), check: 'automated' })

  const noCanon = live.filter(p => p.meta.indexable && !p.meta.canonical)
  if (noCanon.length && g.canonicalBase) f.push({ id: 'no-canon', severity: 'error', title: `${noCanon.length} indexable pages have no canonical URL`, detail: '', paths: noCanon.map(p => p.path), check: 'automated' })

  const jsonIssues = pages.filter(p => p.meta.jsonLd.length).flatMap(p => validateJsonLd(p.meta.jsonLd).map(i => ({ ...i, path: p.path })))
  if (jsonIssues.length) f.push({ id: 'jsonld', severity: 'error', title: `${jsonIssues.length} structured-data problem${jsonIssues.length > 1 ? 's' : ''}`, detail: jsonIssues.slice(0, 5).map(i => `${i.path}: ${i.type}: ${i.problem}`).join(' · '), check: 'automated' })
  return f
}

/** Internal links and image alt text inside Markdown bodies (articles, policy pages). */
export function scanMarkdown(md: string): { links: string[]; imagesWithoutAlt: number } {
  const links: string[] = []; let imagesWithoutAlt = 0
  for (const m of md.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)) {
    if (m[1] === '!' && !m[2].trim()) imagesWithoutAlt++
    if (m[1] !== '!' && m[3].startsWith('/') && !m[3].startsWith('//')) links.push(m[3].split(/[?#]/)[0])
  }
  return { links, imagesWithoutAlt }
}

/** Does this internal path correspond to a real route or to a known published item? */
export function internalLinkExists(path: string, known: Set<string>): boolean {
  const p = norm(path)
  if (known.has(p)) return true
  const fixed = ['/', '/get-help', '/calm', '/calm/rescue', '/calm/breathing/custom', '/learn', '/talk', '/professional-help', '/resources', '/faq', '/about', '/search', '/volunteer', '/volunteer/apply', '/p', '/feeling', '/not-sure', '/sign-in', '/sign-up', '/dashboard', '/mood', '/journal', '/safe-plan', '/trusted-contacts', '/saved', '/settings', '/report', '/pro']
  return fixed.includes(p)
}
