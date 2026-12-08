import { describe, expect, it } from 'vitest'
import { tableCfg } from './config'
import { emptyForm, fromForm, plusYears, toForm, workflowPatch } from './form'

const art = tableCfg('articles')!, br = tableCfg('breathing_exercises')!, em = tableCfg('emergency_resources')!

describe('admin form', () => {
  it('requires fields and validates slug / https', () => {
    const { errors } = fromForm(art, { ...emptyForm(art), slug: 'Bad Slug' }, { creating: true })
    expect(errors.title).toBeTruthy(); expect(errors.slug).toMatch(/lowercase/); expect(errors.body).toBeTruthy()
    const r = tableCfg('resources')!
    expect(fromForm(r, { ...emptyForm(r), title: 'x', url: 'http://a.com' }, { creating: true }).errors.url).toMatch(/https/)
  })
  it('round-trips arrays and the breathing pattern', () => {
    const row = { title: 't', slug: 's', summary: 's', when_useful: null, steps: ['a', 'b'], pattern: { inhale: 4, hold_in: 2, exhale: 6 }, default_duration_seconds: 120, safety_note: 'n', sort_order: 5 }
    const f = toForm(br, row); expect(f.steps).toBe('a\nb')
    const { values, errors } = fromForm(br, f, { creating: false })
    expect(errors).toEqual({}); expect(values.steps).toEqual(['a', 'b']); expect(values.pattern).toEqual({ inhale: 4, hold_in: 2, exhale: 6 })
  })
  it('rejects zero inhale and out-of-range numbers', () => {
    const f = { ...emptyForm(br), title: 't', slug: 's', summary: 's', steps: 'x', 'pattern.inhale': '0', default_duration_seconds: '5' }
    const { errors } = fromForm(br, f, { creating: true }); expect(errors.pattern).toBeTruthy(); expect(errors.default_duration_seconds).toBeTruthy()
  })
  it('uppercases country, blank country is null (global)', () => {
    const r = tableCfg('resources')!
    expect(fromForm(r, { ...emptyForm(r), title: 'x', country_code: 'pk' }, { creating: false }).values.country_code).toBe('PK')
    expect(fromForm(r, { ...emptyForm(r), title: 'x', country_code: '' }, { creating: false }).values.country_code).toBeNull()
  })
  it('publish records reviewer and dates; faqs have no review columns', () => {
    const p = workflowPatch(art, 'publish', 'u1', '2026-10-09')
    expect(p).toMatchObject({ status: 'published', reviewer_id: 'u1', last_reviewed_at: '2026-10-09', next_review_at: '2027-10-09' })
    expect(workflowPatch(tableCfg('faqs')!, 'publish', 'u1')).toEqual({ status: 'published' })
    expect(workflowPatch(tableCfg('cms_pages')!, 'publish', 'u1', '2026-10-09')).toEqual({ status: 'published', last_reviewed_at: '2026-10-09' })
    expect(workflowPatch(art, 'unpublish', 'u1')).toEqual({ status: 'draft' })
  })
  it('emergency publish requires verification fields', () => {
    expect(workflowPatch(em, 'publish', 'u1', '2026-10-09')).toEqual({ verified: true, verified_at: '2026-10-09', verified_by: 'u1', published: true })
    expect(workflowPatch(em, 'unpublish', 'u1')).toEqual({ published: false })
  })
  it('plusYears handles leap day', () => { expect(plusYears('2028-02-29', 1)).toBe('2029-03-01') })
})
