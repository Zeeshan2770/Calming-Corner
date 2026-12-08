import { describe, expect, it } from 'vitest'
import { costText, filterOrgs, filterPros, noFilters, placeText } from './filter'
import type { Loc, Org, Pro } from '@/services/directory'

const pro = (o: Partial<Pro>): Pro => ({ id: 'p', display_name: 'Dr A', kind: 'psychologist', bio: null, languages: ['en'], age_groups: ['adults'], specialties: ['anxiety'], cost_info: null, cost_verified: false, contact_email: null, contact_phone: null, website: null, accepts_referrals: false, verified_at: '2026-10-01', organization_id: null, ...o })
const loc = (o: Partial<Loc>): Loc => ({ id: 'l', organization_id: null, professional_id: 'p', country_code: 'PK', city: 'Lahore', address: null, in_person: true, online: false, ...o })

describe('directory filters', () => {
  const a = pro({ id: 'a', display_name: 'Dr Ayesha', languages: ['ur'], age_groups: ['teens'], accepts_referrals: true }), b = pro({ id: 'b', display_name: 'Dr Bilal', kind: 'counsellor', specialties: ['exam stress'] })
  const locs = [loc({ id: '1', professional_id: 'a', city: 'Karachi', online: true, in_person: false }), loc({ id: '2', professional_id: 'b', city: 'Lahore' })]
  it('filters by text, kind, language, age, referrals', () => {
    expect(filterPros([a, b], locs, { ...noFilters, q: 'exam' }).map(p => p.id)).toEqual(['b'])
    expect(filterPros([a, b], locs, { ...noFilters, kind: 'counsellor' }).map(p => p.id)).toEqual(['b'])
    expect(filterPros([a, b], locs, { ...noFilters, language: 'ur' }).map(p => p.id)).toEqual(['a'])
    expect(filterPros([a, b], locs, { ...noFilters, age: 'teens' }).map(p => p.id)).toEqual(['a'])
    expect(filterPros([a, b], locs, { ...noFilters, referrals: true }).map(p => p.id)).toEqual(['a'])
  })
  it('filters by place and mode', () => {
    expect(filterPros([a, b], locs, { ...noFilters, city: 'lah' }).map(p => p.id)).toEqual(['b'])
    expect(filterPros([a, b], locs, { ...noFilters, mode: 'online' }).map(p => p.id)).toEqual(['a'])
    expect(filterPros([a, b], locs, { ...noFilters, mode: 'in_person' }).map(p => p.id)).toEqual(['b'])
    expect(filterPros([a, b], locs, { ...noFilters, country: 'IN' })).toEqual([])
  })
  it('professionals inherit their organization\'s locations', () => {
    const c = pro({ id: 'c', organization_id: 'o1' })
    expect(filterPros([c], [loc({ id: '3', professional_id: null, organization_id: 'o1', city: 'Islamabad' })], { ...noFilters, city: 'Islamabad' })).toHaveLength(1)
  })
  it('organizations ignore person-only filters rather than matching wrongly', () => {
    const o: Org = { id: 'o', name: 'Calm Clinic', kind: 'clinic', description: null, website: null, contact_phone: null, contact_email: null, verified_at: null }
    expect(filterOrgs([o], [], { ...noFilters, q: 'calm' })).toHaveLength(1)
    expect(filterOrgs([o], [], { ...noFilters, language: 'ur' })).toHaveLength(0)
  })
  it('cost text never claims verification that did not happen', () => {
    expect(costText({ cost_info: null, cost_verified: false }).text).toMatch(/not provided/)
    expect(costText({ cost_info: 'PKR 3000', cost_verified: false }).text).toMatch(/not checked by Calming Corner/)
    expect(costText({ cost_info: 'PKR 3000', cost_verified: true })).toEqual({ text: 'PKR 3000', verified: true })
  })
  it('place text', () => { expect(placeText({ city: 'Lahore', country_code: 'PK', in_person: true, online: true })).toBe('Lahore, PK · in person and online') })
})
