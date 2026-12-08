import { useQuery } from '@tanstack/react-query'
import { isSupabaseConfigured } from '@/lib/supabase'
import { DEFAULT_GLOBAL } from './core'
import * as api from '@/services/seo'

/** Site-wide settings. Cached for 30 minutes and never retried hard: a failure just means the built-in defaults are used. */
export function useSeoSettings() {
  return useQuery({ queryKey: ['seo', 'settings'], queryFn: api.fetchSeoSettings, enabled: isSupabaseConfigured, staleTime: 30 * 60_000, retry: 0, placeholderData: DEFAULT_GLOBAL })
}
export function useSeoOverride(path: string, enabled = true) {
  return useQuery({ queryKey: ['seo', 'override', path], queryFn: () => api.fetchOverride(path), enabled: isSupabaseConfigured && enabled, staleTime: 10 * 60_000, retry: 0 })
}
