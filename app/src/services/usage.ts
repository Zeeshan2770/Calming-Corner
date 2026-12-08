import { supabase } from '@/lib/supabase'
type Kind = 'article' | 'resource' | 'breathing' | 'grounding' | 'wellbeing' | 'rescue' | 'support_entry'
/** Anonymous aggregate counter: no user id, no session id. Failures are ignored. */
export function recordUsage(kind: Kind, item: string) {
  if (!supabase) return
  void Promise.resolve(supabase.rpc('record_usage', { p_kind: kind, p_item: item })).catch(() => {})
}
