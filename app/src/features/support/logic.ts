import type { Readiness, Session, SStatus } from '@/services/support'

/** What the person can do with a session, by role and state. Mirrors set_session_status; the database is the real gate. */
export const NEXT: Record<SStatus, SStatus[]> = {
  waiting: [], assigned: ['active', 'closed'], active: ['paused', 'completed'], paused: ['active', 'completed'], escalated: [], completed: ['closed'], closed: [],
}
export const canWrite = (s: SStatus) => s === 'assigned' || s === 'active' || s === 'escalated'
export const isOpen = (s: SStatus) => !['completed', 'closed', 'waiting'].includes(s)

export const sessionLabel: Record<SStatus, string> = {
  waiting: 'Waiting for a volunteer', assigned: 'A volunteer is ready', active: 'Conversation in progress', paused: 'Paused', escalated: 'A team member is looking after this conversation', completed: 'Ended', closed: 'Closed',
}

/** Every requirement must hold before an admin can switch live chat on. */
export function readinessChecks(r: Readiness) {
  const checks = [
    { id: 'hotlines', done: r.published_hotlines > 0, label: 'Verified emergency numbers are published', detail: `${r.published_hotlines} published` },
    { id: 'training', done: r.published_training > 0, label: 'Required volunteer training is published', detail: `${r.published_training} required modules` },
    { id: 'supervisors', done: r.supervisors > 0, label: 'At least one supervisor exists', detail: `${r.supervisors} supervisors` },
    { id: 'safeguarding', done: r.safeguarding_staff > 0, label: 'At least one safeguarding staff member exists', detail: `${r.safeguarding_staff} staff` },
    { id: 'volunteers', done: r.available_volunteers > 0, label: 'At least one approved, trained, supervised volunteer is available', detail: `${r.available_volunteers} available` },
  ]
  return { checks, ready: checks.every(c => c.done) }
}

export const isMine = (s: Session, uid: string) => s.user_id === uid ? 'user' : s.volunteer_id === uid ? 'volunteer' : s.supervisor_id === uid ? 'supervisor' : 'none'
export const errorText = (e: unknown): string => ({
  too_many_open_requests: 'You already have open requests. Please wait for one to finish or cancel it.',
  peer_support_disabled: 'Peer chat is not open right now.',
  volunteer_at_capacity: 'You are at your limit of open conversations.',
  request_unavailable: 'Someone else has already taken that request.',
  invalid_transition: "That isn't possible right now.",
  reason_required: 'Please give a clear reason (at least 10 characters).',
  note_required: 'Please add a short note.',
  no_open_escalation: 'There is no open escalation for this conversation, so its messages cannot be opened.',
  no_supervisor_assigned: 'A supervisor must be assigned first.',
  forbidden: "You don't have access to do that.",
  'row-level security': "That isn't allowed right now.",
}[String((e as Error)?.message)] ?? 'Something went wrong. Please try again.')
