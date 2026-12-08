import type { Loc, Org, Pro } from '@/services/directory'

export interface Filters { q: string; kind: string; language: string; age: string; city: string; country: string; mode: '' | 'in_person' | 'online'; referrals: boolean }
export const noFilters: Filters = { q: '', kind: '', language: '', age: '', city: '', country: '', mode: '', referrals: false }
const has = (s: string | null | undefined, t: string) => (s ?? '').toLowerCase().includes(t.toLowerCase())

/** Pure client-side filtering over published rows. Locations are matched by owner. */
export function filterPros(pros: Pro[], locs: Loc[], f: Filters): Pro[] {
  return pros.filter(p => {
    const mine = locs.filter(l => l.professional_id === p.id || (p.organization_id && l.organization_id === p.organization_id))
    if (f.q && ![p.display_name, p.bio, p.specialties.join(' ')].some(x => has(x, f.q))) return false
    if (f.kind && p.kind !== f.kind) return false
    if (f.language && !p.languages.includes(f.language)) return false
    if (f.age && !p.age_groups.includes(f.age)) return false
    if (f.referrals && !p.accepts_referrals) return false
    if (f.country && !mine.some(l => l.country_code === f.country)) return false
    if (f.city && !mine.some(l => has(l.city, f.city))) return false
    if (f.mode === 'online' && !mine.some(l => l.online)) return false
    if (f.mode === 'in_person' && !mine.some(l => l.in_person)) return false
    return true
  })
}
export function filterOrgs(orgs: Org[], locs: Loc[], f: Filters): Org[] {
  return orgs.filter(o => {
    const mine = locs.filter(l => l.organization_id === o.id)
    if (f.q && ![o.name, o.description].some(x => has(x, f.q))) return false
    if (f.country && !mine.some(l => l.country_code === f.country)) return false
    if (f.city && !mine.some(l => has(l.city, f.city))) return false
    if (f.mode === 'online' && !mine.some(l => l.online)) return false
    if (f.mode === 'in_person' && !mine.some(l => l.in_person)) return false
    return !f.kind && !f.language && !f.age && !f.referrals
  })
}

/** Cost wording never implies verification that did not happen. */
export function costText(p: Pick<Pro, 'cost_info' | 'cost_verified'>): { text: string; verified: boolean } {
  if (!p.cost_info) return { text: 'Cost not provided. Ask the professional.', verified: false }
  return p.cost_verified ? { text: p.cost_info, verified: true } : { text: `${p.cost_info} (reported by the professional, not checked by Calming Corner)`, verified: false }
}
export const verifiedText = (d: string | null) => d ? `Licence or registration checked by Calming Corner on ${d}` : 'Verified by Calming Corner'
export const placeText = (l: Pick<Loc, 'city' | 'country_code' | 'in_person' | 'online'>) =>
  `${[l.city, l.country_code].filter(Boolean).join(', ')}${l.in_person && l.online ? ' · in person and online' : l.online ? ' · online' : l.in_person ? ' · in person' : ''}`
export const referralLabel: Record<string, string> = { requested: 'Waiting for a reply', accepted: 'Accepted: they are happy to hear from you', declined: 'Not able to help right now', completed: 'Completed' }
export const dirError = (e: unknown): string => ({
  too_many_open_referrals: 'You already have 5 requests waiting. Please wait for a reply first.',
  'row-level security': 'This professional is not accepting requests right now.',
  'violates check constraint': 'Please check the details and try again.',
  'duplicate key': 'You already have a professional profile.',
  forbidden_field: "That change isn't allowed.",
  'bad-file': 'Please choose a PDF, JPG or PNG under 15 MB.',
  'upload-failed': 'The file could not be uploaded. Please try again.',
}[String((e as Error)?.message)] ?? 'Something went wrong. Please try again.')
