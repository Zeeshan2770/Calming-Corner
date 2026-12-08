import { describe, expect, it } from 'vitest'
import {
  DEFAULT_GLOBAL, applyTemplate, auditPages, buildJsonLd, eligibleEntries, internalLinkExists, isPrivatePath, normalizeGlobal, renderHead, resolveMeta,
  robotsTxt, scanMarkdown, serializeJsonLd, sitemapXml, validateGlobal, validateJsonLd, validateOverride, type AuditPage, type SeoGlobal, type SeoOverride,
} from './core'

const G: SeoGlobal = { ...DEFAULT_GLOBAL, canonicalBase: 'https://safehaven.example', ogImageUrl: 'https://safehaven.example/og.png', ogImageAlt: 'Calm night sky' }
const ov = (o: Partial<SeoOverride> & { path: string }): SeoOverride => ({ title: null, description: null, canonical_path: null, noindex: false, nofollow: false, og_title: null, og_description: null, og_image_url: null, structured_data_type: null, translations: {}, ...o })

describe('validateGlobal', () => {
  it('accepts the defaults plus a base URL', () => expect(validateGlobal(G)).toEqual({}))
  it('rejects a template without %s, a non-https base, and a pasted full verification tag', () => {
    const e = validateGlobal({ ...G, titleTemplate: 'no placeholder', canonicalBase: 'http://x.example', googleVerification: '<meta name="google-site-verification" content="abc">' })
    expect(e.titleTemplate).toBeTruthy(); expect(e.canonicalBase).toBeTruthy(); expect(e.googleVerification).toBeTruthy()
  })
  it('requires alt text when a social image is set', () => expect(validateGlobal({ ...G, ogImageAlt: '' }).ogImageAlt).toBeTruthy())
  it('rejects base URLs with a query or fragment', () => { expect(validateGlobal({ ...G, canonicalBase: 'https://a.example/?x=1' }).canonicalBase).toBeTruthy() })
})
describe('validateOverride', () => {
  it('rejects javascript: images and upper-case canonical paths', () => {
    const e = validateOverride({ path: '/faq', title: null, description: null, canonical_path: '/Faq', og_image_url: 'javascript:alert(1)', og_title: null, og_description: null })
    expect(e.canonical_path).toBeTruthy(); expect(e.og_image_url).toBeTruthy()
  })
})
describe('normalizeGlobal', () => {
  it('survives junk stored data', () => {
    expect(normalizeGlobal(null)).toEqual(DEFAULT_GLOBAL)
    const n = normalizeGlobal({ canonicalBase: 'https://a.example///', orgSameAs: ['https://x.example', 5], allowIndexing: 'no', siteName: 7 })
    expect(n.canonicalBase).toBe('https://a.example'); expect(n.orgSameAs).toEqual(['https://x.example']); expect(n.siteName).toBe('Calming Corner')
  })
})
describe('applyTemplate', () => {
  it('does not repeat the site name', () => { expect(applyTemplate('%s | Calming Corner', 'About Calming Corner', 'Calming Corner')).toBe('About Calming Corner'); expect(applyTemplate('%s | Calming Corner', 'Get help now', 'Calming Corner')).toBe('Get help now | Calming Corner') })
})
describe('resolveMeta', () => {
  it('uses content, then defaults; override wins', () => {
    const a = resolveMeta(G, { path: '/learn/sleep', title: 'Sleep and exams', description: 'Tips.' })
    expect(a.title).toBe('Sleep and exams | Calming Corner'); expect(a.source.title).toBe('content'); expect(a.canonical).toBe('https://safehaven.example/learn/sleep')
    const b = resolveMeta(G, { path: '/learn/sleep', title: 'Sleep and exams' }, ov({ path: '/learn/sleep', title: 'Better sleep', description: 'Custom description for the page that is long enough to count.' }))
    expect(b.title).toBe('Better sleep | Calming Corner'); expect(b.source.title).toBe('override'); expect(b.source.description).toBe('override')
    expect(resolveMeta(G, { path: '/zzz' }).description).toBe(G.defaultDescription)
  })
  it('private routes are noindex, nofollow, have no canonical and no structured data', () => {
    for (const p of ['/admin', '/admin/seo', '/dashboard', '/journal/abc', '/sign-in', '/chat/1', '/professional-help/p/9']) {
      const m = resolveMeta(G, { path: p, title: 'X' }); expect(m.robots).toBe('noindex,nofollow'); expect(m.canonical).toBeNull(); expect(m.jsonLd).toEqual([])
    }
  })
  it('site-wide indexing switch and per-page noindex are honoured', () => {
    expect(resolveMeta({ ...G, allowIndexing: false }, { path: '/' }).robots).toBe('noindex,nofollow')
    expect(resolveMeta(G, { path: '/faq' }, ov({ path: '/faq', noindex: true })).indexable).toBe(false)
    expect(resolveMeta(G, { path: '/faq' }, ov({ path: '/faq', nofollow: true })).robots).toBe('index,nofollow')
  })
  it('canonical override is used', () => expect(resolveMeta(G, { path: '/a' }, ov({ path: '/a', canonical_path: '/b' })).canonical).toBe('https://safehaven.example/b'))
  it('Urdu translation is used only for Urdu', () => {
    const o = ov({ path: '/faq', title: 'FAQ in English', translations: { ur: { title: 'اکثر پوچھے گئے سوالات' } } })
    expect(resolveMeta(G, { path: '/faq', lang: 'ur' }, o).title).toContain('اکثر'); expect(resolveMeta(G, { path: '/faq', lang: 'en' }, o).title).toContain('FAQ in English')
    expect(resolveMeta(G, { path: '/faq', lang: 'ur' }, o).locale).toBe('ur_PK')
  })
  it('twitter card falls back to summary without an image', () => expect(resolveMeta({ ...G, ogImageUrl: '', twitterCard: 'summary_large_image' }, { path: '/' }).twitter.card).toBe('summary'))
})
describe('structured data', () => {
  it('home gets WebSite + Organization, and only real fields', () => {
    const m = resolveMeta(G, { path: '/' }); const types = m.jsonLd.map(b => (b as { '@type': string })['@type'])
    expect(types).toEqual(['WebSite', 'Organization']); expect(JSON.stringify(m.jsonLd)).not.toMatch(/aggregateRating|review|address|telephone|author/i)
    expect(validateJsonLd(m.jsonLd)).toEqual([])
  })
  it('article gets Article + BreadcrumbList with absolute URLs and no invented author', () => {
    const m = resolveMeta(G, { path: '/learn/sleep', title: 'Sleep', description: 'd', type: 'Article', datePublished: '2026-10-01', trail: [{ name: 'Learn', path: '/learn' }] })
    expect(m.jsonLd).toHaveLength(2); const art = m.jsonLd[0] as Record<string, unknown>; expect(art.author).toBeUndefined(); expect(art.datePublished).toBe('2026-10-01')
    const bc = m.jsonLd[1] as { itemListElement: { item: string; position: number }[] }; expect(bc.itemListElement.map(i => i.item)).toEqual(['https://safehaven.example/', 'https://safehaven.example/learn', 'https://safehaven.example/learn/sleep'])
    expect(validateJsonLd(m.jsonLd)).toEqual([])
  })
  it('emits nothing without a canonical base (no relative or guessed URLs)', () => expect(buildJsonLd({ ...G, canonicalBase: '' }, { path: '/' }, { title: 't', description: 'd', canonical: null, lang: 'en' })).toEqual([]))
  it('serializer cannot be broken out of a script tag', () => {
    const s = serializeJsonLd({ name: '</script><script>alert(1)</script> ' }); expect(s).not.toContain('</script>'); expect(s).not.toContain('<'); expect(JSON.parse(s).name).toContain('</script>')
  })
  it('validator flags missing fields and relative URLs', () => {
    expect(validateJsonLd([{ '@context': 'https://schema.org', '@type': 'Organization', name: 'x', url: '/rel' }]).length).toBeGreaterThan(0)
    expect(validateJsonLd([{ '@type': 'WebSite' }]).length).toBeGreaterThan(1)
  })
})
describe('renderHead', () => {
  it('escapes hostile text in every tag', () => {
    const m = resolveMeta(G, { path: '/learn/x', title: 'A "quoted" <b>title</b>', description: 'x" onload="alert(1)' })
    const h = renderHead(G, m); expect(h).not.toContain('<b>'); expect(h).not.toMatch(/content="[^"]*"[^>]*onload=/); expect(h).toContain('rel="canonical"'); expect(h).toContain('og:title')
  })
  it('includes verification tags only when configured, and noindex pages have no canonical', () => {
    expect(renderHead(G, resolveMeta(G, { path: '/' }))).not.toContain('google-site-verification')
    const g2 = { ...G, googleVerification: 'abcdefgh1234', bingVerification: 'BING12345678' }
    const h = renderHead(g2, resolveMeta(g2, { path: '/' })); expect(h).toContain('google-site-verification'); expect(h).toContain('msvalidate.01')
    expect(renderHead(G, resolveMeta(G, { path: '/dashboard' }))).not.toContain('canonical')
  })
})
describe('sitemap and robots', () => {
  const entries = [{ path: '/' }, { path: '/learn/a', lastmod: '2026-10-01T10:00:00Z' }, { path: '/learn/a' }, { path: '/admin' }, { path: '/dashboard' }, { path: '/learn/b' }, { path: '/learn/c' }, { path: '/search' }, { path: '/professional-help/p/1' }, { path: '/faq/' }]
  it('excludes private + noindex paths, de-duplicates, honours canonical, and sorts', () => {
    const out = eligibleEntries(G, entries, [ov({ path: '/learn/b', noindex: true }), ov({ path: '/learn/c', canonical_path: '/learn/a' })])
    expect(out.map(e => e.path)).toEqual(['/', '/faq', '/learn/a'])
  })
  it('is empty when indexing is off', () => expect(eligibleEntries({ ...G, allowIndexing: false }, entries)).toEqual([]))
  it('produces valid, escaped, absolute XML', () => {
    const x = sitemapXml('https://safehaven.example', [{ path: '/learn/a&b', lastmod: '2026-10-01T10:00:00Z' }, { path: '/', changefreq: 'weekly', priority: 1 }])
    expect(x.startsWith('<?xml')).toBe(true); expect(x).toContain('<loc>https://safehaven.example/learn/a&amp;b</loc>'); expect(x).toContain('<lastmod>2026-10-01</lastmod>'); expect(x).toContain('<priority>1.0</priority>')
  })
  it('robots.txt blocks private areas, lists the sitemap, and ignores unsafe extra lines', () => {
    const r = robotsTxt({ ...G, robotsExtra: 'Disallow: /tmp\n<script>\nCrawl-delay: 5' }, true)
    expect(r).toContain('Disallow: /admin'); expect(r).toContain('Disallow: /dashboard'); expect(r).toContain('Sitemap: https://safehaven.example/sitemap.xml'); expect(r).toContain('Disallow: /tmp'); expect(r).not.toContain('<script>')
    expect(r).not.toMatch(/Disallow: \/learn|Disallow: \/get-help|Disallow: \/$/m)
    expect(robotsTxt({ ...G, allowIndexing: false }, true)).toContain('Disallow: /'); expect(robotsTxt({ ...G, allowIndexing: false }, true)).not.toContain('Sitemap')
  })
  it('isPrivatePath', () => { expect(isPrivatePath('/admin/seo')).toBe(true); expect(isPrivatePath('/administrators')).toBe(false); expect(isPrivatePath('/learn')).toBe(false) })
})
describe('health audit', () => {
  const page = (path: string, p: Partial<AuditPage> = {}, o?: SeoOverride): AuditPage => ({ path, label: path, kind: 'static', meta: resolveMeta(G, { path, title: path.slice(1) || 'Home page title' }, o), hasOverride: !!o, editPath: `/admin/seo/pages?path=${path}`, indexableByDefault: true, input: { path }, ...p })
  it('flags missing base URL, duplicates and wrongly-noindexed pages, and is quiet when healthy', () => {
    expect(auditPages({ ...G, canonicalBase: '' }, [page('/faq')]).some(f => f.id === 'canon-base')).toBe(true)
    const dupes = auditPages(G, [page('/a', {}, ov({ path: '/a', title: 'Same title here', description: 'Same description' })), page('/b', {}, ov({ path: '/b', title: 'Same title here', description: 'Other description' }))])
    expect(dupes.some(f => f.id.startsWith('dupe-title'))).toBe(true)
    expect(auditPages(G, [page('/faq', {}, ov({ path: '/faq', noindex: true }))]).some(f => f.id === 'noindex-public')).toBe(true)
    const healthy = auditPages(G, [page('/a', {}, ov({ path: '/a', title: 'Unique title one', description: 'A unique description for page a.' })), page('/b', {}, ov({ path: '/b', title: 'Unique title two', description: 'A unique description for page b.' }))])
    expect(healthy.filter(f => f.severity === 'error')).toEqual([])
  })
})
describe('markdown scan', () => {
  it('finds internal links and images without alt text', () => {
    const r = scanMarkdown('See [help](/get-help#x) and [ext](https://a.example) and [proto](//evil.example) ![](/a.png) ![ok](/b.png)')
    expect(r.links).toEqual(['/get-help']); expect(r.imagesWithoutAlt).toBe(1)
  })
  it('checks link targets', () => { const known = new Set(['/learn/sleep']); expect(internalLinkExists('/learn/sleep/', known)).toBe(true); expect(internalLinkExists('/get-help', known)).toBe(true); expect(internalLinkExists('/learn/gone', known)).toBe(false) })
})
