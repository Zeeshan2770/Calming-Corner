import { supabase } from '@/lib/supabase'

const db = () => { if (!supabase) throw new Error('not-configured'); return supabase }
const CODES = ['too_many_open_requests', 'peer_support_disabled', 'volunteer_at_capacity', 'request_unavailable', 'cannot_claim_own_request', 'invalid_transition',
  'reason_required', 'note_required', 'no_open_escalation', 'no_supervisor_assigned', 'forbidden', 'row-level security']
function fail(e: { message?: string } | null): never {
  const m = String(e?.message ?? ''), hit = CODES.find(c => m.includes(c))
  throw new Error(hit ?? 'request-failed')
}
function ok<T>(r: { data: T | null; error: { message?: string } | null }): T { if (r.error) fail(r.error); return r.data as T }

export type SStatus = 'waiting' | 'assigned' | 'active' | 'paused' | 'escalated' | 'completed' | 'closed'
export const CATEGORIES = [['anxiety_stress', 'Worry or stress'], ['feeling_low', 'Feeling low'], ['lonely', 'Feeling lonely'], ['academic_pressure', 'Study or exam pressure'], ['family', 'Family'], ['relationships', 'Relationships'], ['bullying', 'Bullying'], ['not_sure', "I'm not sure"], ['other', 'Something else']] as const
export const PREFERENCES = [['volunteer', 'A trained peer support volunteer'], ['text', 'Text-based support'], ['trusted_person', 'Help reaching someone I trust'], ['professional', 'Help finding a professional']] as const
export interface Request { id: string; category: string; preference: string; note: string | null; status: SStatus; created_at: string }
export interface Session { id: string; request_id: string; user_id: string; volunteer_id: string; supervisor_id: string; volunteer_alias: string; status: SStatus; created_at: string; started_at: string | null; ended_at: string | null; escalated_at: string | null }
export interface Message { id: string; session_id: string; sender_id: string; body: string; created_at: string }
export interface Waiting { id: string; category: string; preference: string; created_at: string }
export interface Escalation { id: string; session_id: string; raised_by: string; severity: 'concern' | 'urgent' | 'emergency'; reason: string; status: 'open' | 'acknowledged' | 'resolved'; resolution_note: string | null; created_at: string }

export async function peerChatEnabled(): Promise<boolean> {
  const r = await db().from('system_settings').select('value').eq('key', 'peer_chat_enabled').maybeSingle()
  return !r.error && (r.data as { value?: unknown } | null)?.value === true
}
export const createRequest = async (uid: string, i: { category: string; preference: string; note: string }) =>
  ok(await db().from('support_requests').insert({ user_id: uid, category: i.category, preference: i.preference, note: i.note.trim() || null }).select().single()) as Request
export const listMyRequests = async (): Promise<Request[]> => ok(await db().from('support_requests').select('id,category,preference,note,status,created_at').order('created_at', { ascending: false })) ?? []
export const cancelRequest = async (id: string) => { ok(await db().from('support_requests').update({ status: 'closed' }).eq('id', id).select()) }
const SCOLS = 'id,request_id,user_id,volunteer_id,supervisor_id,volunteer_alias,status,created_at,started_at,ended_at,escalated_at'
export const listSessions = async (): Promise<Session[]> => ok(await db().from('support_sessions').select(SCOLS).order('created_at', { ascending: false })) ?? []
export const getSession = async (id: string): Promise<Session | null> => ok(await db().from('support_sessions').select(SCOLS).eq('id', id).maybeSingle())
export const listMessages = async (sid: string): Promise<Message[]> => ok(await db().from('support_messages').select('id,session_id,sender_id,body,created_at').eq('session_id', sid).order('created_at')) ?? []
export const sendMessage = async (uid: string, sid: string, body: string) => { ok(await db().from('support_messages').insert({ session_id: sid, sender_id: uid, body: body.trim() }).select()) }
export const setSessionStatus = async (sid: string, status: SStatus) => { ok(await db().rpc('set_session_status', { p_session: sid, p_status: status })) }
export const escalate = async (sid: string, severity: Escalation['severity'], reason: string) => ok(await db().rpc('escalate_session', { p_session: sid, p_severity: severity, p_reason: reason })) as string

export const listWaiting = async (): Promise<Waiting[]> => ok(await db().rpc('list_waiting_requests')) ?? []
export const claim = async (id: string) => ok(await db().rpc('claim_support_request', { p_request: id })) as string

// ---- supervisor / safeguarding ----
export const listEscalations = async (): Promise<Escalation[]> => ok(await db().from('support_escalations').select('id,session_id,raised_by,severity,reason,status,resolution_note,created_at').order('created_at', { ascending: false })) ?? []
export const ackEscalation = async (id: string) => { ok(await db().rpc('acknowledge_escalation', { p_escalation: id })) }
export const resolveEscalation = async (id: string, note: string, next: 'active' | 'completed' | 'closed') => { ok(await db().rpc('resolve_escalation', { p_escalation: id, p_note: note, p_session_status: next })) }
export const staffRead = async (sid: string, reason: string): Promise<Message[]> => ok(await db().rpc('staff_read_session_messages', { p_session: sid, p_reason: reason })) ?? []

