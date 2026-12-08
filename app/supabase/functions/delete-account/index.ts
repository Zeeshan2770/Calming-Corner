// Deletes the CALLING user's account. All their private data (profile, mood, journal, safe plan,
// trusted contacts, support requests/messages, notifications) is removed by ON DELETE CASCADE.
// Audit logs intentionally keep the (now orphaned) actor id for safeguarding accountability.
// Deploy:  supabase functions deploy delete-account
// The service-role key is provided by Supabase to Edge Functions as SUPABASE_SERVICE_ROLE_KEY and never reaches the browser.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const auth = req.headers.get('Authorization')
  if (!auth) return json({ error: 'unauthorized' }, 401)

  const url = Deno.env.get('SUPABASE_URL')!
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
  const { data: { user }, error } = await asUser.auth.getUser()
  if (error || !user) return json({ error: 'unauthorized' }, 401)

  const body = await req.json().catch(() => ({}))
  if (body?.confirm !== 'DELETE') return json({ error: 'confirmation_required' }, 400)

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  // Refuse if this would remove an active supervisor of volunteers or the last super_admin.
  const { data: roles } = await admin.from('user_roles').select('role').eq('user_id', user.id)
  if (roles?.some(r => r.role === 'super_admin')) {
    const { count } = await admin.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'super_admin')
    if ((count ?? 0) <= 1) return json({ error: 'last_super_admin' }, 409)
  }
  const { count: supervised } = await admin.from('volunteer_supervisors').select('*', { count: 'exact', head: true }).eq('supervisor_id', user.id)
  if ((supervised ?? 0) > 0) return json({ error: 'reassign_volunteers_first' }, 409)

  await admin.from('audit_logs').insert({ actor_id: user.id, action: 'account.deleted', entity_type: 'user', entity_id: user.id })
  const { error: delErr } = await admin.auth.admin.deleteUser(user.id)
  if (delErr) return json({ error: 'delete_failed' }, 500)
  return json({ ok: true })
})
