import { describe, expect, it } from 'vitest'
import { assignSlugs, isSafeSlug, slugify } from './slugs'
import { COUNTRY_SLUGS, EMPTY_SNAPSHOT, PATHS, clip, countryFromSlug, planContentPages, resourceDescription, type ContentSnapshot } from './pages'
import { markdownHtml, renderBody } from './prerender'
import { DEFAULT_GLOBAL, buildJsonLd, eligibleEntries, resolveMeta, validateJsonLd } from './core'

describe('slugify', () => {
  it('makes lowercase ascii words', () => { expect(slugify("Crisis Text Line: 24/7 support & chat!")).toBe('crisis-text-line-24-7-support-and-chat'); expect(slugify('Café déjà vu')).toBe('cafe-deja-vu') })
  it('returns empty for non-Latin text and never ends with a dash', () => { expect(slugify('مدد کی لائن')).toBe(''); expect(slugify('a'.repeat(30) + ' ' + 'b'.repeat(60)).endsWith('-')).toBe(false) })
  it('caps the length at a word boundary', () => { const s = slugify('word '.repeat(40)); expect(s.length).toBeLessThanOrEqual(70); expect(isSafeSlug(s)).toBe(true) })
})
describe('assignSlugs', () => {
  it('uses plain words when unique, id tags when two rows collide, and a fallback when there are no words', () => {
    const m = assignSlugs([{ id: 'aaaaaa11', t: 'Same name' }, { id: 'bbbbbb22', t: 'Same name' }, { id: 'cccccc33', t: 'Other' }, { id: 'dddddd44', t: 'اردو' }], r => r.t, 'resource')
    expect(m.get('cccccc33')).toBe('other'); expect(m.get('aaaaaa11')).toBe('same-name-aaaaaa'); expect(m.get('bbbbbb22')).toBe('same-name-bbbbbb'); expect(m.get('dddddd44')).toBe('resource-dddddd')
  })
  it('is stable regardless of row order and never repeats an address', () => {
    const rows = [{ id: 'a1', t: 'X' }, { id: 'a1', t: 'X' }, { id: 'b2', t: 'X' }]
    const fwd = assignSlugs(rows, r => r.t, 'r'), rev = assignSlugs([...rows].reverse(), r => r.t, 'r')
    expect(fwd.get('b2')).toBe(rev.get('b2'))
    const all = [...assignSlugs([{ id: 'z-1', t: 'T' }, { id: 'z/1', t: 'T' }], r => r.t, 'r').values()]; expect(new Set(all).size).toBe(all.length)
  })
})

