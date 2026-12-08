// Pure HTML for the body of the static page copies (build time only). Search engines and link-preview bots that do not run JavaScript
// read this; in a browser the app replaces it the moment it starts. Everything is escaped, links are limited to this site and https.
import { escapeHtml as esc } from './core'
import type { PageBody } from './pages'

const MAIN_LINKS: [string, string][] = [['/', 'Home'], ['/get-help', 'Get help now'], ['/calm', 'Calm Center'], ['/learn', 'Learn'], ['/resources', 'Resources'], ['/faq', 'Questions'], ['/about', 'About']]

const safeHref = (u: string): string | null => {
  const t = u.trim()
  if (/^\/(?!\/)[A-Za-z0-9/_\-.#?=&%]*$/.test(t)) return t
  if (/^https:\/\/[^\s"'<>]+$/.test(t)) return t
  return null
}

/** Inline Markdown to HTML: links (this site or https only), bold, italic, code. Anything else is plain text. */
export function inlineHtml(s: string): string {
  const out: string[] = []; let last = 0
  const fmt = (t: string) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*(?!\s)([^*]+?)\*(?!\*)/g, '$1<em>$2</em>').replace(/`([^`]+)`/g, '<code>$1</code>')
  for (const m of s.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)) {
    out.push(fmt(s.slice(last, m.index))); last = m.index! + m[0].length
    if (m[1] === '!') continue   // images are left out of the crawler copy
    const href = safeHref(m[3])
    out.push(href ? `<a href="${esc(href)}">${fmt(m[2])}</a>` : fmt(m[2]))
  }
  out.push(fmt(s.slice(last)))
  return out.join('')
}

/** Block Markdown (headings, lists, paragraphs, quotes) to HTML. Headings start at h2 because the page title is the h1. */
export function markdownHtml(md: string, maxChars = 60000): string {
  const out: string[] = []; let para: string[] = []; let list: { tag: 'ul' | 'ol'; items: string[] } | null = null; let fence = false
  const flushPara = () => { if (para.length) out.push(`<p>${inlineHtml(para.join(' '))}</p>`); para = [] }
  const flushList = () => { if (list) out.push(`<${list.tag}>${list.items.map(i => `<li>${inlineHtml(i)}</li>`).join('')}</${list.tag}>`); list = null }
  for (const raw of md.replace(/\r/g, '').split('\n')) {
    if (/^\s*(```|~~~)/.test(raw)) { flushPara(); flushList(); fence = !fence; continue }
    const line = fence ? raw : raw.replace(/^\s*>\s?/, '')
    const h = !fence && /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line), li = !fence && /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(line)
    if (h) { flushPara(); flushList(); const n = Math.min(h[1].length + 1, 4); out.push(`<h${n}>${inlineHtml(h[2])}</h${n}>`) }
    else if (li) { flushPara(); const tag = /\d/.test(li[1]) ? 'ol' : 'ul'; if (list && list.tag !== tag) flushList(); (list ??= { tag, items: [] }).items.push(li[2]) }
    else if (!line.trim() || /^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { flushPara(); flushList() }
    else { flushList(); para.push(line.trim()) }
  }
  flushPara(); flushList()
  const html = out.join('\n')
  if (html.length <= maxChars) return html
  return html.slice(0, Math.max(html.lastIndexOf('\n', maxChars), 0))   // blocks are joined by newlines, so this never cuts a tag in half
}

/**
 * The static body for one page. It goes inside <div id="root"> and is replaced when the app starts. A tiny inline style keeps it
 * readable in the instant before the app loads; the page's own styles take over after that.
 */
export function renderBody(b: PageBody, currentPath: string): string {
  const parts: string[] = [`<h1>${esc(b.h1)}</h1>`]
  for (const p of b.paragraphs ?? []) parts.push(`<p>${esc(p)}</p>`)
  if (b.markdown) parts.push(markdownHtml(b.markdown))
  if (b.links?.length) parts.push(`<h2>${esc(b.linksTitle ?? 'Related pages')}</h2>\n<ul>${b.links.map(l => `<li><a href="${esc(l.path)}">${esc(l.text)}</a></li>`).join('')}</ul>`)
  const nav = `<nav aria-label="Main">${MAIN_LINKS.filter(([p]) => p !== currentPath).map(([p, t]) => `<a href="${p}">${esc(t)}</a>`).join(' · ')}</nav>`
  return `<main data-prerender style="max-width:46rem;margin:0 auto;padding:1.5rem;line-height:1.6">${nav}\n${parts.join('\n')}</main>`
}
