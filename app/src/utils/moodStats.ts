import type { MoodEntry } from '@/types'
import { parseISODate, toISODate } from './date'

export const MOOD_LABELS = ['', 'Very low', 'Low', 'Okay', 'Good', 'Very good'] as const
export const STRESS_LABELS = ['', 'Very low', 'Low', 'Medium', 'High', 'Very high'] as const
export const EMOTIONS = ['Calm', 'Happy', 'Hopeful', 'Grateful', 'Tired', 'Stressed', 'Anxious', 'Sad', 'Angry', 'Lonely', 'Overwhelmed', 'Numb'] as const

export interface DayStat { date: string; count: number; avg: number | null }

export function groupByDate(entries: MoodEntry[]): Map<string, MoodEntry[]> {
  const m = new Map<string, MoodEntry[]>()
  for (const e of entries) { const d = e.entry_date.slice(0, 10); m.set(d, [...(m.get(d) ?? []), e]) }
  return m
}
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function dailyStats(entries: MoodEntry[], from: string, to: string): DayStat[] {
  const by = groupByDate(entries), out: DayStat[] = []
  for (let d = parseISODate(from); toISODate(d) <= to; d.setDate(d.getDate() + 1)) {
    const iso = toISODate(d), es = by.get(iso) ?? []
    out.push({ date: iso, count: es.length, avg: avg(es.map(e => e.mood)) })
  }
  return out
}

/** Calendar cells for a month, weeks starting Monday. `null` date = padding cell. */
export function monthGrid(year: number, month: number, entries: MoodEntry[]): (DayStat | null)[][] {
  const by = groupByDate(entries), first = new Date(year, month, 1), days = new Date(year, month + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7
  const cells: (DayStat | null)[] = Array(lead).fill(null)
  for (let d = 1; d <= days; d++) {
    const iso = toISODate(new Date(year, month, d)), es = by.get(iso) ?? []
    cells.push({ date: iso, count: es.length, avg: avg(es.map(e => e.mood)) })
  }
  while (cells.length % 7) cells.push(null)
  const weeks: (DayStat | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export function topEmotions(entries: MoodEntry[], n = 3): string[] {
  const c = new Map<string, number>()
  for (const e of entries) for (const em of e.emotions) c.set(em, (c.get(em) ?? 0) + 1)
  return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([k]) => k)
}
export const moodWord = (v: number | null) => (v == null ? '' : MOOD_LABELS[Math.min(5, Math.max(1, Math.round(v)))])
