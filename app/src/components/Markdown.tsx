import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

/**
 * Tiny, SAFE markdown subset: ## / ### headings, "- " lists, paragraphs, **bold**, [text](link).
 * Everything is rendered as React text nodes: raw HTML is never interpreted, so content cannot inject scripts.
 * Links are limited to https:, mailto: and internal "/paths"; anything else is shown as plain text.
 */
export type Block =
  | { t: 'h2' | 'h3' | 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] }

export function parseMarkdown(src: string): Block[] {
  const blocks: Block[] = []; let para: string[] = []; let list: string[] | null = null; let olist: string[] | null = null
  const flushPara = () => { if (para.length) { blocks.push({ t: 'p', text: para.join(' ') }); para = [] } }
  const flushList = () => { if (list) { blocks.push({ t: 'ul', items: list }); list = null }; if (olist) { blocks.push({ t: 'ol', items: olist }); olist = null } }
  for (const raw of src.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim()
    if (!line) { flushPara(); flushList(); continue }
    if (line.startsWith('### ')) { flushPara(); flushList(); blocks.push({ t: 'h3', text: line.slice(4) }); continue }
    if (line.startsWith('## ')) { flushPara(); flushList(); blocks.push({ t: 'h2', text: line.slice(3) }); continue }
    if (line.startsWith('- ')) { flushPara(); if (olist) flushList(); (list ??= []).push(line.slice(2)); continue }
    const om = /^\d{1,3}\.\s+(.+)$/.exec(line)
    if (om) { flushPara(); if (list) flushList(); (olist ??= []).push(om[1]); continue }
    flushList(); para.push(line)
  }
  flushPara(); flushList()
  return blocks
}

export type SafeHref = { kind: 'internal' | 'external' | 'mail'; href: string } | null
export function safeHref(href: string): SafeHref {
  const h = href.trim()
  if (/^\/(?!\/)[\w\-./?=&#%]*$/.test(h)) return { kind: 'internal', href: h }
  if (/^https:\/\/[^\s<>"']+$/i.test(h)) return { kind: 'external', href: h }
  if (/^mailto:[^\s<>"']+$/i.test(h)) return { kind: 'mail', href: h }
  return null
}

const TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g
const linkCls = 'underline text-accent'

function inline(text: string): ReactNode[] {
  return text.split(TOKEN).filter(Boolean).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (m) {
      const h = safeHref(m[2])
      if (!h) return <Fragment key={i}>{m[1]}</Fragment>
      return h.kind === 'internal'
        ? <Link viewTransition key={i} to={h.href} className={linkCls}>{m[1]}</Link>
        : <a key={i} href={h.href} className={linkCls} rel="noopener noreferrer" {...(h.kind === 'external' ? { target: '_blank' } : {})}>{m[1]}</a>
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export default function Markdown({ source }: { source: string }) {
  return (
    <div className="space-y-4 leading-relaxed">
      {parseMarkdown(source).map((b, i) => b.t === 'h2' ? <h2 key={i} className="text-2xl font-semibold pt-2">{inline(b.text)}</h2>
        : b.t === 'h3' ? <h3 key={i} className="text-xl font-semibold pt-1">{inline(b.text)}</h3>
        : b.t === 'ul' ? <ul key={i} className="list-disc ps-6 space-y-1.5">{b.items.map((it, k) => <li key={k}>{inline(it)}</li>)}</ul>
        : b.t === 'ol' ? <ol key={i} className="list-decimal ps-6 space-y-1.5">{b.items.map((it, k) => <li key={k}>{inline(it)}</li>)}</ol>
        : <p key={i}>{inline(b.text)}</p>)}
    </div>
  )
}
