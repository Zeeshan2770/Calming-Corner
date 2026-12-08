import { supabase } from '@/lib/supabase'

const db = () => { if (!supabase) throw new Error('not-configured'); return supabase }
function check<T>(r: { data: T | null; error: unknown }): T { if (r.error) throw new Error('request-failed'); return r.data as T }

export interface Category { id: string; slug: string; name: string; sort_order: number }
export interface ArticleCard { id: string; slug: string; title: string; summary: string; category_id: string | null; last_reviewed_at: string | null; language: string }
export interface Article extends ArticleCard { body: string; disclaimer: string; next_review_at: string | null }
export interface ResourceItem { id: string; title: string; description: string | null; url: string | null; kind: string; country_code: string | null; languages: string[]; category_id: string | null; last_reviewed_at: string | null }
export interface Faq { id: string; question: string; answer: string; category: string | null }
export interface SearchHit { kind: string; id: string; slug: string | null; title: string; snippet: string | null; rank: number }
export interface SavedKey { id: string; resource_id: string | null; article_id: string | null }

// IMPORTANT: every public query filters status = 'published' explicitly. RLS also hides drafts from
// the public, but admins CAN read drafts, and public pages must never show them to anyone.
const PUBLISHED = 'published'

export const listArticleCategories = async (): Promise<Category[]> =>
  check(await db().from('article_categories').select('id,slug,name,sort_order').order('sort_order')) ?? []
export const listArticles = async (): Promise<ArticleCard[]> =>
  check(await db().from('articles').select('id,slug,title,summary,category_id,last_reviewed_at,language').eq('status', PUBLISHED).order('published_at', { ascending: false })) ?? []
export const getArticle = async (slug: string): Promise<Article | null> =>
  check(await db().from('articles').select('id,slug,title,summary,body,disclaimer,category_id,last_reviewed_at,next_review_at,language').eq('slug', slug).eq('status', PUBLISHED).maybeSingle())

export const listResourceCategories = async (): Promise<Category[]> =>
  check(await db().from('resource_categories').select('id,slug,name,sort_order').order('sort_order')) ?? []
export const listResources = async (): Promise<ResourceItem[]> =>
  check(await db().from('resources').select('id,title,description,url,kind,country_code,languages,category_id,last_reviewed_at').eq('status', PUBLISHED).order('title')) ?? []
export const listFaqs = async (): Promise<Faq[]> =>
  check(await db().from('faqs').select('id,question,answer,category').eq('status', PUBLISHED).order('sort_order')) ?? []

export async function searchContent(q: string): Promise<SearchHit[]> {
  const term = q.trim()
  if (term.length < 2) return []
  return check(await db().rpc('search_content', { q: term, lim: 30 })) ?? []
}

export const listSavedKeys = async (): Promise<SavedKey[]> =>
  check(await db().from('saved_resources').select('id,resource_id,article_id')) ?? []
export async function saveItem(userId: string, a: { kind: 'article' | 'resource'; id: string }) {
  check(await db().from('saved_resources').insert({ user_id: userId, ...(a.kind === 'article' ? { article_id: a.id } : { resource_id: a.id }) }).select())
}
