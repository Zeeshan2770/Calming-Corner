import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthContext'
import { supabase } from '@/lib/supabase'
import * as api from '@/services/support'

export const useUid = () => useAuth().user?.id ?? ''
export const sKey = (uid: string, ...k: unknown[]) => ['me', uid, 'support', ...k]
export const usePeerChat = () => useQuery({ queryKey: ['peer-chat-enabled'], queryFn: api.peerChatEnabled, staleTime: 30_000 })
export const useMyRequests = () => { const uid = useUid(); return useQuery({ queryKey: sKey(uid, 'requests'), queryFn: api.listMyRequests, enabled: !!uid, refetchInterval: 6000 }) }
export const useSessions = () => { const uid = useUid(); return useQuery({ queryKey: sKey(uid, 'sessions'), queryFn: api.listSessions, enabled: !!uid, refetchInterval: 6000 }) }
export const useSession = (id: string) => { const uid = useUid(); return useQuery({ queryKey: sKey(uid, 'session', id), queryFn: () => api.getSession(id), enabled: !!uid, refetchInterval: 4000 }) }
export const useMessages = (id: string) => {
  const uid = useUid(); const qc = useQueryClient(); const key = sKey(uid, 'messages', id)
  useEffect(() => {   // realtime is a speed-up only; polling below is the safety net
    if (!supabase || !uid || import.meta.env.VITE_REALTIME === 'off') return
    const ch = supabase.channel(`session-${id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `session_id=eq.${id}` }, () => { void qc.invalidateQueries({ queryKey: key }) }).subscribe()
    return () => { void supabase!.removeChannel(ch) }
  }, [id, uid]) // eslint-disable-line react-hooks/exhaustive-deps
  return useQuery({ queryKey: key, queryFn: () => api.listMessages(id), enabled: !!uid, refetchInterval: 3000 })
}
