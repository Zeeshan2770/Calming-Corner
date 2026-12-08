import type { CmsPageLink } from '@/services/cmsPages'

export const isSlug = (s: string | undefined): s is string => !!s && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 80

/** The page already shows its title and its reviewed date, so a leading "# Title" line and an italic "Last updated" line are dropped. */
export function stripLeadingTitle(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n'); let i = 0
  while (i < lines.length && !lines[i].trim()) i++
  if (i < lines.length && /^#\s+\S/.test(lines[i])) {
    i++; while (i < lines.length && !lines[i].trim()) i++
    if (i < lines.length && /^\*[^*].*[^*]\*$/.test(lines[i].trim())) i++
  } else i = 0
  return lines.slice(i).join('\n').trim()
}

/** Footer order: the pages people look for first. Anything else published follows alphabetically. */
export const CORE = ['privacy-policy', 'terms-of-use', 'cookie-policy', 'accessibility-statement', 'safeguarding-policy', 'disclaimer']
export function orderPages(list: CmsPageLink[]): CmsPageLink[] {
  const rank = (s: string) => { const i = CORE.indexOf(s); return i === -1 ? CORE.length : i }
  return [...list].sort((a, b) => rank(a.slug) - rank(b.slug) || a.title.localeCompare(b.title))
}
export const corePages = (list: CmsPageLink[]) => orderPages(list).filter(p => CORE.includes(p.slug))
