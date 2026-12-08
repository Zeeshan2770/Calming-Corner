import { describe, expect, it } from 'vitest'
import { readingMinutes } from './readingTime'
import { splitByTerm } from './highlight'

describe('readingMinutes', () => {
  it('is at least one minute and rounds by a 200 words a minute pace', () => {
    expect(readingMinutes('')).toBe(1); expect(readingMinutes('a few words')).toBe(1)
    expect(readingMinutes('word '.repeat(200))).toBe(1); expect(readingMinutes('word '.repeat(700))).toBe(4); expect(readingMinutes('word '.repeat(1000))).toBe(5)
  })
})
describe('splitByTerm', () => {
  it('marks every match, ignoring case, and keeps the original text', () => {
    const parts = splitByTerm('Sleep well, sleep better', 'sleep')
    expect(parts.map(p => p.text).join('')).toBe('Sleep well, sleep better')
    expect(parts.filter(p => p.match).map(p => p.text)).toEqual(['Sleep', 'sleep'])
  })
  it('does not treat the search as a pattern, and ignores very short terms', () => {
    expect(splitByTerm('a.b (c)', '.')).toEqual([{ text: 'a.b (c)', match: false }])
    expect(splitByTerm('cost (usd)', '(usd)').some(p => p.match)).toBe(true)
    expect(splitByTerm('x', '')).toEqual([{ text: 'x', match: false }])
  })
})
