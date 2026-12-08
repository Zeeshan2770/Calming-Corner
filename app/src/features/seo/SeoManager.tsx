import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useI18n } from '@/i18n'
import { DEFAULT_GLOBAL, STATIC_ROUTES, resolveMeta, serializeJsonLd, isPrivatePath, type PageInput, type PageMeta, type SeoGlobal } from './core'
import { useSeoOverride, useSeoSettings } from './hooks'

type Content = Omit<PageInput, 'path'> | null
const Ctx = createContext<(c: Content) => void>(() => {})

/** Pages whose metadata comes from their own content (an article, a policy page, an exercise) call this. Cleared automatically on unmount. */
export function usePageSeo(c: Content) {
  const set = useContext(Ctx)
  const key = c ? JSON.stringify(c) : ''
  useEffect(() => { set(c); return () => set(null) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Updates one tag in place, creating or removing it as needed. Tags written at build time carry data-seo, so they are replaced, never duplicated. */
function setTag(sel: string, create: () => HTMLElement, attr: string, value: string | null | undefined) {
  let el = document.head.querySelector<HTMLElement>(sel)
  if (!value) { el?.remove(); return }
  if (!el) { el = create(); document.head.appendChild(el) }
  el.setAttribute(attr, value); el.dataset.seo = ''
}
const meta = (attr: 'name' | 'property', key: string, v: string | null | undefined) =>
  setTag(`meta[${attr}="${key}"]`, () => { const m = document.createElement('meta'); m.setAttribute(attr, key); return m }, 'content', v)

export function applyHead(g: SeoGlobal, m: PageMeta, opts: { neutralTitle: boolean }) {
  if (!opts.neutralTitle) document.title = m.title
  meta('name', 'description', m.description); meta('name', 'robots', m.robots)
  setTag('link[rel="canonical"]', () => { const l = document.createElement('link'); l.rel = 'canonical'; return l }, 'href', m.canonical)
  meta('property', 'og:site_name', m.og.siteName); meta('property', 'og:type', m.og.type); meta('property', 'og:title', m.og.title); meta('property', 'og:description', m.og.description)
  meta('property', 'og:url', m.og.url); meta('property', 'og:locale', m.og.locale); meta('property', 'og:image', m.og.image); meta('property', 'og:image:alt', m.og.image ? m.og.imageAlt : null)
  meta('name', 'twitter:card', m.twitter.card); meta('name', 'twitter:site', m.twitter.site); meta('name', 'twitter:title', m.twitter.title)
  meta('name', 'twitter:description', m.twitter.description); meta('name', 'twitter:image', m.twitter.image)
  meta('name', 'google-site-verification', g.googleVerification); meta('name', 'msvalidate.01', g.bingVerification)
  // Structured data: exactly one managed block. Anything written at build time or by the previous page is removed first.
  document.head.querySelectorAll('script[type="application/ld+json"][data-seo]').forEach(n => n.remove())
  if (m.jsonLd.length) {
    const s = document.createElement('script'); s.type = 'application/ld+json'; s.dataset.seo = ''
    s.textContent = serializeJsonLd(m.jsonLd.length === 1 ? m.jsonLd[0] : m.jsonLd); document.head.appendChild(s)
  }
}

/** Resolves and applies the head for the current route. Renders nothing. */
function Applier({ content, neutralTitle }: { content: Content; neutralTitle: boolean }) {
  const { pathname } = useLocation(); const { lang } = useI18n()
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const settings = useSeoSettings(); const g = settings.data ?? DEFAULT_GLOBAL
  const priv = isPrivatePath(path)
  const ov = useSeoOverride(path, !priv)
  const st = STATIC_ROUTES.find(r => r.path === path)
  const resolved = useMemo(() => resolveMeta(g, { path, title: st?.title, description: st?.description, type: st?.type, ...content, lang: content?.lang ?? lang }, priv ? null : ov.data), [g, path, st, content, lang, priv, ov.data])
  useEffect(() => { applyHead(g, resolved, { neutralTitle }) }, [g, resolved, neutralTitle])
  return null
}

export function SeoProvider({ children, neutralTitle }: { children: ReactNode; neutralTitle: boolean }) {
  const [content, setContent] = useState<Content>(null)
  return <Ctx.Provider value={setContent}><Applier content={content} neutralTitle={neutralTitle} />{children}</Ctx.Provider>
}
