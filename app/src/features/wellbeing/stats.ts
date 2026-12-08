// Only what utils/moodStats.ts does not already provide (that file owns grids, daily stats, emotions).
import type { MoodEntry } from '@/types'
import { daysAgo, todayLocal } from '@/utils/date'
import { topEmotions } from '@/utils/moodStats'

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null)

export interface Summary { days: number; entries: number; daysLogged: number; avgMood: number | null; avgStress: number | null; topEmotions: string[] }

/** Descriptive only. Deliberately no score, no streak, no judgement. */
export function summarize(entries: MoodEntry[], days: number, today = todayLocal()): Summary {
  const from = daysAgo(days - 1, today), to = today   // the window ends at `today`, wherever the real clock is
  const inRange = entries.filter(e => { const d = e.entry_date.slice(0, 10); return d >= from && d <= to })
  return {
    days, entries: inRange.length, daysLogged: new Set(inRange.map(e => e.entry_date.slice(0, 10))).size,
    avgMood: avg(inRange.map(e => e.mood)), avgStress: avg(inRange.filter(e => e.stress != null).map(e => e.stress as number)),
    topEmotions: topEmotions(inRange, 3),
  }
}

/** Trim, drop blanks, de-duplicate (case-insensitive), cap length and count (matches DB limits). */
export function sanitizeList(items: string[], max = 30, maxLen = 120): string[] {
  const seen = new Set<string>(), out: string[] = []
  for (const raw of items) {
    const t = raw.trim().slice(0, maxLen), k = t.toLowerCase()
    if (t && !seen.has(k)) { seen.add(k); out.push(t) }
    if (out.length >= max) break
  }
  return out
}
