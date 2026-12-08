/** Splits text around every case-insensitive match of `term`, so matches can be marked without touching HTML. */
export function splitByTerm(text: string, term: string): { text: string; match: boolean }[] {
  const t = term.trim()
  if (t.length < 2) return [{ text, match: false }]
  const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return text.split(re).filter(p => p !== '').map(p => ({ text: p, match: p.toLowerCase() === t.toLowerCase() }))
}
