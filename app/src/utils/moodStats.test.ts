import { describe, expect, it } from 'vitest'
import type { MoodEntry } from '@/types'
import { dailyStats, monthGrid, moodWord, topEmotions } from './moodStats'

const e = (d: string, mood: number, emotions: string[] = []): MoodEntry => ({ id: d + mood, entry_date: d, mood, stress: null, emotions, created_at: d })

describe('mood stats', () => {
  it('averages several entries on one day and leaves empty days null', () => {
    const s = dailyStats([e('2026-10-02', 2), e('2026-10-02', 4)], '2026-10-01', '2026-10-03')
    expect(s.map(x => x.avg)).toEqual([null, 3, null]); expect(s[1].count).toBe(2)
  })
  it('builds a Monday-first month grid padded to full weeks', () => {
    const g = monthGrid(2026, 9, [e('2026-10-09', 5)])           // October 2026 starts on a Thursday
    expect(g.every(w => w.length === 7)).toBe(true)
    expect(g[0].slice(0, 3)).toEqual([null, null, null]); expect(g[0][3]?.date).toBe('2026-10-01')
    expect(g.flat().find(c => c?.date === '2026-10-09')?.avg).toBe(5)
    expect(g.flat().filter(Boolean)).toHaveLength(31)
  })
  it('ranks emotions by frequency then name', () => {
    expect(topEmotions([e('2026-10-01', 3, ['Tired', 'Calm']), e('2026-10-02', 3, ['Tired'])])).toEqual(['Tired', 'Calm'])
  })
  it('turns an average into a plain word', () => { expect(moodWord(3.4)).toBe('Okay'); expect(moodWord(null)).toBe('') })
})
