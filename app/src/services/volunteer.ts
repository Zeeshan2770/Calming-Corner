import { supabase } from '@/lib/supabase'

const db = () => { if (!supabase) throw new Error('not-configured'); return supabase }
export type VStatus = 'available' | 'away' | 'offline' | 'suspended' | 'under_review'
export type TStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_review'
export interface Volunteer {
  user_id: string; display_name: string; bio: string | null; experience: string | null; interests: string[]; languages: string[]
  status: VStatus; verification: 'pending' | 'verified' | 'rejected' | string; safeguarding_agreed_at: string | null; code_of_conduct_agreed_at: string | null; approved_at: string | null
}
export interface Module { id: string; slug: string; title: string; description: string | null; content_md: string | null; required: boolean; sort_order: number }
export interface Training { module_id: string; status: TStatus; completed_at: string | null }
export interface Slot { id: string; weekday: number; start_time: string; end_time: string; timezone: string }
export interface ApplyInput { display_name: string; bio: string; experience: string; interests: string[]; languages: string[] }

const CODES = ['volunteer_not_eligible', 'training_incomplete', 'no_supervisor_assigned', 'forbidden_status_change', 'forbidden_field', 'forbidden', 'reason_required', 'supervisor_must_have_supervisor_role', 'volunteer_not_found']
/** Database business-rule errors come back as exception text; keep only the known code. */
function fail(e: { message?: string; code?: string } | null): never {
  const m = String(e?.message ?? ''), hit = CODES.find(c => m.includes(c))
  throw new Error(hit ?? (e?.code === '23505' ? 'duplicate' : 'request-failed'))
}
function ok<T>(r: { data: T | null; error: { message?: string; code?: string } | null }): T { if (r.error) fail(r.error); return r.data as T }

const COLS = 'user_id,display_name,bio,experience,interests,languages,status,verification,safeguarding_agreed_at,code_of_conduct_agreed_at,approved_at'
// Every "mine" query filters by user id: admins and supervisors can read other rows through RLS, and an
// unfiltered maybeSingle() would fail for them.
export const getMyVolunteer = async (uid: string): Promise<Volunteer | null> => ok(await db().from('volunteers').select(COLS).eq('user_id', uid).maybeSingle())
export async function applyVolunteer(uid: string, i: ApplyInput) {
  const now = new Date().toISOString()
  ok(await db().from('volunteers').insert({ user_id: uid, ...clean(i), status: 'under_review', verification: 'pending', safeguarding_agreed_at: now, code_of_conduct_agreed_at: now }).select())
}
const clean = (i: ApplyInput) => ({ display_name: i.display_name.trim(), bio: i.bio.trim() || null, experience: i.experience.trim() || null, interests: i.interests, languages: i.languages })
export async function updateVolunteerProfile(uid: string, i: ApplyInput) { ok(await db().from('volunteers').update(clean(i)).eq('user_id', uid).select()) }
export async function setMyStatus(uid: string, status: 'available' | 'away' | 'offline') { ok(await db().from('volunteers').update({ status }).eq('user_id', uid).select()) }

export const listModules = async (): Promise<Module[]> => ok(await db().from('volunteer_training_modules').select('id,slug,title,description,content_md,required,sort_order').eq('status', 'published').order('sort_order')) ?? []
export const listMyTraining = async (uid: string): Promise<Training[]> => ok(await db().from('volunteer_training').select('module_id,status,completed_at').eq('user_id', uid)) ?? []
export async function setTraining(uid: string, moduleId: string, status: 'in_progress' | 'completed' | 'not_started') {
  ok(await db().from('volunteer_training').upsert({ user_id: uid, module_id: moduleId, status }, { onConflict: 'user_id,module_id' }).select())
}
export const listSlots = async (uid: string): Promise<Slot[]> => ok(await db().from('volunteer_availability').select('id,weekday,start_time,end_time,timezone').eq('user_id', uid).order('weekday').order('start_time')) ?? []
export async function addSlot(uid: string, s: { weekday: number; start_time: string; end_time: string }) {
  ok(await db().from('volunteer_availability').insert({ user_id: uid, ...s, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi' }).select())
}
export async function removeSlot(id: string) { ok(await db().from('volunteer_availability').delete().eq('id', id).select()) }
export const hasSupervisor = async (uid: string): Promise<boolean> => ((ok(await db().from('volunteer_supervisors').select('volunteer_id').eq('volunteer_id', uid)) as unknown[] | null) ?? []).length > 0

// ---- admin ----
export interface AdminVolunteer extends Volunteer { supervisor_id: string | null }
export interface Supervisor { user_id: string; name: string }
export async function adminListVolunteers(): Promise<AdminVolunteer[]> {
  const [v, s] = await Promise.all([
    db().from('volunteers').select(COLS).order('created_at', { ascending: false }),
    db().from('volunteer_supervisors').select('volunteer_id,supervisor_id'),
  ])
  const map = new Map((ok(s) as { volunteer_id: string; supervisor_id: string }[] ?? []).map(r => [r.volunteer_id, r.supervisor_id]))
  return ((ok(v) as Volunteer[]) ?? []).map(x => ({ ...x, supervisor_id: map.get(x.user_id) ?? null }))
}
export async function adminListSupervisors(): Promise<Supervisor[]> {
  const roles = (ok(await db().from('user_roles').select('user_id').eq('role', 'supervisor')) as { user_id: string }[] | null) ?? []
  if (!roles.length) return []
  const profs = (ok(await db().from('profiles').select('id,display_name').in('id', roles.map(r => r.user_id))) as { id: string; display_name: string | null }[] | null) ?? []
  const names = new Map(profs.map(p => [p.id, p.display_name]))
  return roles.map(r => ({ user_id: r.user_id, name: names.get(r.user_id) || `Supervisor ${r.user_id.slice(0, 8)}` }))
}
export const approveVolunteer = async (id: string) => { ok(await db().rpc('approve_volunteer', { p_user: id })) }
export const suspendVolunteer = async (id: string, reason: string) => { ok(await db().rpc('suspend_volunteer', { p_user: id, p_reason: reason })) }
export const assignSupervisor = async (v: string, s: string) => { ok(await db().rpc('assign_volunteer_supervisor', { p_volunteer: v, p_supervisor: s })) }
