// The single list of public, indexable pages and the address of each one.
//
// Pure (no React, no browser APIs, no path aliases): used by the build plugin (sitemap + static pages), by the admin SEO screens,
// by the app's own routes (so a link in the app and a line in the sitemap can never disagree) and by the unit tests.
//
// Every piece of published content gets its own address:
//   /learn/<article>            one per article            (slug column)
//   /learn/topic/<topic>        one per article topic that has published articles
//   /resources/<resource>       one per published resource (address derived from the title, see slugs.ts)
//   /resources/topic/<topic>    one per resource topic that has published resources
//   /faq/<question>             one per published FAQ      (address derived from the question)
//   /get-help/<country>         one per country that has published help numbers
//   /calm/<kind>/<exercise>     one per published calm tool
//   /p/<policy>                 one per published policy page
// Drafts and in-review rows are never passed in here, so they can never get an address.
import { COUNTRIES } from '../../config/site'
import { STATIC_ROUTES, type PageInput, type SitemapEntry } from './core'
import { assignSlugs, isSafeSlug } from './slugs'

/* ------------------------------------------------------------------ addresses ------------------------------------------------------------------ */

export const PATHS = {
  article: (slug: string) => `/learn/${slug}`,
  articleTopic: (slug: string) => `/learn/topic/${slug}`,
  resource: (slug: string) => `/resources/${slug}`,
  resourceTopic: (slug: string) => `/resources/topic/${slug}`,
  faq: (slug: string) => `/faq/${slug}`,
  country: (slug: string) => `/get-help/${slug}`,
  policy: (slug: string) => `/p/${slug}`,
  exercise: (kind: string, slug: string) => `/calm/${kind}/${slug}`,
} as const

/** The supported countries and their address words, e.g. PK -> "pakistan". */
export const COUNTRY_SLUGS: { code: string; slug: string; name: string }[] = COUNTRIES.map(c => ({ code: c.code, name: c.name, slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') }))
export const countrySlug = (code: string) => COUNTRY_SLUGS.find(c => c.code === code)?.slug ?? null
export const countryFromSlug = (slug: string) => COUNTRY_SLUGS.find(c => c.slug === slug) ?? null

/* ------------------------------------------------------------------ input shapes (the columns the public key can read) ------------------------------------------------------------------ */

export interface CategoryRow { id: string; slug: string; name: string }
export interface ArticleRow { slug: string; title: string; summary: string; body?: string | null; updated_at?: string | null; published_at?: string | null; language?: string; category_id?: string | null }
export interface PolicyRow { slug: string; title: string; body_md?: string | null; updated_at?: string | null }
export interface ExerciseRow { kind: string; slug: string; title: string; summary: string; updated_at?: string | null }
export interface ResourceRow { id: string; title: string; description: string | null; url?: string | null; kind: string; country_code: string | null; languages?: string[] | null; category_id: string | null; updated_at?: string | null }
export interface FaqRow { id: string; question: string; answer: string; category?: string | null; updated_at?: string | null }

export interface ContentSnapshot {
  articles: ArticleRow[]; articleCategories: CategoryRow[]
  resources: ResourceRow[]; resourceCategories: CategoryRow[]
  faqs: FaqRow[]
  /** Country codes that have at least one published help number. */
  countries: string[]
  policies: PolicyRow[]; exercises: ExerciseRow[]
}
export const EMPTY_SNAPSHOT: ContentSnapshot = { articles: [], articleCategories: [], resources: [], resourceCategories: [], faqs: [], countries: [], policies: [], exercises: [] }

/* ------------------------------------------------------------------ slugs for rows without a slug column ------------------------------------------------------------------ */

export function resourceSlugs(rows: Pick<ResourceRow, 'id' | 'title'>[]): Map<string, string> { return assignSlugs(rows, r => r.title, 'resource') }
export function faqSlugs(rows: Pick<FaqRow, 'id' | 'question'>[]): Map<string, string> { return assignSlugs(rows, r => r.question, 'question') }
export const withResourceSlugs = <T extends Pick<ResourceRow, 'id' | 'title'>>(rows: T[]): (T & { slug: string })[] => { const m = resourceSlugs(rows); return rows.map(r => ({ ...r, slug: m.get(r.id)! })) }
export const withFaqSlugs = <T extends Pick<FaqRow, 'id' | 'question'>>(rows: T[]): (T & { slug: string })[] => { const m = faqSlugs(rows); return rows.map(r => ({ ...r, slug: m.get(r.id)! })) }

/* ------------------------------------------------------------------ text helpers ------------------------------------------------------------------ */

const squash = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()
/** Shortens to a search-result-sized snippet at a word boundary. */
export function clip(s: string | null | undefined, max = 158): string {
  const t = squash(s)
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1), at = cut.lastIndexOf(' ')
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`
}
/** Strips the light Markdown used in article bodies down to plain words (for descriptions). */
export const plainText = (md: string | null | undefined) => squash((md ?? '').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#>*_`~|]/g, ' '))

