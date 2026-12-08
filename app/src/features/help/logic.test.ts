import { describe, expect, it } from 'vitest'
import { availableFilters, groupResources, guessCountry, safeWebsite, smsHref, telHref } from './logic'
import type { EmergencyResource } from '@/types'

const row = (o: Partial<EmergencyResource>): EmergencyResource => ({ id: 'x', country_code: 'PK', name: 'n', kind: 'other', phone: null, sms: null, website: null, description: null, languages: [], hours: null, is_24_7: false, verified: false, verified_at: null, ...o } as EmergencyResource)

describe('dial links', () => {
  it('keeps digits and a leading plus only', () => {
    expect(telHref('0300-0000000')).toBe('tel:03000000000')
    expect(telHref('+92 316 827 5336')).toBe('tel:+923168275336')
    expect(smsHref('07860 039967')).toBe('sms:07860039967')
  })
  it('refuses empty or non-numeric values', () => {
    expect(telHref(null)).toBeNull(); expect(telHref('')).toBeNull(); expect(telHref('call us')).toBeNull(); expect(telHref('7')).toBeNull()
  })
  it('does not let a stray + in the middle through', () => { expect(telHref('12+34')).toBe('tel:1234') })
  it('only allows https websites', () => { expect(safeWebsite('https://a.org')).toBe('https://a.org'); expect(safeWebsite('http://a.org')).toBeNull(); expect(safeWebsite('javascript:alert(1)')).toBeNull() })
})
describe('grouping and filters', () => {
  const rows = [row({ id: '1', kind: 'crisis_line', is_24_7: true }), row({ id: '2', kind: 'emergency_services', sms: '85258' }), row({ id: '3', kind: 'other' })]
  it('puts emergency services first and keeps the incoming order inside a group', () => {
    const g = groupResources([...rows, row({ id: '4', kind: 'crisis_line' })])
    expect(g.map(x => x.kind)).toEqual(['emergency_services', 'crisis_line', 'other'])
    expect(g[1].rows.map(r => r.id)).toEqual(['1', '4'])
  })
  it('never drops a record with an unexpected kind', () => { expect(groupResources([row({ id: 'z', kind: 'weird' as never })])[0].rows).toHaveLength(1) })
  it('offers only filters that can match', () => { expect(availableFilters([row({})]).map(f => f.id)).toEqual([]); expect(availableFilters(rows).map(f => f.id)).toEqual(['emergency', 'crisis', 'text', 'always']) })
})
describe('country suggestion', () => {
  const S = ['PK', 'GB', 'US', 'IN', 'CA', 'AU']
  it('uses the time zone first', () => { expect(guessCountry(S, ['en-US'], 'Asia/Karachi')).toBe('PK'); expect(guessCountry(S, ['en'], 'Australia/Sydney')).toBe('AU') })
  it('uses a language region when it is a real signal', () => { expect(guessCountry(S, ['en-GB', 'en-US'])).toBe('GB'); expect(guessCountry(S, 'ur-PK')).toBe('PK') })
  it('does not treat a bare en-US as a signal', () => { expect(guessCountry(S, ['en-US'])).toBeNull(); expect(guessCountry(S, ['en-US'], 'UTC')).toBeNull() })
  it('trusts en-US or en-CA only in a North American time zone', () => { expect(guessCountry(S, ['en-US'], 'America/New_York')).toBe('US'); expect(guessCountry(S, ['en-CA'], 'America/Toronto')).toBe('CA'); expect(guessCountry(S, ['es-MX'], 'America/Mexico_City')).toBeNull() })
  it('returns null rather than guessing', () => { expect(guessCountry(S, ['en'])).toBeNull(); expect(guessCountry(S, ['fr-FR'], 'Europe/Paris')).toBeNull() })
})
