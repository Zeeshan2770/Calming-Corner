// Pure URL-slug helpers. No React, no browser APIs, no path aliases: shared by the app, the unit tests and the build plugin.
//
// Resources and FAQs have no slug column in the database, so their page addresses are derived from their text. The rules are
// deterministic, so the app, the sitemap and the static pages always agree on the same address for the same row.

/** Lowercase ASCII words joined by "-". Accents are folded; non-Latin text (for example Urdu) produces an empty string. */
export function slugify(text: string, max = 70): string {
  const s = text
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (s.length <= max) return s
  // Cut at a word boundary where one exists, never leaving a dangling "-".
  const cut = s.slice(0, max), at = cut.lastIndexOf('-')
  return (at > max * 0.5 ? cut.slice(0, at) : cut).replace(/-+$/g, '')
}

/** Short stable tag from a row id (first 6 letters or digits). */
export const idTag = (id: string) => id.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'x'

/**
 * One slug per row, keyed by id.
 *  - Normal case: the slug is just the words of the title.
 *  - Two rows with the same words: both get "-<id tag>" added, so neither address can ever point at the wrong row.
 *  - No usable words (empty, or all non-Latin): "<fallback>-<id tag>".
 */
export function assignSlugs<T extends { id: string }>(items: T[], text: (item: T) => string, fallback: string): Map<string, string> {
  const base = new Map<string, string>(), count = new Map<string, number>()
  for (const it of items) {
    const b = slugify(text(it)); base.set(it.id, b)
    if (b) count.set(b, (count.get(b) ?? 0) + 1)
  }
  const out = new Map<string, string>(), used = new Set<string>()
  for (const it of items) {
    const b = base.get(it.id) ?? ''
    let s = !b ? `${fallback}-${idTag(it.id)}` : (count.get(b) ?? 0) > 1 ? `${b}-${idTag(it.id)}` : b
    for (let n = 2; used.has(s); n++) s = `${s.replace(/-\d+$/, '')}-${n}`   // two ids with the same tag: still never a duplicate address
    used.add(s); out.set(it.id, s)
  }
  return out
}

/** A slug that is safe to put in a path (the same rule the build plugin applies to database slugs). */
export const isSafeSlug = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 100
