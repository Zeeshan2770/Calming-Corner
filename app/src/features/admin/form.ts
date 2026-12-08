import type { Field, TableCfg } from './config'

export type FormValues = Record<string, string | boolean>
const PATTERN_KEYS = ['inhale', 'hold_in', 'exhale', 'hold_out'] as const

export function emptyForm(cfg: TableCfg): FormValues {
  const v: FormValues = {}
  for (const f of cfg.fields) {
    if (f.type === 'checkbox') v[f.name] = false
    else if (f.type === 'pattern') PATTERN_KEYS.forEach(k => { v[`pattern.${k}`] = k === 'inhale' || k === 'exhale' ? '4' : '0' })
    else if (f.type === 'select') v[f.name] = f.required ? f.options![0] : (f.options?.[0] ?? '')
    else v[f.name] = ''
  }
  if (cfg.table === 'articles') v.disclaimer = 'Education is not diagnosis or treatment.'
  if (cfg.table.endsWith('_exercises') && cfg.fields.some(f => f.name === 'sort_order')) v.sort_order = '100'
  if (cfg.table === 'faqs' || cfg.table === 'emergency_resources') v.sort_order = '100'
  if (cfg.table === 'volunteer_training_modules') { v.sort_order = '100'; v.required = true }
  if (cfg.table === 'breathing_exercises') v.default_duration_seconds = '120'
  if (cfg.table === 'grounding_exercises') v.duration_seconds = '180'
  if (cfg.table === 'wellbeing_exercises') v.duration_seconds = '300'
  return v
}

export function toForm(cfg: TableCfg, row: Record<string, unknown>): FormValues {
  const v = emptyForm(cfg)
  for (const f of cfg.fields) {
    const x = row[f.name]
    if (f.type === 'checkbox') v[f.name] = !!x
    else if (f.type === 'lines') v[f.name] = Array.isArray(x) ? x.join('\n') : ''
    else if (f.type === 'csv') v[f.name] = Array.isArray(x) ? x.join(', ') : ''
    else if (f.type === 'pattern') { const p = (x ?? {}) as Record<string, number>; PATTERN_KEYS.forEach(k => { v[`pattern.${k}`] = String(p[k] ?? (k === 'inhale' || k === 'exhale' ? 4 : 0)) }) }
    else v[f.name] = x == null ? '' : String(x)
  }
  return v
}

export type Errors = Record<string, string>

/** Convert form text into database values. Returns errors instead of throwing. */
export function fromForm(cfg: TableCfg, v: FormValues, opts: { creating: boolean }): { values: Record<string, unknown>; errors: Errors } {
  const values: Record<string, unknown> = {}, errors: Errors = {}
  for (const f of cfg.fields) {
    const raw = v[f.name]
    const s = typeof raw === 'string' ? raw.trim() : ''
    const need = (msg = `${plain(f)} is required.`) => { errors[f.name] = msg }
    switch (f.type) {
      case 'checkbox': values[f.name] = !!raw; break
      case 'number': {
        if (!s) { if (f.required) need(); else values[f.name] = undefined; break }
        const n = Number(s)
        if (!Number.isInteger(n) || (f.min !== undefined && n < f.min) || (f.maxNum !== undefined && n > f.maxNum)) errors[f.name] = `${plain(f)} must be a whole number${f.min !== undefined ? ` from ${f.min}` : ''}${f.maxNum !== undefined ? ` to ${f.maxNum}` : ''}.`
        else values[f.name] = n
        break
      }
      case 'lines': {
        const arr = s.split('\n').map(x => x.trim()).filter(Boolean)
        if (f.required && arr.length === 0) need('Add at least one step.')
        values[f.name] = arr; break
      }
      case 'csv': values[f.name] = s.split(',').map(x => x.trim()).filter(Boolean); break
      case 'pattern': {
        const p: Record<string, number> = {}
        for (const k of PATTERN_KEYS) {
          const n = Number(String(v[`pattern.${k}`] ?? '0').trim())
          if (!Number.isFinite(n) || n < 0 || n > 30) errors[f.name] = 'Each breathing phase must be a number from 0 to 30 seconds.'
          else if (n > 0 || k === 'inhale' || k === 'exhale') p[k] = n
        }
        if (!(p.inhale > 0) || !(p.exhale > 0)) errors[f.name] = 'Breathe in and breathe out must each be at least 1 second.'
        values[f.name] = p; break
      }
      case 'select': if (!s && f.required) need(); values[f.name] = s || null; break
      default: {
        if (!s) { if (f.required) need(); values[f.name] = f.required ? s : null; break }
        values[f.name] = s
      }
    }
    if (f.max && s.length > f.max && f.type !== 'textarea') errors[f.name] = `${plain(f)} must be ${f.max} characters or fewer.`
  }
  // field-specific rules that mirror database constraints, so people get a clear message instead of a failed save
  if (typeof values.slug === 'string' && !/^[a-z0-9-]+$/.test(values.slug)) errors.slug = 'Use lowercase letters, numbers and hyphens only.'
  for (const k of ['url', 'website']) {
    const x = values[k]; if (typeof x === 'string' && x && !/^https:\/\//.test(x)) errors[k] = 'The address must start with https://'
  }
  if (typeof values.country_code === 'string' && values.country_code) {
    values.country_code = values.country_code.toUpperCase()
    if (!/^[A-Z]{2}$/.test(values.country_code as string)) errors.country_code = 'Use a two-letter country code, e.g. PK.'
  } else if ('country_code' in values) values.country_code = null
  // undefined means "leave to the database default"
  for (const k of Object.keys(values)) if (values[k] === undefined || (opts.creating && values[k] === null && k !== 'country_code')) delete values[k]
  return { values, errors }
}
const plain = (f: Field) => f.label.replace(/\s*\(.*$/, '')

export const today = () => new Date().toISOString().slice(0, 10)
export const plusYears = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCFullYear(x.getUTCFullYear() + n); return x.toISOString().slice(0, 10) }

export type Action = 'save' | 'review' | 'publish' | 'archive' | 'unpublish'
/** Extra columns each workflow action writes. Publishing records who reviewed it and when. */
export function workflowPatch(cfg: TableCfg, action: Action, uid: string, now = today()): Record<string, unknown> {
  if (cfg.lifecycle === 'directory') {
    if (action === 'publish') return { verification: 'verified', verified_at: now, verified_by: uid, published: true }
    if (action === 'unpublish' || action === 'archive') return { published: false }
    return {}
  }
  if (cfg.lifecycle === 'emergency') {
    if (action === 'publish') return { verified: true, verified_at: now, verified_by: uid, published: true }
    if (action === 'unpublish' || action === 'archive') return { published: false }
    return {}
  }
  if (action === 'review') return { status: 'review' }
  if (action === 'archive') return { status: 'archived' }
  if (action === 'unpublish') return { status: 'draft' }
  if (action === 'publish') {
    const p: Record<string, unknown> = { status: 'published' }
    if (!cfg.noReviewDate) p.last_reviewed_at = now
    if (cfg.reviewer) p.reviewer_id = uid
    if (cfg.nextReview) p.next_review_at = plusYears(now, 1)
    return p
  }
  return {}
}
