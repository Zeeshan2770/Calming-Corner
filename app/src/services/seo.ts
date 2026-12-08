import { supabase } from '@/lib/supabase'
import { normalizeGlobal, type SeoGlobal, type SeoOverride } from '@/features/seo/core'
import type { ContentSnapshot, ExerciseRow } from '@/features/seo/pages'

const db = () => { if (!supabase) throw new Error('not-configured'); return supabase }
const COLS = 'path,title,description,canonical_path,noindex,nofollow,og_title,og_description,og_image_url,structured_data_type,translations,updated_at'

const toOverride = (r: Record<string, unknown>): SeoOverride & { updated_at?: string } => ({
  path: String(r.path), title: (r.title as string) ?? null, description: (r.description as string) ?? null, canonical_path: (r.canonical_path as string) ?? null,
  noindex: r.noindex === true, nofollow: r.nofollow === true, og_title: (r.og_title as string) ?? null, og_description: (r.og_description as string) ?? null,
  og_image_url: (r.og_image_url as string) ?? null, structured_data_type: (r.structured_data_type as SeoOverride['structured_data_type']) ?? null,
  translations: r.translations && typeof r.translations === 'object' ? (r.translations as SeoOverride['translations']) : {}, updated_at: r.updated_at as string | undefined,
})

/** Public read (the row is public head metadata). */
export async function fetchSeoSettings(): Promise<SeoGlobal> {
  const { data, error } = await db().from('system_settings').select('value').eq('key', 'seo').maybeSingle()
  if (error) throw new Error('fetch-failed')
  return normalizeGlobal(data?.value)
}
export async function fetchOverride(path: string): Promise<SeoOverride | null> {
  const { data, error } = await db().from('seo_overrides').select(COLS).eq('path', path).maybeSingle()
  if (error) throw new Error('fetch-failed')
  return data ? toOverride(data as Record<string, unknown>) : null
}
export async function listOverrides(): Promise<(SeoOverride & { updated_at?: string })[]> {
  const { data, error } = await db().from('seo_overrides').select(COLS).order('path').limit(1000)
  if (error) throw new Error('request-failed')
  return (data ?? []).map(r => toOverride(r as Record<string, unknown>))
}

/** Writes are enforced by row-level security: only administrators succeed. */
export async function saveSeoSettings(value: SeoGlobal, uid: string) {
  const { error } = await db().from('system_settings').upsert({ key: 'seo', value, is_public: true, updated_by: uid }, { onConflict: 'key' })
  if (error) throw new Error(error.code === '42501' ? 'forbidden' : error.code === '23514' ? 'constraint' : 'request-failed')
}
export async function saveOverride(o: SeoOverride, uid: string) {
  const { error } = await db().from('seo_overrides').upsert({ ...o, updated_by: uid }, { onConflict: 'path' })
  if (error) throw new Error(error.code === '42501' ? 'forbidden' : error.code === '23514' ? 'constraint' : 'request-failed')
}
export async function deleteOverride(path: string) {
  const { error } = await db().from('seo_overrides').delete().eq('path', path)
  if (error) throw new Error('request-failed')
}

/** Everything the health dashboard and page editor need, from the existing content tables (no second content store). */
export type ContentIndex = ContentSnapshot
export async function fetchContentIndex(): Promise<ContentIndex> {
  const c = db()
  const [a, ac, p, r, rc, f, h, b, g, w] = await Promise.all([
    c.from('articles').select('slug,title,summary,body,published_at,updated_at,language,category_id').eq('status', 'published').limit(1000),
    c.from('article_categories').select('id,slug,name').limit(200),
    c.from('cms_pages').select('slug,title,body_md,updated_at').eq('status', 'published').limit(200),
    c.from('resources').select('id,title,description,url,kind,country_code,languages,category_id,updated_at').eq('status', 'published').limit(1000),
    c.from('resource_categories').select('id,slug,name').limit(200),
    c.from('faqs').select('id,question,answer,category,updated_at').eq('status', 'published').order('sort_order').limit(1000),
    c.from('emergency_resources').select('country_code').eq('published', true).limit(1000),
    c.from('breathing_exercises').select('slug,title,summary,updated_at').eq('status', 'published').limit(500),
    c.from('grounding_exercises').select('slug,title,summary,updated_at').eq('status', 'published').limit(500),
    c.from('wellbeing_exercises').select('slug,title,summary,updated_at').eq('status', 'published').limit(500),
  ])
  for (const x of [a, ac, p, r, rc, f, h, b, g, w]) if (x.error) throw new Error('request-failed')
  const ex = (kind: string, rows: unknown[] | null): ExerciseRow[] => (rows ?? []).map(x => ({ kind, ...(x as object) })) as ExerciseRow[]
  return {
    articles: (a.data ?? []) as ContentSnapshot['articles'], articleCategories: (ac.data ?? []) as ContentSnapshot['articleCategories'],
    policies: (p.data ?? []) as ContentSnapshot['policies'],
    resources: (r.data ?? []) as ContentSnapshot['resources'], resourceCategories: (rc.data ?? []) as ContentSnapshot['resourceCategories'],
    faqs: (f.data ?? []) as ContentSnapshot['faqs'],
    countries: [...new Set((h.data ?? []).map(x => (x as { country_code: string }).country_code))],
    exercises: [...ex('breathing', b.data), ...ex('grounding', g.data), ...ex('wellbeing', w.data)],
  }
}

/** Admin only (storage policy). Uploads to the public 'site-images' bucket and returns its public https address. */
export const SITE_IMAGE = { types: ['image/png', 'image/jpeg', 'image/webp'], maxBytes: 10 * 1024 * 1024 }
export const checkSiteImage = (f: { type: string; size: number }): string | null =>
  !SITE_IMAGE.types.includes(f.type) ? 'Please choose a PNG, JPG or WebP image.' : f.size > SITE_IMAGE.maxBytes ? 'The image is larger than 10 MB. Please compress it.' : null
export async function uploadSiteImage(file: File, name: string): Promise<string> {
  const bad = checkSiteImage(file); if (bad) throw new Error('bad-file')
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${name}-${Date.now()}.${ext}`   // new name each time, so social networks do not keep showing the old cached picture
  const up = await db().storage.from('site-images').upload(path, file, { contentType: file.type, upsert: false, cacheControl: '31536000' })
  if (up.error) throw new Error(/row-level|policy|not allowed/i.test(up.error.message) ? 'forbidden' : 'upload-failed')
  return db().storage.from('site-images').getPublicUrl(path).data.publicUrl
}
