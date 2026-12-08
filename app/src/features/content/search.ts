import type { SearchHit } from '@/services/content'
import type { CalmContent } from '@/features/calm/types'

export const KIND_LABEL: Record<string, string> = {
  article: 'Articles', resource: 'Resources', faq: 'Questions', breathing: 'Breathing exercises', grounding: 'Grounding tools',
  wellbeing: 'Wellbeing tools', professional: 'Professionals', organization: 'Organizations',
}

export function resultLink(h: Pick<SearchHit, 'kind' | 'slug' | 'title'>): string {
  switch (h.kind) {
    case 'article': return h.slug ? `/learn/${encodeURIComponent(h.slug)}` : '/learn'
    case 'breathing': case 'grounding': case 'wellbeing': return h.slug ? `/calm/${h.kind}/${encodeURIComponent(h.slug)}` : '/calm'
    case 'resource': return `/resources?q=${encodeURIComponent(h.title)}`
    case 'faq': return '/faq'
    default: return '/professional-help'
  }
}

/** Calm exercises still on bundled (awaiting review) text are not in the database, so search them locally. */
export function searchCalmFallback(q: string, calm: CalmContent | undefined): SearchHit[] {
  const t = q.trim().toLowerCase()
  if (!calm || t.length < 2) return []
  const out: SearchHit[] = []
  for (const kind of ['breathing', 'grounding', 'wellbeing'] as const) {
    if (calm.source[kind] !== 'fallback') continue
    for (const e of calm[kind] as { id: string; slug: string; title: string; summary: string }[]) {
      if (`${e.title} ${e.summary}`.toLowerCase().includes(t)) out.push({ kind, id: e.id ?? e.slug, slug: e.slug, title: e.title, snippet: e.summary, rank: 0 })
    }
  }
  return out
}

export function groupHits(hits: SearchHit[]): [string, SearchHit[]][] {
  const m = new Map<string, SearchHit[]>()
  for (const h of hits) m.set(h.kind, [...(m.get(h.kind) ?? []), h])
  return [...m.entries()]
}
