import type { EmergencyResource } from '@/types'

export const GROUPS: { kind: EmergencyResource['kind']; title: string }[] = [
  { kind: 'emergency_services', title: 'Emergency services' },
  { kind: 'crisis_line', title: 'Crisis lines' },
  { kind: 'mental_health_org', title: 'Mental health organisations' },
  { kind: 'other', title: 'Other support' },
]

/** A usable dial string, or null when there is nothing safe to dial. Keeps a leading + and digits only. */
function dialString(raw: string | null | undefined): string | null {
  if (!raw) return null
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 2) return null
  return (raw.trim().startsWith('+') ? '+' : '') + digits
}
export const telHref = (raw: string | null | undefined) => { const d = dialString(raw); return d ? `tel:${d}` : null }
export const smsHref = (raw: string | null | undefined) => { const d = dialString(raw); return d ? `sms:${d}` : null }
export const safeWebsite = (u: string | null | undefined) => (u && /^https:\/\//.test(u) ? u : null)

export type FilterId = 'emergency' | 'crisis' | 'text' | 'always'
export const FILTERS: { id: FilterId; label: string; test: (r: EmergencyResource) => boolean }[] = [
  { id: 'emergency', label: 'Emergency', test: r => r.kind === 'emergency_services' },
  { id: 'crisis', label: 'Crisis lines', test: r => r.kind === 'crisis_line' },
  { id: 'text', label: 'Text', test: r => !!smsHref(r.sms) },
  { id: 'always', label: 'Open 24/7', test: r => r.is_24_7 },
]
/** Only offer a filter when the records in front of the user can actually match it. */
export const availableFilters = (rows: EmergencyResource[]) => FILTERS.filter(f => rows.some(f.test))

/** Groups in a fixed order, keeping the order the rows arrived in (sort_order) inside each group. */
export function groupResources(rows: EmergencyResource[]) {
  const known = new Set(GROUPS.map(g => g.kind))
  return GROUPS.map(g => ({ ...g, rows: rows.filter(r => (known.has(r.kind) ? r.kind : 'other') === g.kind) })).filter(g => g.rows.length > 0)
}

// Only a suggestion from the device's time zone and language. No location lookup and no network request.
// A bare "en-US" is the default language on many phones all over the world, so it is not treated as a signal on its own.
const TZ: Record<string, string> = { 'Asia/Karachi': 'PK', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Europe/London': 'GB' }
const regionOf = (l: string) => /[-_]([A-Za-z]{2})\b/.exec(l)?.[1].toUpperCase()
export function guessCountry(supported: string[], lang?: string | readonly string[], tz?: string): string | null {
  const regions = (Array.isArray(lang) ? lang : lang ? [lang as string] : []).map(regionOf).filter((r): r is string => !!r)
  const ok = (cc?: string) => (cc && supported.includes(cc) ? cc : null)
  if (tz) {
    const exact = ok(TZ[tz] ?? (tz.startsWith('Australia/') ? 'AU' : undefined))
    if (exact) return exact
    // North American time zone: only believe an explicit US or Canadian language region.
    if (tz.startsWith('America/') || tz === 'Pacific/Honolulu') return ok(regions.find(r => r === 'CA' || r === 'US'))
  }
  return ok(regions.find(r => r !== 'US' && supported.includes(r)))
}

// Last good list per country, kept on this device so the numbers still show with no connection.
const KEY = (cc: string) => `sh-emergency-${cc}`
export interface CachedList { savedAt: string; rows: EmergencyResource[] }
export function saveList(cc: string, rows: EmergencyResource[]) { try { localStorage.setItem(KEY(cc), JSON.stringify({ savedAt: new Date().toISOString(), rows })) } catch { /* storage unavailable */ } }
export function loadList(cc: string): CachedList | null {
  try {
    const o = JSON.parse(localStorage.getItem(KEY(cc)) ?? 'null')
    return o && typeof o.savedAt === 'string' && Array.isArray(o.rows) ? (o as CachedList) : null
  } catch { return null }
}
