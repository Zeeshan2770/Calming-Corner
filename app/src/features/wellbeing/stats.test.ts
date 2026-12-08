import { describe, expect, it } from 'vitest'
import { sanitizeList, summarize } from './stats'
import type { MoodEntry } from '@/types'

const e = (date: string, mood: number, stress: number | null = null, emotions: string[] = []): MoodEntry => ({ id: date + mood, entry_date: date, mood, stress, emotions, created_at: '' })

describe('summarize', () => {
  const data = [e('2026-10-09', 4, 2, ['Calm']), e('2026-10-09', 2, 4, ['Sad', 'Calm']), e('2026-10-05', 3, null, ['Tired']), e('2026-08-01', 1)]
  it('summarises only the requested window', () => {
    const s = summarize(data, 7, '2026-10-09')
    expect(s.entries).toBe(3); expect(s.daysLogged).toBe(2); expect(s.avgMood).toBe(3); expect(s.avgStress).toBe(3); expect(s.topEmotions[0]).toBe('Calm')
  })
  it('handles no data without NaN or invented numbers', () => {
    const s = summarize([], 30, '2026-10-09'); expect(s.avgMood).toBeNull(); expect(s.avgStress).toBeNull(); expect(s.topEmotions).toEqual([])
  })
})

describe('sanitizeList', () => {
  it('trims, dedupes case-insensitively, drops blanks', () => expect(sanitizeList(['  Walk ', 'walk', '', 'Tea'])).toEqual(['Walk', 'Tea']))
  it('caps count and length', () => {
    expect(sanitizeList(Array.from({ length: 50 }, (_, i) => `item ${i}`))).toHaveLength(30)
    expect(sanitizeList(['x'.repeat(500)])[0]).toHaveLength(120)
  })
})
