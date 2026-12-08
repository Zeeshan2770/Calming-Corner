import { describe, expect, it } from 'vitest'
import { eligibility } from './eligibility'
import type { Module, Training, Volunteer } from '@/services/volunteer'

const v = (o: Partial<Volunteer> = {}): Volunteer => ({ user_id: 'u', display_name: 'Sam', bio: null, experience: null, interests: [], languages: [], status: 'offline', verification: 'verified', safeguarding_agreed_at: 'x', code_of_conduct_agreed_at: 'x', approved_at: 'x', ...o })
const m = (id: string, required = true): Module => ({ id, slug: id, title: id, description: null, content_md: null, required, sort_order: 1 })
const t = (id: string, status: Training['status']): Training => ({ module_id: id, status, completed_at: null })

describe('volunteer eligibility', () => {
  it('is eligible only when every check passes', () => {
    expect(eligibility(v(), [m('a')], [t('a', 'completed')], true).eligible).toBe(true)
    expect(eligibility(v({ verification: 'pending' }), [m('a')], [t('a', 'completed')], true).eligible).toBe(false)
    expect(eligibility(v(), [m('a')], [t('a', 'in_progress')], true).eligible).toBe(false)
    expect(eligibility(v(), [m('a')], [t('a', 'completed')], false).eligible).toBe(false)
    expect(eligibility(v({ code_of_conduct_agreed_at: null }), [m('a')], [t('a', 'completed')], true).eligible).toBe(false)
  })
  it('no published training means NOT eligible (matches the database)', () => {
    const r = eligibility(v(), [], [], true); expect(r.eligible).toBe(false); expect(r.checks.find(c => c.id === 'training')!.hint).toMatch(/prepared/)
  })
  it('optional modules do not block; suspended never eligible', () => {
    expect(eligibility(v(), [m('a'), m('b', false)], [t('a', 'completed')], true).eligible).toBe(true)
    expect(eligibility(v({ status: 'suspended' }), [m('a')], [t('a', 'completed')], true).eligible).toBe(false)
  })
})
