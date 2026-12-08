import { supabase } from '@/lib/supabase'
import seed from '@/features/calm/seedContent.json'
import type { BreathingExercise, CalmContent, GuidedExercise } from '@/features/calm/types'

// The last published content, kept on this device so the exercises people were already using still show the reviewed
// wording when there is no connection. Public content only. Used only if a request fails.
const CACHE_KEY = 'sh-calm-content'
type Cached = { savedAt: string; breathing?: BreathingExercise[]; grounding?: GuidedExercise[]; wellbeing?: GuidedExercise[] }
function loadCache(): Cached | null {
  try { const o = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null'); return o && typeof o.savedAt === 'string' ? (o as Cached) : null } catch { return null }
}
function saveCache(fresh: Partial<Cached>) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ...(loadCache() ?? {}), ...fresh, savedAt: new Date().toISOString() })) } catch { /* storage unavailable or full */ }
}

const fallback = seed as unknown as { breathing: BreathingExercise[]; grounding: GuidedExercise[]; wellbeing: GuidedExercise[] }

/**
 * Published (reviewed) content from the database wins. If the database is unreachable, not
 * configured, or has nothing published for a kind, the bundled draft text is used so the Calm
 * Center still works for someone in distress. The UI labels fallback content as awaiting review.
 */
export async function fetchCalm(): Promise<CalmContent> {
  const out: CalmContent = {
    breathing: fallback.breathing, grounding: fallback.grounding, wellbeing: fallback.wellbeing,
    source: { breathing: 'fallback', grounding: 'fallback', wellbeing: 'fallback' },
  }
  if (!supabase) return out
  const cache = loadCache()
  const applyCache = () => {
    if (cache?.breathing?.length) { out.breathing = cache.breathing; out.source.breathing = 'database' }
    if (cache?.grounding?.length) { out.grounding = cache.grounding; out.source.grounding = 'database' }
    if (cache?.wellbeing?.length) { out.wellbeing = cache.wellbeing; out.source.wellbeing = 'database' }
  }
  try {
    const [b, g, w] = await Promise.all([
      supabase.from('breathing_exercises').select('id,slug,title,summary,when_useful,steps,pattern,default_duration_seconds,safety_note').eq('status', 'published').order('sort_order'),
      supabase.from('grounding_exercises').select('id,slug,title,summary,when_useful,steps,duration_seconds,safety_note').eq('status', 'published').order('sort_order'),
      supabase.from('wellbeing_exercises').select('id,slug,category,title,summary,when_useful,steps,duration_seconds,safety_note').eq('status', 'published').order('sort_order'),
    ])
    const fresh: Partial<Cached> = {}
    if (b.data?.length) { out.breathing = b.data as unknown as BreathingExercise[]; out.source.breathing = 'database'; fresh.breathing = out.breathing }
    else if (b.error && cache?.breathing?.length) { out.breathing = cache.breathing; out.source.breathing = 'database' }
    if (g.data?.length) { out.grounding = g.data as unknown as GuidedExercise[]; out.source.grounding = 'database'; fresh.grounding = out.grounding }
    else if (g.error && cache?.grounding?.length) { out.grounding = cache.grounding; out.source.grounding = 'database' }
    if (w.data?.length) { out.wellbeing = w.data as unknown as GuidedExercise[]; out.source.wellbeing = 'database'; fresh.wellbeing = out.wellbeing }
    else if (w.error && cache?.wellbeing?.length) { out.wellbeing = cache.wellbeing; out.source.wellbeing = 'database' }
    if (Object.keys(fresh).length) saveCache(fresh)
  } catch { applyCache() }
  return out
}
