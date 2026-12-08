import { Card } from '@/components/ui'
import type { PageMeta } from './core'

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)
const host = (u: string | null) => { try { return u ? new URL(u).host : 'your-site.example' } catch { return 'your-site.example' } }

/** Approximation of a search result. Search engines choose their own snippets, so this is a guide, not a promise. */
export function SearchPreview({ meta }: { meta: PageMeta }) {
  return (
    <figure className="space-y-1" aria-label="Search result preview">
      <figcaption className="text-sm font-medium">Search result preview</figcaption>
      <div className="rounded-xl border border-line bg-bg p-4" dir={meta.lang === 'ur' ? 'rtl' : 'ltr'}>
        <p className="truncate text-xs text-muted" dir="ltr">{meta.canonical ?? 'Set a canonical base URL to see the address'}</p>
        <p className="text-lg leading-snug text-accent">{cut(meta.title, 62)}</p>
        <p className="text-sm text-muted">{cut(meta.description, 165)}</p>
      </div>
      <p className="text-xs text-muted">Approximate. Titles over about 60 characters and descriptions over about 160 are usually shortened.</p>
    </figure>
  )
}

export function SocialPreview({ meta }: { meta: PageMeta }) {
  return (
    <figure className="space-y-1" aria-label="Social sharing preview">
      <figcaption className="text-sm font-medium">Social sharing preview</figcaption>
      <Card className="!p-0 overflow-hidden">
        {meta.og.image
          ? <img src={meta.og.image} alt={meta.og.imageAlt || ''} className="aspect-[1.91/1] w-full bg-surface-2 object-cover" loading="lazy" width={1200} height={630} />
          : <div className="grid aspect-[1.91/1] w-full place-items-center bg-surface-2 text-sm text-muted">No image set</div>}
        <div className="space-y-0.5 p-3" dir={meta.lang === 'ur' ? 'rtl' : 'ltr'}>
          <p className="text-xs uppercase text-muted" dir="ltr">{host(meta.og.url)}</p>
          <p className="font-semibold leading-snug">{cut(meta.og.title, 70)}</p>
          <p className="text-sm text-muted">{cut(meta.og.description, 110)}</p>
        </div>
      </Card>
    </figure>
  )
}