const KIND_NOUN: Record<string, string> = { website: 'website', helpline: 'helpline', app: 'app', book: 'book', video: 'video', organization: 'organization', other: 'resource' }
export const resourceKindNoun = (k: string) => KIND_NOUN[k] ?? 'resource'
export const countryName = (code: string | null) => (code ? COUNTRY_SLUGS.find(c => c.code === code)?.name ?? code : null)
/** The page description for a resource: its own text when it has some, otherwise a plain statement of facts that are true of every listed resource. */
export function resourceDescription(r: Pick<ResourceRow, 'title' | 'description' | 'kind' | 'country_code'>): string {
  if (squash(r.description)) return clip(r.description)
  const where = countryName(r.country_code)
  return clip(`${r.title} is a ${resourceKindNoun(r.kind)} ${where ? `for people in ${where}` : 'that anyone can use'}, reviewed by Calming Corner before it was listed.`)
}

/* ------------------------------------------------------------------ planned pages ------------------------------------------------------------------ */

export type PageKind = 'static' | 'article' | 'policy' | 'exercise' | 'resource' | 'faq' | 'topic' | 'country'

/** What a crawler that does not run JavaScript should find in the page body. Plain facts only. */
export interface PageBody {
  h1: string
  /** Short paragraphs of plain text. */
  paragraphs?: string[]
  /** Light Markdown (article and policy text). */
  markdown?: string
  linksTitle?: string
  links?: { text: string; path: string }[]
}

export interface PlannedPage { path: string; kind: PageKind; label: string; entry: SitemapEntry; input: PageInput; body: PageBody }

const MAX_LINKS = 200

