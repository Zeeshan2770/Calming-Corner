import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthContext'
import * as api from '@/services/content'
import * as me from '@/services/wellbeing'
import { useMemo } from 'react'
import { withFaqSlugs, withResourceSlugs } from '@/features/seo/pages'

export const useArticleCategories = () => useQuery({ queryKey: ['content', 'article-cats'], queryFn: api.listArticleCategories, staleTime: 5 * 60_000 })
export const useArticles = () => useQuery({ queryKey: ['content', 'articles'], queryFn: api.listArticles, staleTime: 60_000 })
export const useArticle = (slug: string) => useQuery({ queryKey: ['content', 'article', slug], queryFn: () => api.getArticle(slug), staleTime: 60_000 })
export const useResourceCategories = () => useQuery({ queryKey: ['content', 'resource-cats'], queryFn: api.listResourceCategories, staleTime: 5 * 60_000 })
export const useResources = () => useQuery({ queryKey: ['content', 'resources'], queryFn: api.listResources, staleTime: 60_000 })
export const useFaqs = () => useQuery({ queryKey: ['content', 'faqs'], queryFn: api.listFaqs, staleTime: 60_000 })
/** Resources / questions with the address word each one is served under (same rule the sitemap uses). */
export function useResourceIndex() {
  const query = useResources()
  return { query, rows: useMemo(() => (query.data ? withResourceSlugs(query.data) : undefined), [query.data]) }
}
export function useFaqIndex() {
  const query = useFaqs()
  return { query, rows: useMemo(() => (query.data ? withFaqSlugs(query.data) : undefined), [query.data]) }
}
export const useSearch = (q: string) => useQuery({ queryKey: ['content', 'search', q.trim()], queryFn: () => api.searchContent(q), enabled: q.trim().length >= 2 })

export function useSavedToggle(item: { kind: 'article' | 'resource'; id: string }) {
  const { user } = useAuth(); const uid = user?.id ?? ''; const qc = useQueryClient()
  const keys = useQuery({ queryKey: ['me', uid, 'saved-keys'], queryFn: api.listSavedKeys, enabled: !!uid })
  const row = keys.data?.find(k => (item.kind === 'article' ? k.article_id : k.resource_id) === item.id)
  const m = useMutation({
    mutationFn: async () => { if (row) await me.unsave(row.id); else await api.saveItem(uid, item) },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', uid] }),
  })
  return { signedIn: !!uid, saved: !!row, loading: keys.isLoading, toggle: () => m.mutate(), busy: m.isPending, error: m.isError }
}
