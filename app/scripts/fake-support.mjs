// Support-system behaviour for the fake API: mirrors the SQL rules in migrations 06-08 and 13 closely enough to drive the UI.
// Row visibility imitates RLS for the tables that carry private conversations. The real rules are tested in supabase/tests/run.mjs.
export const SUPPORT_TABLES = ['support_requests', 'support_sessions', 'support_messages', 'support_escalations', 'safeguarding_incidents', 'incident_notes', 'system_settings']

export function support(db, calls) {
  const roles = uid => db.user_roles.filter(r => r.user_id === uid).map(r => r.role)
  const has = (uid, ...rs) => roles(uid).some(r => rs.includes(r))
  const safe = uid => has(uid, 'safeguarding_admin', 'admin', 'super_admin')
  const chatOn = () => db.system_settings.find(s => s.key === 'peer_chat_enabled')?.value === true
  const audit = (action, entity, extra) => calls.audit.push({ action, entity, ...extra })
  const err = m => ({ status: 400, body: { code: 'P0001', message: m, details: null, hint: null } })
  const okr = body => ({ status: 200, body: body ?? null })
  const sess = id => db.support_sessions.find(s => s.id === id)
  const OPEN = ['assigned', 'active', 'paused', 'escalated']

  const visible = (table, r, uid) => {
    switch (table) {
      case 'user_roles': return r.user_id === uid || has(uid, 'admin', 'super_admin')
      case 'profiles': return r.id === uid || has(uid, 'admin', 'super_admin')
      case 'volunteers': return r.user_id === uid || has(uid, 'admin', 'super_admin') || db.volunteer_supervisors.some(x => x.volunteer_id === r.user_id && x.supervisor_id === uid)
      case 'volunteer_supervisors': return r.volunteer_id === uid || r.supervisor_id === uid || has(uid, 'admin', 'super_admin')
      case 'volunteer_training': return r.user_id === uid || has(uid, 'admin', 'super_admin') || db.volunteer_supervisors.some(x => x.volunteer_id === r.user_id && x.supervisor_id === uid)
      case 'support_requests': return r.user_id === uid
      case 'support_sessions': return [r.user_id, r.volunteer_id, r.supervisor_id].includes(uid) || (r.status === 'escalated' && safe(uid))
      case 'support_messages': { const s = sess(r.session_id); return !!s && [s.user_id, s.volunteer_id].includes(uid) }   // no staff policy, by design
      case 'support_escalations': { const s = sess(r.session_id); return r.raised_by === uid || s?.supervisor_id === uid || safe(uid) }
      case 'safeguarding_incidents': return r.reported_by === uid || safe(uid) || (r.volunteer_id && db.volunteer_supervisors.some(x => x.volunteer_id === r.volunteer_id && x.supervisor_id === uid))
      case 'incident_notes': return safe(uid)
      case 'professionals': return r.published || r.user_id === uid || has(uid, 'admin', 'super_admin')
      case 'organizations': return r.published || has(uid, 'admin', 'super_admin')
      case 'locations': { const pub = r.organization_id ? db.organizations.find(o => o.id === r.organization_id)?.published : db.professionals.find(x => x.id === r.professional_id)?.published
        const own = db.professionals.find(x => x.id === r.professional_id)?.user_id === uid; return !!pub || own || has(uid, 'admin', 'super_admin') }
      case 'professional_verifications': return has(uid, 'admin', 'super_admin') || db.professionals.find(x => x.id === r.professional_id)?.user_id === uid
      case 'referral_requests': return r.user_id === uid || db.professionals.find(x => x.id === r.professional_id)?.user_id === uid
      default: return true
    }
  }
  const denied = () => ({ status: 403, body: { code: '42501', message: 'new row violates row-level security policy', details: null, hint: null } })
  /** returns an error response or null */
  const beforeInsert = (table, it, uid) => {
    if (table === 'support_requests') {
      if (it.user_id !== uid || !chatOn()) return denied()
      if (db.support_requests.filter(r => r.user_id === uid && OPEN.concat('waiting').includes(r.status)).length >= 2) return { status: 400, body: { code: 'P0001', message: 'too_many_open_requests' } }
    }
    if (table === 'support_messages') {
      const s = sess(it.session_id), v = db.volunteers.find(x => x.user_id === uid)
      if (it.sender_id !== uid || !s || ![s.user_id, s.volunteer_id].includes(uid) || !['assigned', 'active', 'escalated'].includes(s.status)) return denied()
      if (uid === s.volunteer_id && v && ['suspended', 'under_review'].includes(v.status)) return denied()
    }
    if (table === 'professionals' && !has(uid, 'admin', 'super_admin') && (it.user_id !== uid || it.verification !== 'pending' && it.verification !== undefined || it.published)) return denied()
    if (table === 'professionals' && db.professionals.some(x => x.user_id === it.user_id)) return { status: 409, body: { code: '23505', message: 'duplicate key value violates unique constraint' } }
    if (table === 'referral_requests') {
      const p = db.professionals.find(x => x.id === it.professional_id)
      if (it.user_id !== uid || !it.consent_to_share || !p || !p.published || !p.accepts_referrals || !p.user_id) return denied()
      if (db.referral_requests.filter(r => r.user_id === uid && r.status === 'requested').length >= 5) return { status: 400, body: { code: 'P0001', message: 'too_many_open_referrals' } }
    }
    if (table === 'professional_verifications' && db.professionals.find(x => x.id === it.professional_id)?.user_id !== uid) return denied()
    if (table === 'locations') { const own = db.professionals.find(x => x.id === it.professional_id)?.user_id === uid; if (!own && !has(uid, 'admin', 'super_admin')) return denied() }
    if (table === 'safeguarding_incidents' && (it.reported_by !== uid || (it.description ?? '').length < 10)) return denied()
    if (table === 'incident_notes' && !safe(uid)) return denied()
    return null
  }
  const canPatch = (table, r, patch, uid) => {
    if (table === 'support_requests') return r.user_id === uid && r.status === 'waiting' && patch.status === 'closed'
    if (table === 'safeguarding_incidents') return safe(uid)
    if (table === 'referral_requests') return db.professionals.find(x => x.id === r.professional_id)?.user_id === uid && Object.keys(patch).every(k => k === 'status')
    if (table === 'professionals') return r.user_id === uid || has(uid, 'admin', 'super_admin')
    return true
  }
  const adminOnly = ['verification', 'verified_at', 'verified_by', 'published', 'user_id', 'cost_verified']
  const content = ['display_name', 'kind', 'bio', 'specialties', 'cost_info', 'contact_email', 'contact_phone', 'website', 'languages', 'age_groups', 'organization_id']
  /** returns {error} or {patch}; mirrors guard_professional_update + reset_listing_on_edit */
  const transformPatch = (table, r, patch, uid) => {
    if (table !== 'professionals' || has(uid, 'admin', 'super_admin')) return { patch }
    if (adminOnly.some(k => k in patch && patch[k] !== r[k])) return { error: { status: 400, body: { code: 'P0001', message: 'forbidden_field' } } }
    const out = { ...patch }
    if (r.published && content.some(k => k in patch && JSON.stringify(patch[k]) !== JSON.stringify(r[k]))) { out.published = false; out.cost_verified = false }
    return { patch: out }
  }

  function rpc(name, body, uid) {
    switch (name) {
      case 'list_waiting_requests': {
        const v = db.volunteers.find(x => x.user_id === uid)
        if (!chatOn()) return okr([])
        if (!v || v.status !== 'available' || v.verification !== 'verified' || !has(uid, 'volunteer')) return err('forbidden')
        return okr(db.support_requests.filter(r => r.status === 'waiting' && r.user_id !== uid).map(r => ({ id: r.id, category: r.category, preference: r.preference, created_at: r.created_at })))
      }
      case 'claim_support_request': {
        const v = db.volunteers.find(x => x.user_id === uid)
        if (!chatOn()) return err('peer_support_disabled')
        if (!v || v.status !== 'available' || v.verification !== 'verified' || !has(uid, 'volunteer')) return err('forbidden')
        const sup = db.volunteer_supervisors.find(x => x.volunteer_id === uid); if (!sup) return err('no_supervisor_assigned')
        if (db.support_sessions.filter(s => s.volunteer_id === uid && OPEN.includes(s.status)).length >= 3) return err('volunteer_at_capacity')
        const r = db.support_requests.find(x => x.id === body.p_request && x.status === 'waiting'); if (!r) return err('request_unavailable')
        const s = { id: crypto.randomUUID(), request_id: r.id, user_id: r.user_id, volunteer_id: uid, supervisor_id: sup.supervisor_id, volunteer_alias: v.display_name, status: 'assigned', created_at: new Date().toISOString(), started_at: null, ended_at: null, escalated_at: null }
        db.support_sessions.push(s); r.status = 'assigned'; audit('support.claimed', s.id); return okr(s.id)
      }
      case 'set_session_status': {
        const s = sess(body.p_session); if (!s || ![s.user_id, s.volunteer_id].includes(uid)) return err('forbidden')
        const ok = (s.status === 'assigned' && ['active', 'closed'].includes(body.p_status)) || (s.status === 'active' && ['paused', 'completed'].includes(body.p_status)) || (s.status === 'paused' && ['active', 'completed'].includes(body.p_status)) || (s.status === 'completed' && body.p_status === 'closed')
        if (!ok) return err('invalid_transition')
        s.status = body.p_status; if (body.p_status === 'active') s.started_at ??= new Date().toISOString()
        if (['completed', 'closed'].includes(body.p_status)) { s.ended_at = new Date().toISOString(); const r = db.support_requests.find(x => x.id === s.request_id); if (r) r.status = body.p_status }
        audit('support.status_changed', s.id, { to: body.p_status }); return okr()
      }
      case 'escalate_session': {
        const s = sess(body.p_session); if (!s || ![s.user_id, s.volunteer_id].includes(uid)) return err('forbidden')
        if (['completed', 'closed'].includes(s.status)) return err('invalid_transition')
        const e = { id: crypto.randomUUID(), session_id: s.id, raised_by: uid, severity: body.p_severity, reason: body.p_reason, status: 'open', resolution_note: null, created_at: new Date().toISOString() }
        db.support_escalations.push(e); s.status = 'escalated'; s.escalated_at = new Date().toISOString(); audit('support.escalated', s.id, { severity: e.severity }); return okr(e.id)
      }
      case 'acknowledge_escalation': case 'resolve_escalation': case 'staff_read_session_messages': {
        const e = name === 'staff_read_session_messages' ? null : db.support_escalations.find(x => x.id === (body.p_escalation))
        const sid = e ? e.session_id : body.p_session, s = sess(sid)
        if (!s || !(s.supervisor_id === uid || safe(uid))) return err('forbidden')
        if (name === 'acknowledge_escalation') { if (e.status === 'open') e.status = 'acknowledged'; audit('escalation.acknowledged', e.id); return okr() }
        if (name === 'resolve_escalation') {
          if (!body.p_note || body.p_note.length < 5) return err('note_required')
          e.status = 'resolved'; e.resolution_note = body.p_note; s.status = body.p_session_status ?? 'active'
          if (['completed', 'closed'].includes(s.status)) { const r = db.support_requests.find(x => x.id === s.request_id); if (r) r.status = s.status }
          audit('escalation.resolved', e.id); return okr()
        }
        if (!body.p_reason || body.p_reason.length < 10) return err('reason_required')
        if (!db.support_escalations.some(x => x.session_id === sid && ['open', 'acknowledged'].includes(x.status))) return err('no_open_escalation')
        audit('support.messages_read_by_staff', sid, { reason: body.p_reason, by: uid })
        return okr(db.support_messages.filter(m => m.session_id === sid))
      }
      case 'approve_professional': {
        if (!has(uid, 'admin', 'super_admin')) return err('forbidden')
        const p = db.professionals.find(x => x.id === body.p_professional); if (!p) return err('professional_not_found')
        Object.assign(p, { verification: 'verified', verified_at: new Date().toISOString().slice(0, 10), verified_by: uid })
        db.professional_verifications.filter(v => v.professional_id === p.id && v.status === 'pending').forEach(v => { v.status = 'verified'; v.reviewer_id = uid })
        if (p.user_id) db.user_roles.push({ user_id: p.user_id, role: 'professional' }); return okr()
      }
      default: return null
    }
  }
  return { transformPatch, visible, beforeInsert, canPatch, rpc, denied, chatOn, safe, has }
}
