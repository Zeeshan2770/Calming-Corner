import { supabase } from '@/lib/supabase'

const db = () => { if (!supabase) throw new Error('not-configured'); return supabase }
const CODES = ['too_many_open_referrals', 'row-level security', 'violates check constraint', 'duplicate key', 'forbidden_field', 'forbidden', 'professional_not_found']
function fail(e: { message?: string } | null): never { const m = String(e?.message ?? ''); throw new Error(CODES.find(c => m.includes(c)) ?? 'request-failed') }
function ok<T>(r: { data: T | null; error: { message?: string } | null }): T { if (r.error) fail(r.error); return r.data as T }

export const PRO_KINDS = [['psychologist', 'Psychologist'], ['psychiatrist', 'Psychiatrist'], ['counsellor', 'Counsellor'], ['school_counsellor', 'School counsellor'], ['other', 'Other']] as const
export const ORG_KINDS = [['hospital', 'Hospital'], ['clinic', 'Clinic'], ['mental_health_org', 'Mental health organization'], ['school_counselling', 'School counselling'], ['crisis_service', 'Crisis service'], ['other', 'Other']] as const
export const AGE_GROUPS = [['children', 'Children'], ['teens', 'Teens'], ['young_adults', 'Young adults'], ['adults', 'Adults'], ['older_adults', 'Older adults']] as const
export const label = (list: readonly (readonly [string, string])[], v: string) => list.find(x => x[0] === v)?.[1] ?? v

export interface Pro {
  id: string; display_name: string; kind: string; bio: string | null; languages: string[]; age_groups: string[]; specialties: string[]
  cost_info: string | null; cost_verified: boolean; contact_email: string | null; contact_phone: string | null; website: string | null
  accepts_referrals: boolean; verified_at: string | null; organization_id: string | null
}
export interface Org { id: string; name: string; kind: string; description: string | null; website: string | null; contact_phone: string | null; contact_email: string | null; verified_at: string | null }
export interface Loc { id: string; organization_id: string | null; professional_id: string | null; country_code: string; city: string | null; address: string | null; in_person: boolean; online: boolean }

const PCOLS = 'id,display_name,kind,bio,languages,age_groups,specialties,cost_info,cost_verified,contact_email,contact_phone,website,accepts_referrals,verified_at,organization_id'
const OCOLS = 'id,name,kind,description,website,contact_phone,contact_email,verified_at'
const LCOLS = 'id,organization_id,professional_id,country_code,city,address,in_person,online'
// Public pages always filter published = true: admins can read unpublished rows through RLS and must not see them here either.
export const listPros = async (): Promise<Pro[]> => ok(await db().from('professionals').select(PCOLS).eq('published', true).order('display_name')) ?? []
export const listOrgs = async (): Promise<Org[]> => ok(await db().from('organizations').select(OCOLS).eq('published', true).order('name')) ?? []
export const getPro = async (id: string): Promise<Pro | null> => ok(await db().from('professionals').select(PCOLS).eq('id', id).eq('published', true).maybeSingle())
export const getOrg = async (id: string): Promise<Org | null> => ok(await db().from('organizations').select(OCOLS).eq('id', id).eq('published', true).maybeSingle())
export const listPublicLocations = async (): Promise<Loc[]> => ok(await db().from('locations').select(LCOLS)) ?? []

export interface Referral { id: string; professional_id: string | null; message: string | null; status: 'requested' | 'accepted' | 'declined' | 'completed'; created_at: string }
export const createReferral = async (uid: string, professionalId: string, message: string) => {
  ok(await db().from('referral_requests').insert({ user_id: uid, professional_id: professionalId, message: message.trim() || null, consent_to_share: true }))
}
export const listMyReferrals = async (uid: string): Promise<Referral[]> => ok(await db().from('referral_requests').select('id,professional_id,message,status,created_at').eq('user_id', uid).order('created_at', { ascending: false })) ?? []

