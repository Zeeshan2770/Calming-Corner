import { supabase } from '@/lib/supabase'
import { sanitizeList } from '@/features/wellbeing/stats'
import type { ContactInput, JournalEntry, JournalInput, MoodEntry, NotificationPrefs, Profile, SafePlan, SavedItem, TrustedContact } from '@/types'

// Errors are deliberately generic: database/API details never reach the UI.
const fail = (): never => { throw new Error('request-failed') }
const db = () => { if (!supabase) throw new Error('not-configured'); return supabase }
function check<T>(r: { data: T | null; error: unknown }): T { if (r.error) fail(); return r.data as T }

// ---- profile ----
// Always filter by id: admins can read every profile through RLS, so an unfiltered maybeSingle() would fail for them.
export async function getProfile(userId: string): Promise<Profile | null> {
  return check(await db().from('profiles').select('display_name,preferred_language,country_code').eq('id', userId).maybeSingle())
}
export async function updateProfile(userId: string, p: Partial<Pick<Profile, 'display_name' | 'preferred_language' | 'country_code'>>) {
  check(await db().from('profiles').update({ ...p, display_name: p.display_name?.trim().slice(0, 60) || null }).eq('id', userId).select())
}

// ---- mood ----
export async function listMoods(sinceDate: string): Promise<MoodEntry[]> {
  return check(await db().from('mood_entries').select('id,entry_date,mood,stress,emotions,created_at').gte('entry_date', sinceDate).order('entry_date', { ascending: false }).order('created_at', { ascending: false })) ?? []
}
export async function addMood(userId: string, m: { entry_date: string; mood: number; stress: number | null; emotions: string[] }) {
  check(await db().from('mood_entries').insert({ user_id: userId, ...m, emotions: sanitizeList(m.emotions, 12, 30) }).select())
}
export async function deleteMood(id: string) { check(await db().from('mood_entries').delete().eq('id', id).select()) }

// ---- journal ----
const J = 'id,entry_date,what_happened,what_helped,what_made_harder,notes,created_at,updated_at'
export async function listJournal(): Promise<JournalEntry[]> {
  return check(await db().from('journal_entries').select(J).order('entry_date', { ascending: false }).order('created_at', { ascending: false })) ?? []
}
export async function getJournal(id: string): Promise<JournalEntry | null> {
  return check(await db().from('journal_entries').select(J).eq('id', id).maybeSingle())
}
const clean = (j: JournalInput): JournalInput => ({
  what_happened: j.what_happened?.trim() || null, what_helped: j.what_helped?.trim() || null,
  what_made_harder: j.what_made_harder?.trim() || null, notes: j.notes?.trim() || null,
})
export async function createJournal(userId: string, entryDate: string, j: JournalInput) {
  check(await db().from('journal_entries').insert({ user_id: userId, entry_date: entryDate, ...clean(j) }).select())
}
export async function updateJournal(id: string, j: JournalInput) { check(await db().from('journal_entries').update(clean(j)).eq('id', id).select()) }
export async function deleteJournal(id: string) { check(await db().from('journal_entries').delete().eq('id', id).select()) }

// ---- safe plan ----
export async function getSafePlan(): Promise<SafePlan | null> {
  return check(await db().from('safe_plans').select('helps_me,makes_harder,safe_places,support_preferences').maybeSingle())
}
export async function saveSafePlan(userId: string, p: SafePlan) {
  check(await db().from('safe_plans').upsert({
    user_id: userId, helps_me: sanitizeList(p.helps_me), makes_harder: sanitizeList(p.makes_harder), safe_places: sanitizeList(p.safe_places),
    support_preferences: p.support_preferences,
  }, { onConflict: 'user_id' }).select())
}

// ---- trusted contacts ----
const C = 'id,name,relationship,phone,email,notes,message_template'
export async function listContacts(): Promise<TrustedContact[]> {
  return check(await db().from('trusted_contacts').select(C).order('created_at')) ?? []
}
const cleanContact = (c: ContactInput) => ({
  ...c, name: c.name.trim(), phone: c.phone?.trim() || null, email: c.email?.trim() || null, notes: c.notes?.trim() || null,
})
export async function addContact(userId: string, c: ContactInput) { check(await db().from('trusted_contacts').insert({ user_id: userId, ...cleanContact(c) }).select()) }
export async function updateContact(id: string, c: ContactInput) { check(await db().from('trusted_contacts').update(cleanContact(c)).eq('id', id).select()) }
export async function deleteContact(id: string) { check(await db().from('trusted_contacts').delete().eq('id', id).select()) }

// ---- saved resources (articles/resources arrive in Phase 4; the plumbing is ready) ----
export async function listSaved(): Promise<SavedItem[]> {
  const rows = check(await db().from('saved_resources').select('id,resource_id,article_id').order('created_at', { ascending: false })) ?? []
  const rIds = rows.map(r => r.resource_id).filter(Boolean) as string[], aIds = rows.map(r => r.article_id).filter(Boolean) as string[]
  const [res, art] = await Promise.all([
    rIds.length ? db().from('resources').select('id,title,url,description').in('id', rIds) : Promise.resolve({ data: [], error: null }),
    aIds.length ? db().from('articles').select('id,title,slug,summary').in('id', aIds) : Promise.resolve({ data: [], error: null }),
  ])
  const rMap = new Map((check(res) as { id: string; title: string; url: string | null; description: string | null }[]).map(r => [r.id, r]))
  const aMap = new Map((check(art) as { id: string; title: string; slug: string; summary: string | null }[]).map(a => [a.id, a]))
  return rows.flatMap((r): SavedItem[] => {
    const res = r.resource_id ? rMap.get(r.resource_id) : undefined, a = r.article_id ? aMap.get(r.article_id) : undefined
    if (res) return [{ id: r.id, kind: 'resource', title: res.title, description: res.description, url: res.url, slug: null }]
    if (a) return [{ id: r.id, kind: 'article', title: a.title, description: a.summary, url: null, slug: a.slug }]
    return []   // item was unpublished: quietly hide it
  })
}
export async function unsave(id: string) { check(await db().from('saved_resources').delete().eq('id', id).select()) }

// ---- notification preferences ----
export async function getNotificationPrefs(): Promise<NotificationPrefs | null> {
  return check(await db().from('notification_preferences').select('training_reminders,system_messages,new_message_alerts,email_enabled').maybeSingle())
}
export async function saveNotificationPrefs(userId: string, p: NotificationPrefs) { check(await db().from('notification_preferences').upsert({ user_id: userId, ...p }, { onConflict: 'user_id' }).select()) }

// ---- your data: export and delete ----
export async function exportMyData(userId: string) {
  const [profile, mood, journal, plan, contacts] = await Promise.all([getProfile(userId), listMoods('1900-01-01'), listJournal(), getSafePlan(), listContacts()])
  return { exported_at: new Date().toISOString(), profile, mood_entries: mood, journal_entries: journal, safe_plan: plan, trusted_contacts: contacts }
}
export type DeleteError = 'last_super_admin' | 'reassign_volunteers_first' | 'unavailable'
export async function deleteMyAccount(): Promise<{ ok: true } | { ok: false; reason: DeleteError }> {
  const { data, error } = await db().functions.invoke('delete-account', { body: { confirm: 'DELETE' } })
  if (!error && data?.ok) return { ok: true }
  let reason: DeleteError = 'unavailable'
  try { const body = await (error as { context?: Response })?.context?.json?.(); if (body?.error === 'last_super_admin' || body?.error === 'reassign_volunteers_first') reason = body.error } catch { /* generic */ }
  return { ok: false, reason }
}
