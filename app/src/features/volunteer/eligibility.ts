import type { Module, Training, Volunteer } from '@/services/volunteer'

export interface Check { id: string; label: string; done: boolean; hint?: string }

/** Mirrors the database rule that gates "available". The database is the real gate; this explains it to the volunteer. */
export function eligibility(v: Volunteer, modules: Module[], training: Training[], supervisor: boolean): { checks: Check[]; eligible: boolean } {
  const required = modules.filter(m => m.required)
  const done = required.filter(m => training.find(t => t.module_id === m.id)?.status === 'completed').length
  const checks: Check[] = [
    { id: 'verified', label: 'Application approved by the Calming Corner team', done: v.verification === 'verified', hint: 'A team member reviews every application.' },
    { id: 'agreements', label: 'Code of conduct and safeguarding agreement accepted', done: !!v.safeguarding_agreed_at && !!v.code_of_conduct_agreed_at },
    { id: 'training', label: required.length === 0 ? 'Training (not published yet)' : `Required training completed (${done} of ${required.length})`, done: required.length > 0 && done === required.length,
      hint: required.length === 0 ? 'Training modules are being prepared with safeguarding staff.' : undefined },
    { id: 'supervisor', label: 'A supervisor has been assigned to you', done: supervisor, hint: 'The team assigns this after approval.' },
  ]
  return { checks, eligible: v.status !== 'suspended' && v.status !== 'under_review' && checks.every(c => c.done) }
}

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const statusText: Record<string, string> = {
  under_review: 'Application under review', available: 'Available', away: 'Away', offline: 'Offline', suspended: 'Paused by the team',
}
export const errorText = (e: unknown): string => ({
  volunteer_not_eligible: 'You can go available once your application is approved and you have accepted both agreements.',
  training_incomplete: 'Finish all required training first.',
  no_supervisor_assigned: 'A supervisor must be assigned to you first.',
  forbidden_status_change: 'Your status can only be changed by the team right now.',
  duplicate: 'You have already applied.',
  reason_required: 'Please give a reason (at least 5 characters).',
  supervisor_must_have_supervisor_role: 'That person is not a supervisor.',
}[String((e as Error)?.message)] ?? 'Something went wrong. Please try again.')
