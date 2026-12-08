import { describe, expect, it } from 'vitest'
import { groupHits, resultLink, searchCalmFallback } from './search'
import type { CalmContent } from '@/features/calm/types'

describe('search helpers', () => {
  it('links each kind to a real route', () => {
    expect(resultLink({ kind: 'article', slug: 'a b', title: 'x' })).toBe('/learn/a%20b')
    expect(resultLink({ kind: 'breathing', slug: 'box', title: 'x' })).toBe('/calm/breathing/box')
    expect(resultLink({ kind: 'resource', slug: null, title: 'Help & more' })).toBe('/resources?q=Help%20%26%20more')
    expect(resultLink({ kind: 'faq', slug: null, title: 'q' })).toBe('/faq')
    expect(resultLink({ kind: 'professional', slug: null, title: 'q' })).toBe('/professional-help')
  })
  it('searches only fallback calm content', () => {
    const calm = { breathing: [{ id: '1', slug: 'box', title: 'Box breathing', summary: 'steady' }], grounding: [{ id: '2', slug: 'g', title: 'Five senses', summary: 'look' }], wellbeing: [],
      source: { breathing: 'fallback', grounding: 'database', wellbeing: 'fallback' } } as unknown as CalmContent
    expect(searchCalmFallback('box', calm).map(h => h.slug)).toEqual(['box'])
    expect(searchCalmFallback('senses', calm)).toEqual([])
    expect(searchCalmFallback('b', calm)).toEqual([])
  })
  it('groups by kind', () => {
    const g = groupHits([{ kind: 'faq', id: '1', slug: null, title: 'a', snippet: null, rank: 1 }, { kind: 'article', id: '2', slug: 's', title: 'b', snippet: null, rank: 1 }, { kind: 'faq', id: '3', slug: null, title: 'c', snippet: null, rank: 1 }])
    expect(g.map(([k, v]) => [k, v.length])).toEqual([['faq', 2], ['article', 1]])
  })
})