export interface Incident { id: string; reported_by: string | null; session_id: string | null; volunteer_id: string | null; category: string; severity: 'low' | 'medium' | 'high' | 'critical'; description: string; status: 'open' | 'triage' | 'investigating' | 'resolved' | 'closed'; assigned_to: string | null; resolution: string | null; created_at: string }
export interface Note { id: string; incident_id: string; author_id: string | null; note: string; created_at: string }
export const INCIDENT_CATEGORIES = [['user_safety', 'Someone may be unsafe'], ['volunteer_conduct', 'A volunteer\'s conduct'], ['privacy_breach', 'A privacy problem'], ['boundary_violation', 'Boundaries were crossed'], ['other', 'Something else']] as const
export const reportIncident = async (uid: string, i: { category: string; severity: string; description: string; session_id?: string | null }) => {
  ok(await db().from('safeguarding_incidents').insert({ reported_by: uid, category: i.category, severity: i.severity, description: i.description.trim(), session_id: i.session_id ?? null }))   // no .select(): reporters may not be allowed to read back staff-only fields
}
const ICOLS = 'id,reported_by,session_id,volunteer_id,category,severity,description,status,assigned_to,resolution,created_at'
export const listIncidents = async (): Promise<Incident[]> => ok(await db().from('safeguarding_incidents').select(ICOLS).order('created_at', { ascending: false })) ?? []
export const getIncident = async (id: string): Promise<Incident | null> => ok(await db().from('safeguarding_incidents').select(ICOLS).eq('id', id).maybeSingle())
export const updateIncident = async (id: string, patch: Partial<Pick<Incident, 'status' | 'assigned_to' | 'resolution'>>) => { ok(await db().from('safeguarding_incidents').update(patch).eq('id', id).select()) }
export const listNotes = async (id: string): Promise<Note[]> => ok(await db().from('incident_notes').select('id,incident_id,author_id,note,created_at').eq('incident_id', id).order('created_at')) ?? []
export const addNote = async (uid: string, id: string, note: string) => { ok(await db().from('incident_notes').insert({ incident_id: id, author_id: uid, note: note.trim() }).select()) }

// ---- supervision ----
export interface Supervised { user_id: string; display_name: string; status: string; verification: string }
export const listSupervised = async (): Promise<Supervised[]> => {
  const mine = ok(await db().from('volunteer_supervisors').select('volunteer_id')) as { volunteer_id: string }[] | null
  if (!mine?.length) return []
  return ok(await db().from('volunteers').select('user_id,display_name,status,verification').in('user_id', mine.map(m => m.volunteer_id))) ?? []
}
export interface TrainingRow { user_id: string; module_id: string; status: string; reviewer_id: string | null }
export const listSupervisedTraining = async (): Promise<TrainingRow[]> => ok(await db().from('volunteer_training').select('user_id,module_id,status,reviewer_id')) ?? []
export const reviewTraining = async (uid: string, volunteer: string, module: string, status: 'completed' | 'in_progress' | 'needs_review') => {
  ok(await db().from('volunteer_training').update({ status, reviewer_id: uid }).eq('user_id', volunteer).eq('module_id', module).select())
}

// ---- admin switch ----
export interface Readiness { published_hotlines: number; supervisors: number; published_training: number; available_volunteers: number; safeguarding_staff: number }
export async function readiness(): Promise<Readiness> {
  const c = async (t: string, f: (q: any) => any) => { const r = await f(db().from(t).select('*', { count: 'exact', head: true })); if (r.error) fail(r.error); return (r.count ?? 0) as number } // eslint-disable-line @typescript-eslint/no-explicit-any
  const [h, s, t, a, g] = await Promise.all([
    c('emergency_resources', q => q.eq('published', true).eq('verified', true)), c('user_roles', q => q.eq('role', 'supervisor')),
    c('volunteer_training_modules', q => q.eq('status', 'published').eq('required', true)), c('volunteers', q => q.eq('status', 'available')),
    c('user_roles', q => q.eq('role', 'safeguarding_admin')),
  ])
  return { published_hotlines: h, supervisors: s, published_training: t, available_volunteers: a, safeguarding_staff: g }
}
export async function setPeerChat(uid: string, on: boolean) {
  ok(await db().from('system_settings').update({ value: on, updated_by: uid }).eq('key', 'peer_chat_enabled').select())
}
export interface ModuleTitle { id: string; title: string; required: boolean }
export const listModuleTitles = async (): Promise<ModuleTitle[]> => ok(await db().from('volunteer_training_modules').select('id,title,required').eq('status', 'published').order('sort_order')) ?? []
export const suspend = async (id: string, reason: string) => { ok(await db().rpc('suspend_volunteer', { p_user: id, p_reason: reason })) }