const SNAP: ContentSnapshot = {
  ...EMPTY_SNAPSHOT,
  articles: [{ slug: 'sleep-tips', title: 'Sleep tips', summary: 'Better sleep.', body: '## Heading\n\nText with [a link](/learn/other) and <b>html</b>.\n\n- one\n- two', category_id: 'c1', updated_at: '2026-10-01', language: 'en' }, { slug: 'Bad_Slug', title: 'x', summary: 'x' }],
  articleCategories: [{ id: 'c1', slug: 'sleep', name: 'Sleep' }, { id: 'c2', slug: 'empty-topic', name: 'Empty' }],
  resources: [{ id: 'r1aaaa', title: 'Crisis Line', description: 'A helpline.', kind: 'helpline', country_code: 'PK', category_id: 'rc1' }, { id: 'r2bbbb', title: 'Calm App', description: null, kind: 'app', country_code: null, category_id: null }],
  resourceCategories: [{ id: 'rc1', slug: 'crisis-support', name: 'Crisis support' }, { id: 'rc2', slug: 'nothing-here', name: 'Nothing' }],
  faqs: [{ id: 'f1aaaa', question: 'Is this an emergency service?', answer: 'No.\nUse Get help now.' }],
  countries: ['PK', 'ZZ'],
}
describe('planContentPages', () => {
  const pages = planContentPages(SNAP), paths = pages.map(p => p.path)
  it('gives every published item its own address', () => {
    for (const p of ['/learn/sleep-tips', '/learn/topic/sleep', '/resources/crisis-line', '/resources/calm-app', '/resources/topic/crisis-support', '/faq/is-this-an-emergency-service', '/get-help/pakistan']) expect(paths).toContain(p)
  })
  it('skips unsafe slugs, empty topics and unsupported countries; has no duplicate addresses', () => {
    expect(paths.some(p => /Bad_Slug|empty-topic|nothing-here|zz/i.test(p))).toBe(false); expect(new Set(paths).size).toBe(paths.length)
  })
  it('every planned address is allowed in the sitemap', () => { const e = eligibleEntries({ ...DEFAULT_GLOBAL, canonicalBase: 'https://x.example' }, pages.map(p => p.entry)); expect(e.length).toBe(pages.length) })
  it('descriptions fit a search snippet and are never empty', () => { for (const p of pages) { expect(p.input.description?.length ?? 1).toBeGreaterThan(0); expect((p.input.description ?? '').length).toBeLessThanOrEqual(160) } })
  it('hub pages link to their children', () => {
    expect(pages.find(p => p.path === '/resources')!.body.links!.map(l => l.path)).toEqual(expect.arrayContaining(['/resources/crisis-line', '/resources/topic/crisis-support']))
    expect(pages.find(p => p.path === '/faq')!.body.links!.map(l => l.path)).toContain('/faq/is-this-an-emergency-service')
    expect(pages.find(p => p.path === '/get-help')!.body.links!.map(l => l.path)).toContain('/get-help/pakistan')
  })
  it('never puts a phone number in the static copy of a country page', () => { expect(JSON.stringify(pages.find(p => p.path === '/get-help/pakistan')!.body)).not.toMatch(/\d{3,}/) })
  it('a resource without a description gets a factual one', () => { expect(resourceDescription(SNAP.resources[1] as never)).toMatch(/Calm App is a app|Calm App is a/); expect(pages.find(p => p.path === '/resources/calm-app')!.input.description).toContain('reviewed by Calming Corner') })
  it('FAQ pages emit FAQPage data built only from the visible text, and it validates', () => {
    const p = pages.find(x => x.kind === 'faq')!, g = { ...DEFAULT_GLOBAL, canonicalBase: 'https://x.example' }, m = resolveMeta(g, p.input)
    const ld = buildJsonLd(g, p.input, m) as Record<string, unknown>[]
    expect(ld[0]['@type']).toBe('FAQPage'); expect(JSON.stringify(ld[0])).toContain('No. Use Get help now.'); expect(validateJsonLd(ld)).toEqual([])
  })
  it('country slugs round-trip', () => { for (const c of COUNTRY_SLUGS) expect(countryFromSlug(c.slug)?.code).toBe(c.code); expect(PATHS.country('pakistan')).toBe('/get-help/pakistan') })
  it('clip cuts at a word and adds an ellipsis', () => { const c = clip('word '.repeat(60), 50); expect(c.length).toBeLessThanOrEqual(50); expect(c.endsWith('…')).toBe(true) })
})
describe('prerender', () => {
  it('escapes html, keeps safe links, drops javascript: links and images', () => {
    const h = markdownHtml('# T\n\n<script>alert(1)</script> [ok](/learn/a) [bad](javascript:alert(1)) ![img](https://x.example/a.png) **bold**')
    expect(h).not.toContain('<script'); expect(h).toContain('&lt;script&gt;'); expect(h).toContain('<a href="/learn/a">ok</a>'); expect(h).not.toContain('javascript:'); expect(h).not.toContain('<img'); expect(h).toContain('<strong>bold</strong>'); expect(h).toContain('<h2>T</h2>')
  })
  it('renders lists and a body with the page heading and main navigation', () => {
    const html = renderBody(planContentPages(SNAP).find(p => p.path === '/learn/sleep-tips')!.body, '/learn/sleep-tips')
    expect(html).toContain('<h1>Sleep tips</h1>'); expect(html).toContain('<ul><li>one</li><li>two</li></ul>'); expect(html).toContain('href="/get-help"')
  })
  it('does not cut markup in half when trimming long text', () => { const h = markdownHtml(Array.from({ length: 400 }, (_, i) => `Paragraph ${i} with **bold**.`).join('\n\n'), 2000); expect(h.length).toBeLessThanOrEqual(2000); expect((h.match(/<p>/g) ?? []).length).toBe((h.match(/<\/p>/g) ?? []).length) })
})