export function planContentPages(s: ContentSnapshot): PlannedPage[] {
  const pages: PlannedPage[] = []
  const add = (p: PlannedPage) => pages.push(p)

  const arts = s.articles.filter(a => isSafeSlug(a.slug))
  const pols = s.policies.filter(p => isSafeSlug(p.slug))
  const exs = s.exercises.filter(e => isSafeSlug(e.slug) && ['breathing', 'grounding', 'wellbeing'].includes(e.kind))
  const aCats = s.articleCategories.filter(c => isSafeSlug(c.slug) && arts.some(a => a.category_id === c.id))
  const rSlug = resourceSlugs(s.resources), fSlug = faqSlugs(s.faqs)
  const rCats = s.resourceCategories.filter(c => isSafeSlug(c.slug) && s.resources.some(r => r.category_id === c.id))
  const countries = COUNTRY_SLUGS.filter(c => s.countries.includes(c.code))
  const aCatById = new Map(aCats.map(c => [c.id, c])), rCatById = new Map(rCats.map(c => [c.id, c]))

  // Hub pages list their children, so a crawler that lands on a hub can reach every item (and every item links back to its hub).
  const hubLinks: Record<string, { title: string; links: { text: string; path: string }[] }> = {
    '/learn': { title: 'Articles and topics', links: [...aCats.map(c => ({ text: `Topic: ${c.name}`, path: PATHS.articleTopic(c.slug) })), ...arts.map(a => ({ text: a.title, path: PATHS.article(a.slug) }))] },
    '/resources': { title: 'Resources and topics', links: [...rCats.map(c => ({ text: `Topic: ${c.name}`, path: PATHS.resourceTopic(c.slug) })), ...s.resources.map(r => ({ text: r.title, path: PATHS.resource(rSlug.get(r.id)!) }))] },
    '/faq': { title: 'All questions', links: s.faqs.map(f => ({ text: f.question, path: PATHS.faq(fSlug.get(f.id)!) })) },
    '/get-help': { title: 'Help numbers by country', links: countries.map(c => ({ text: `Help numbers in ${c.name}`, path: PATHS.country(c.slug) })) },
    '/calm': { title: 'Calming tools', links: exs.map(e => ({ text: e.title, path: PATHS.exercise(e.kind, e.slug) })) },
    '/p': { title: 'Policies', links: pols.map(p => ({ text: p.title, path: PATHS.policy(p.slug) })) },
  }

  for (const r of STATIC_ROUTES) {
    const hub = hubLinks[r.path]
    add({ path: r.path, kind: 'static', label: r.title, entry: { path: r.path, changefreq: r.changefreq, priority: r.priority }, input: { path: r.path, title: r.title, description: r.description, type: r.type },
      body: { h1: r.title, paragraphs: [r.description], linksTitle: hub?.title, links: hub?.links.slice(0, MAX_LINKS) } })
  }

  for (const a of arts) {
    const cat = a.category_id ? aCatById.get(a.category_id) : undefined, path = PATHS.article(a.slug)
    add({ path, kind: 'article', label: a.title, entry: { path, lastmod: a.updated_at ?? a.published_at, changefreq: 'monthly', priority: 0.7 },
      input: { path, title: a.title, description: a.summary, type: 'Article', datePublished: a.published_at, dateModified: a.updated_at, lang: a.language === 'ur' ? 'ur' : 'en',
        trail: [{ name: 'Learn', path: '/learn' }, ...(cat ? [{ name: cat.name, path: PATHS.articleTopic(cat.slug) }] : [])] },
      body: { h1: a.title, paragraphs: [a.summary], markdown: a.body ?? undefined, linksTitle: cat ? 'More on this topic' : undefined, links: cat ? [{ text: cat.name, path: PATHS.articleTopic(cat.slug) }] : undefined } })
  }

  for (const p of pols) {
    const path = PATHS.policy(p.slug)
    add({ path, kind: 'policy', label: p.title, entry: { path, lastmod: p.updated_at, changefreq: 'yearly', priority: 0.4 }, input: { path, title: p.title, trail: [{ name: 'Policies', path: '/p' }] },
      body: { h1: p.title, markdown: p.body_md ?? undefined } })
  }

  for (const e of exs) {
    const path = PATHS.exercise(e.kind, e.slug)
    add({ path, kind: 'exercise', label: e.title, entry: { path, lastmod: e.updated_at, changefreq: 'monthly', priority: 0.6 }, input: { path, title: e.title, description: e.summary, trail: [{ name: 'Calm Center', path: '/calm' }] },
      body: { h1: e.title, paragraphs: [e.summary] } })
  }

  for (const c of aCats) {
    const list = arts.filter(a => a.category_id === c.id), path = PATHS.articleTopic(c.slug)
    const newest = list.map(a => a.updated_at ?? a.published_at ?? '').sort().pop() || null
    const desc = clip(`Plain-language Calming Corner articles about ${c.name}, each reviewed before it is published. Start with “${list[0].title}”.`)
    add({ path, kind: 'topic', label: `${c.name}: articles`, entry: { path, lastmod: newest, changefreq: 'weekly', priority: 0.6 },
      input: { path, title: `${c.name}: plain-language articles`, description: desc, type: 'CollectionPage', trail: [{ name: 'Learn', path: '/learn' }] },
      body: { h1: `${c.name}: plain-language articles`, paragraphs: [desc], linksTitle: 'Articles', links: list.map(a => ({ text: a.title, path: PATHS.article(a.slug) })).slice(0, MAX_LINKS) } })
  }

  for (const r of s.resources) {
    const slug = rSlug.get(r.id)!, path = PATHS.resource(slug), cat = r.category_id ? rCatById.get(r.category_id) : undefined
    const noun = resourceKindNoun(r.kind), where = countryName(r.country_code), desc = resourceDescription(r)
    add({ path, kind: 'resource', label: r.title, entry: { path, lastmod: r.updated_at, changefreq: 'monthly', priority: 0.5 },
      input: { path, title: r.title, description: desc, trail: [{ name: 'Resources', path: '/resources' }, ...(cat ? [{ name: cat.name, path: PATHS.resourceTopic(cat.slug) }] : [])] },
      body: { h1: r.title, paragraphs: [r.description ?? desc, `Type: ${noun}. ${where ? `Country: ${where}.` : 'Available worldwide.'}`], linksTitle: 'More resources', links: [{ text: 'All resources', path: '/resources' }, ...(cat ? [{ text: `Topic: ${cat.name}`, path: PATHS.resourceTopic(cat.slug) }] : [])] } })
  }

  for (const c of rCats) {
    const list = s.resources.filter(r => r.category_id === c.id), path = PATHS.resourceTopic(c.slug)
    const newest = list.map(r => r.updated_at ?? '').sort().pop() || null
    const desc = clip(`Reviewed websites, helplines, apps and books in the “${c.name}” topic, checked by Calming Corner before they are listed.`)
    add({ path, kind: 'topic', label: `${c.name}: resources`, entry: { path, lastmod: newest, changefreq: 'weekly', priority: 0.6 },
      input: { path, title: `${c.name}: reviewed resources`, description: desc, type: 'CollectionPage', trail: [{ name: 'Resources', path: '/resources' }] },
      body: { h1: `${c.name}: reviewed resources`, paragraphs: [desc], linksTitle: 'Resources', links: list.map(r => ({ text: r.title, path: PATHS.resource(rSlug.get(r.id)!) })).slice(0, MAX_LINKS) } })
  }

  for (const f of s.faqs) {
    const slug = fSlug.get(f.id)!, path = PATHS.faq(slug)
    const others = s.faqs.filter(o => o.id !== f.id).slice(0, 8)
    add({ path, kind: 'faq', label: f.question, entry: { path, lastmod: f.updated_at, changefreq: 'monthly', priority: 0.5 },
      input: { path, title: clip(f.question, 70), description: clip(f.answer), faq: { question: squash(f.question), answer: squash(f.answer) }, trail: [{ name: 'Questions', path: '/faq' }] },
      body: { h1: f.question, paragraphs: f.answer.split(/\n+/).map(squash).filter(Boolean), linksTitle: 'More questions', links: [{ text: 'All questions', path: '/faq' }, ...others.map(o => ({ text: o.question, path: PATHS.faq(fSlug.get(o.id)!) }))] } })
  }

  // Help numbers themselves are NOT copied into the static page: they can change at any time, and a stale number in a saved copy would be worse
  // than none. The page the person actually uses always loads the live, verified list.
  for (const c of countries) {
    const path = PATHS.country(c.slug)
    const desc = clip(`Emergency and crisis support numbers for ${c.name}, with call, text and website options. Calming Corner is not an emergency service.`)
    add({ path, kind: 'country', label: `Help numbers in ${c.name}`, entry: { path, changefreq: 'monthly', priority: 0.8 },
      input: { path, title: `Helplines and emergency numbers in ${c.name}`, description: desc, type: 'CollectionPage', trail: [{ name: 'Get help now', path: '/get-help' }] },
      body: { h1: `Helplines and emergency numbers in ${c.name}`, paragraphs: [desc, 'If you may be in danger, contact your local emergency services first.'], linksTitle: 'Other countries', links: countries.filter(o => o.code !== c.code).map(o => ({ text: `Help numbers in ${o.name}`, path: PATHS.country(o.slug) })) } })
  }

  return pages
}
