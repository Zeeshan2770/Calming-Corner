import { supabase } from '@/lib/supabase'

export interface CmsPage { slug: string; title: string; body_md: string; last_reviewed_at: string | null }
export type CmsPageLink = Pick<CmsPage, 'slug' | 'title'>

/** Public read: row-level security only lets visitors see pages with status = published. */
export async function fetchPage(slug: string): Promise<CmsPage | null> {
  if (!supabase) throw new Error('not-configured')
  const { data, error } = await supabase.from('cms_pages').select('slug,title,body_md,last_reviewed_at').eq('slug', slug).eq('status', 'published').maybeSingle()
  if (error) throw new Error('fetch-failed')
  return (data as CmsPage | null) ?? null
}

export async function fetchPageList(): Promise<CmsPageLink[]> {
  if (!supabase) throw new Error('not-configured')
  const { data, error } = await supabase.from('cms_pages').select('slug,title').eq('status', 'published')
  if (error) throw new Error('fetch-failed')
  return (data ?? []) as CmsPageLink[]
}