// ---- the professional's own portal ----
export type Verification = 'unverified' | 'pending' | 'verified' | 'rejected'
export interface MyPro extends Pro { user_id: string; verification: Verification; published: boolean }
export interface ProInput { display_name: string; kind: string; bio: string; languages: string[]; age_groups: string[]; specialties: string[]; cost_info: string; contact_email: string; contact_phone: string; website: string; accepts_referrals: boolean }
const clean = (i: ProInput) => ({ ...i, display_name: i.display_name.trim(), bio: i.bio.trim() || null, cost_info: i.cost_info.trim() || null, contact_email: i.contact_email.trim() || null, contact_phone: i.contact_phone.trim() || null, website: i.website.trim() || null })
const MCOLS = `${PCOLS},user_id,verification,published`
export const getMyPro = async (uid: string): Promise<MyPro | null> => ok(await db().from('professionals').select(MCOLS).eq('user_id', uid).maybeSingle())
export const createPro = async (uid: string, i: ProInput) => { ok(await db().from('professionals').insert({ user_id: uid, ...clean(i) }).select()) }
export const updatePro = async (id: string, i: ProInput) => { ok(await db().from('professionals').update(clean(i)).eq('id', id).select()) }
export const listMyLocations = async (proId: string): Promise<Loc[]> => ok(await db().from('locations').select(LCOLS).eq('professional_id', proId)) ?? []
export const addLocation = async (owner: { professional_id?: string; organization_id?: string }, l: { country_code: string; city: string; address: string; in_person: boolean; online: boolean }) => {
  ok(await db().from('locations').insert({ ...owner, country_code: l.country_code.toUpperCase(), city: l.city.trim() || null, address: l.address.trim() || null, in_person: l.in_person, online: l.online }).select())
}
export const listOrgLocations = async (orgId: string): Promise<Loc[]> => ok(await db().from('locations').select(LCOLS).eq('organization_id', orgId)) ?? []
export const removeLocation = async (id: string) => { ok(await db().from('locations').delete().eq('id', id).select()) }

export interface Evidence { id: string; professional_id: string; evidence_type: string; licence_number: string | null; issuing_body: string | null; document_path: string | null; status: Verification; notes: string | null; created_at: string }
export const EVIDENCE_TYPES = [['licence', 'Professional licence'], ['registration', 'Registration with a professional body'], ['employer_letter', 'Letter from an employer'], ['other', 'Other']] as const
export const ACCEPTED_DOCS = { types: ['application/pdf', 'image/jpeg', 'image/png'], maxBytes: 15 * 1024 * 1024 }
export const checkDoc = (f: { type: string; size: number }): string | null =>
  !ACCEPTED_DOCS.types.includes(f.type) ? 'Please choose a PDF, JPG or PNG file.' : f.size > ACCEPTED_DOCS.maxBytes ? 'The file is larger than 15 MB.' : null
export const listMyEvidence = async (proId: string): Promise<Evidence[]> => ok(await db().from('professional_verifications').select('id,professional_id,evidence_type,licence_number,issuing_body,document_path,status,notes,created_at').eq('professional_id', proId).order('created_at', { ascending: false })) ?? []
export async function submitEvidence(uid: string, proId: string, e: { evidence_type: string; licence_number: string; issuing_body: string }, file: File | null) {
  let path: string | null = null
  if (file) {
    const bad = checkDoc(file); if (bad) throw new Error('bad-file')
    path = `${uid}/${crypto.randomUUID()}.${file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg'}`   // folder = user id, as the storage policy requires
    const up = await db().storage.from('verification-docs').upload(path, file, { contentType: file.type, upsert: false })
    if (up.error) throw new Error('upload-failed')
  }
  ok(await db().from('professional_verifications').insert({ professional_id: proId, submitted_by: uid, evidence_type: e.evidence_type, licence_number: e.licence_number.trim() || null, issuing_body: e.issuing_body.trim() || null, document_path: path }).select())
}
export interface InReferral extends Referral { }
export const listIncomingReferrals = async (proId: string): Promise<InReferral[]> => ok(await db().from('referral_requests').select('id,professional_id,message,status,created_at').eq('professional_id', proId).order('created_at', { ascending: false })) ?? []
export const setReferralStatus = async (id: string, status: 'accepted' | 'declined' | 'completed') => { ok(await db().from('referral_requests').update({ status }).eq('id', id).select()) }

// ---- admin ----
export interface AdminPro extends MyPro { created_at: string }
export const adminListPros = async (): Promise<AdminPro[]> => ok(await db().from('professionals').select(`${MCOLS},created_at`).order('created_at', { ascending: false })) ?? []
export const adminListEvidence = async (): Promise<Evidence[]> => ok(await db().from('professional_verifications').select('id,professional_id,evidence_type,licence_number,issuing_body,document_path,status,notes,created_at').order('created_at', { ascending: false })) ?? []
export const approvePro = async (id: string) => { ok(await db().rpc('approve_professional', { p_professional: id })) }
export const rejectPro = async (id: string, note: string) => {
  ok(await db().from('professionals').update({ verification: 'rejected', published: false }).eq('id', id).select())
  ok(await db().from('professional_verifications').update({ status: 'rejected', notes: note.trim() || null, reviewed_at: new Date().toISOString() }).eq('professional_id', id).eq('status', 'pending').select())
}
export const setPublished = async (id: string, published: boolean, costVerified?: boolean) => {
  ok(await db().from('professionals').update({ published, ...(costVerified === undefined ? {} : { cost_verified: costVerified }) }).eq('id', id).select())
}
export async function evidenceUrl(path: string): Promise<string> {
  const r = await db().storage.from('verification-docs').createSignedUrl(path, 300)   // short-lived link, admin only
  if (r.error || !r.data) throw new Error('request-failed'); return r.data.signedUrl
}
