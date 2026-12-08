// Minimal in-memory stand-in for the Supabase REST/auth/functions endpoints, used ONLY to drive the UI in
// browser tests. It does not enforce RLS (that is tested against real Postgres in supabase/tests/run.mjs).
export const HOST = 'https://fake.supabase.test'
import { support, SUPPORT_TABLES } from './fake-support.mjs'
export const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'tester@example.com' }
export const mkUser = n => ({ id: `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`, email: `user${n}@example.com` })
const PK = { seo_overrides: 'path', system_settings: 'key', safe_plans: 'user_id', notification_preferences: 'user_id', profiles: 'id', volunteers: 'user_id', volunteer_training: 'user_id,module_id', volunteer_supervisors: 'volunteer_id' }
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')

export function session(u = USER) {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, exp, role: 'authenticated', aud: 'authenticated', email: u.email })}.sig`
  return { access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 31536000, expires_at: exp,
    user: { id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } }
}

export function createFake() {
  const db = {
    profiles: [{ id: USER.id, display_name: null, preferred_language: 'en', country_code: null }],
    mood_entries: [], journal_entries: [], safe_plans: [], trusted_contacts: [], saved_resources: [], resources: [], articles: [],
    notification_preferences: [], article_categories: [], resource_categories: [], faqs: [], user_roles: [], cms_pages: [], volunteers: [], volunteer_training_modules: [], volunteer_training: [], volunteer_availability: [], volunteer_supervisors: [], organizations: [], professionals: [], locations: [], professional_verifications: [], referral_requests: [], support_requests: [], support_sessions: [], support_messages: [], support_escalations: [], safeguarding_incidents: [], incident_notes: [], system_settings: [{ key: 'peer_chat_enabled', value: false, is_public: true }], seo_overrides: [], breathing_exercises: [], grounding_exercises: [], wellbeing_exercises: [],
    emergency_resources: [{ id: 'e1', country_code: 'PK', name: 'Test crisis line', kind: 'crisis_line', phone: '0000', sms: null, website: null, description: 'Fake', languages: [], hours: null, is_24_7: true, verified: true, verified_at: '2026-10-01', published: true }],
  }
  const calls = { requests: [], functions: [], rpc: [], audit: [], uploads: [] }
  const sup = support(db, calls)
  const flags = { deleteError: null, users: {} }

  const match = (row, params) => {
    for (const [k, v] of params) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue
      const dot = v.indexOf('.'), op = v.slice(0, dot), val = v.slice(dot + 1), cell = String(row[k] ?? '')
      if (op === 'eq' && cell !== val) return false
      if (op === 'gte' && !(cell >= val)) return false
      if (op === 'lte' && !(cell <= val)) return false
      if (op === 'in' && !val.slice(1, -1).split(',').includes(cell)) return false
    }
    return true
  }
  const order = (rows, spec) => {
    if (!spec) return rows
    const keys = spec.split(',').map(s => { const [c, d] = s.split('.'); return [c, d === 'desc' ? -1 : 1] })
    return [...rows].sort((a, b) => { for (const [c, d] of keys) { if (a[c] < b[c]) return -d; if (a[c] > b[c]) return d } return 0 })
  }
  const defaults = (table, r) => {
    const now = new Date().toISOString(), out = { ...r }
    if (!PK[table] || table === 'profiles') out.id ??= crypto.randomUUID()
    if (table === 'volunteers') { out.status ??= 'under_review'; out.verification ??= 'pending'; out.approved_at ??= null; out.interests ??= []; out.languages ??= [] }
    out.created_at ??= now
    if (['journal_entries', 'safe_plans', 'trusted_contacts', 'profiles'].includes(table)) out.updated_at ??= now
    if (table === 'mood_entries') { out.emotions ??= []; out.stress ??= null; out.entry_date ??= now.slice(0, 10) }
    if (['articles', 'resources', 'faqs', 'breathing_exercises', 'grounding_exercises', 'wellbeing_exercises', 'cms_pages', 'volunteer_training_modules'].includes(table)) out.status ??= 'draft'
    if (table === 'emergency_resources') { out.published ??= false; out.verified ??= false }
    if (table === 'support_requests') { out.status ??= 'waiting'; out.preference ??= 'volunteer'; out.note ??= null }
    if (table === 'safeguarding_incidents') { out.status ??= 'open'; out.assigned_to ??= null; out.resolution ??= null; out.volunteer_id ??= null; out.subject_user_id ??= null }
    if (table === 'professionals') { out.verification ??= 'pending'; out.published ??= false; out.cost_verified ??= false; out.verified_at ??= null; out.languages ??= []; out.age_groups ??= []; out.specialties ??= []; out.accepts_referrals ??= false; out.organization_id ??= null }
    if (table === 'organizations') { out.verification ??= 'pending'; out.published ??= false; out.verified_at ??= null }
    if (table === 'referral_requests') out.status ??= 'requested'
    if (table === 'professional_verifications') { out.status ??= 'pending'; out.notes ??= null }
    if (table === 'trusted_contacts') out.message_template ??= 'default message'
    return out
  }

  async function handle(route) {
    const req = route.request(), url = new URL(req.url()), method = req.method()
    calls.requests.push(`${method} ${url.pathname}${url.search}`)
    const json = (status, body, extra = {}) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', ...extra }, body: body === undefined ? '' : JSON.stringify(body) })
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })

    let uid = USER.id
    try { const tok = (req.headers()['authorization'] ?? '').replace('Bearer ', '').split('.')[1]; if (tok) uid = JSON.parse(Buffer.from(tok, 'base64url').toString()).sub ?? uid } catch { /* anonymous */ }
    if (url.pathname.startsWith('/auth/v1/')) { const me = [USER, ...Object.values(flags.users)].find(x => x.id === uid) ?? USER; return json(200, url.pathname.endsWith('/user') ? session(me).user : session(me)) }
    if (url.pathname.startsWith('/storage/v1/object/sign/')) return json(200, { signedURL: `${url.pathname.replace('/storage/v1', '')}?token=fake` })
    if (url.pathname.startsWith('/storage/v1/object/')) { calls.uploads.push({ path: url.pathname, size: (req.postDataBuffer() ?? Buffer.alloc(0)).length, uid }); return json(200, { Key: url.pathname }) }
    if (url.pathname.startsWith('/functions/v1/delete-account')) {
      calls.functions.push({ name: 'delete-account', body: req.postDataJSON() })
      return flags.deleteError ? json(409, { error: flags.deleteError }) : json(200, { ok: true })
    }
    const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/(.+)$/)
    if (rpc) {
      const body = req.postDataJSON(); calls.rpc.push({ name: rpc[1], body })
      if (rpc[1] === 'search_content') {   // published-only substring search, mirrors the real function's contract
        const t = String(body.q ?? '').toLowerCase(), hits = []
        if (t.length >= 2) {
          const add = (kind, table, titleF, snipF) => db[table].filter(r => r.status === 'published' && `${r[titleF]} ${r[snipF] ?? ''} ${r.body ?? ''}`.toLowerCase().includes(t))
            .forEach(r => hits.push({ kind, id: r.id, slug: r.slug ?? null, title: r[titleF], snippet: r[snipF] ?? null, rank: 1 }))
          add('article', 'articles', 'title', 'summary'); add('resource', 'resources', 'title', 'description'); add('faq', 'faqs', 'question', 'answer')
        }
        return json(200, hits)
      }
      const err = m => json(400, { code: 'P0001', message: m, details: null, hint: null })
      if (rpc[1] === 'approve_volunteer') {
        const v = db.volunteers.find(x => x.user_id === body.p_user); if (!v) return err('volunteer_not_found')
        Object.assign(v, { verification: 'verified', approved_at: new Date().toISOString(), approved_by: uid, status: v.status === 'under_review' ? 'offline' : v.status })
        db.user_roles.push({ user_id: v.user_id, role: 'volunteer' }); return json(200, null)
      }
      if (rpc[1] === 'suspend_volunteer') {   // mirrors migration 13: open conversations are handed to staff
        const isAdmin = db.user_roles.some(r => r.user_id === uid && ['admin', 'super_admin'].includes(r.role)), supervises = db.volunteer_supervisors.some(x => x.volunteer_id === body.p_user && x.supervisor_id === uid)
        if (!isAdmin && !supervises) return err('forbidden')
        if (!body.p_reason || body.p_reason.length < 5) return err('reason_required')
        const v = db.volunteers.find(x => x.user_id === body.p_user); if (v) v.status = 'suspended'
        for (const ss of db.support_sessions.filter(x => x.volunteer_id === body.p_user && ['assigned', 'active', 'paused'].includes(x.status))) {
          db.support_escalations.push({ id: crypto.randomUUID(), session_id: ss.id, raised_by: uid, severity: 'concern', reason: 'Volunteer access was paused: ' + body.p_reason, status: 'open', resolution_note: null, created_at: new Date().toISOString() })
          ss.status = 'escalated'; ss.escalated_at = new Date().toISOString()
        }
        return json(200, null)
      }
      if (rpc[1] === 'assign_volunteer_supervisor') {
        if (!db.user_roles.some(r => r.user_id === body.p_supervisor && r.role === 'supervisor')) return err('supervisor_must_have_supervisor_role')
        const ex = db.volunteer_supervisors.find(x => x.volunteer_id === body.p_volunteer)
        if (ex) ex.supervisor_id = body.p_supervisor; else db.volunteer_supervisors.push({ volunteer_id: body.p_volunteer, supervisor_id: body.p_supervisor }); return json(200, null)
      }
      const sr = sup.rpc(rpc[1], body, uid); if (sr) return json(sr.status, sr.body)
      return json(200, null)
    }

    const m = url.pathname.match(/^\/rest\/v1\/(.+)$/)
    if (!m || !db[m[1]]) return json(404, { message: 'not found' })
    const table = m[1], rows = db[table], params = [...url.searchParams], wantsObject = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object')
    const respondRows = list => {
      if (wantsObject) return list.length === 1 ? json(200, list[0]) : json(406, { code: 'PGRST116', details: `The result contains ${list.length} rows`, hint: null, message: 'JSON object requested, multiple (or no) rows returned' })
      return json(200, list)
    }

    if (method === 'HEAD') { const n = rows.filter(r => sup.visible(table, r, uid) && match(r, params)).length; return route.fulfill({ status: 200, headers: { ...cors, 'content-range': `*/${n}` } }) }
    if (method === 'GET') { let list = rows.filter(r => sup.visible(table, r, uid) && match(r, params)); list = order(list, url.searchParams.get('order')); const lim = url.searchParams.get('limit'); if (lim) list = list.slice(0, Number(lim)); return respondRows(list) }
    const violates = r => ['articles', 'resources'].includes(table) && r.status === 'published' && !(r.reviewer_id && r.last_reviewed_at)
    const dupe = r => (table === 'volunteers' && rows.some(x => x.user_id === r.user_id)) || ['articles', 'breathing_exercises', 'grounding_exercises', 'wellbeing_exercises', 'cms_pages'].includes(table) && r.slug && rows.some(x => x.slug === r.slug && x !== r)
    const bad = (status, code, message = 'constraint') => json(status, { code, message, details: null, hint: null })
    if (method === 'POST' && !url.pathname.includes('rpc')) {
      const peek = req.postDataJSON()
      for (const it of Array.isArray(peek) ? peek : [peek]) { const be = sup.beforeInsert(table, it, uid); if (be) return json(be.status, be.body); if (violates(it)) return bad(400, '23514'); if (dupe(it)) return bad(409, '23505') }
    }
    if (method === 'PATCH') {
      const patch = req.postDataJSON(), hit = rows.filter(r => sup.visible(table, r, uid) && match(r, params))
      if (hit.some(r => !sup.canPatch(table, r, patch, uid))) return json(403, sup.denied().body)
      for (const r of hit) { const t = sup.transformPatch(table, r, patch, uid); if (t.error) return json(t.error.status, t.error.body) }
      if (hit.some(r => violates({ ...r, ...patch }))) return bad(400, '23514')
      if (table === 'volunteers' && patch.status) for (const r of hit) {   // mirrors enforce_volunteer_rules
        if (['suspended', 'under_review'].includes(r.status) || ['suspended', 'under_review'].includes(patch.status)) return bad(400, 'P0001', 'forbidden_status_change')
        if (patch.status === 'available') {
          if (r.verification !== 'verified' || !r.safeguarding_agreed_at || !r.code_of_conduct_agreed_at) return bad(400, 'P0001', 'volunteer_not_eligible')
          const req_ = db.volunteer_training_modules.filter(m => m.required && m.status === 'published')
          if (!req_.length || !req_.every(m => db.volunteer_training.some(t => t.user_id === r.user_id && t.module_id === m.id && t.status === 'completed'))) return bad(400, 'P0001', 'training_incomplete')
          if (!db.volunteer_supervisors.some(x => x.volunteer_id === r.user_id)) return bad(400, 'P0001', 'no_supervisor_assigned')
        }
      }
    }
    if (method === 'POST') {
      const body = req.postDataJSON(), items = Array.isArray(body) ? body : [body], prefer = req.headers()['prefer'] ?? '', out = []
      for (const it of items) {
        const key = url.searchParams.get('on_conflict') ?? PK[table]
        const keys = key ? key.split(',') : [], existing = prefer.includes('merge-duplicates') && keys.length ? rows.find(r => keys.every(k => r[k] === it[k])) : null
        if (existing) { Object.assign(existing, it, { updated_at: new Date().toISOString() }); out.push(existing) } else { const row = defaults(table, it); rows.push(row); out.push(row) }
      }
      return json(201, prefer.includes('return=representation') ? (wantsObject ? out[0] : out) : undefined)
    }
    if (method === 'PATCH') {
      const patch = req.postDataJSON(), hit = rows.filter(r => sup.visible(table, r, uid) && match(r, params)); hit.forEach(r => Object.assign(r, sup.transformPatch(table, r, patch, uid).patch, { updated_at: new Date().toISOString() }))
      return json(200, hit)
    }
    if (method === 'DELETE') { const hit = rows.filter(r => sup.visible(table, r, uid) && match(r, params)); db[table] = rows.filter(r => !hit.includes(r)); return json(200, hit) }
    return json(405, { message: 'method not allowed' })
  }

  return {
    db, calls, flags,
    async install(ctx, { signedIn = true, user = USER } = {}) {
      flags.users[user.id] = user
      await ctx.route(`${HOST}/**`, handle)
      if (signedIn) await ctx.addInitScript(s => { try { localStorage.setItem('sb-fake-auth-token', JSON.stringify(s)) } catch { /* ignore */ } }, session(user))
    },
  }
}
