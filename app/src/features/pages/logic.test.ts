import { describe, expect, it } from 'vitest'
import { corePages, isSlug, orderPages, stripLeadingTitle } from './logic'

describe('stripLeadingTitle', () => {
  it('drops the leading title and the italic updated line only', () => {
    expect(stripLeadingTitle('# Privacy Policy\n*Last updated: October 2026*\n\nIntro\n\n## Part')).toBe('Intro\n\n## Part')
    expect(stripLeadingTitle('\n\n# T\n\nBody')).toBe('Body')
  })
  it('leaves bodies without a leading title untouched, and keeps italics that are not on the second line', () => {
    expect(stripLeadingTitle('Intro\n\n# Later\n*note*')).toBe('Intro\n\n# Later\n*note*')
    expect(stripLeadingTitle('## Part\ntext')).toBe('## Part\ntext')
  })
})
describe('page helpers', () => {
  it('only accepts plain slugs', () => { expect(isSlug('privacy-policy')).toBe(true); for (const bad of ['', '../x', 'a b', 'A', 'a--', '-a', 'a/b', undefined]) expect(isSlug(bad as never), String(bad)).toBe(false) })
  it('orders core pages first and filters the footer set', () => {
    const l = [{ slug: 'donation-policy', title: 'Donation Policy' }, { slug: 'terms-of-use', title: 'Terms' }, { slug: 'privacy-policy', title: 'Privacy' }]
    expect(orderPages(l).map(p => p.slug)).toEqual(['privacy-policy', 'terms-of-use', 'donation-policy'])
    expect(corePages(l).map(p => p.slug)).toEqual(['privacy-policy', 'terms-of-use'])
  })
})
