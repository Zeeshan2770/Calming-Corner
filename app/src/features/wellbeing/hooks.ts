import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthContext'
import * as api from '@/services/wellbeing'
import { daysAgo } from '@/utils/date'

const useUid = () => { const { user } = useAuth(); return user?.id ?? '' }
// Every key includes the user id so a different account never sees cached private data.
const key = (uid: string, ...k: unknown[]) => ['me', uid, ...k]

export const useProfile = () => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'profile'), queryFn: () => api.getProfile(uid), enabled: !!uid }) }
export const useMoods = (days = 120) => {
  const uid = useUid(); const since = daysAgo(days)
  return useQuery({ queryKey: key(uid, 'moods', days), queryFn: () => api.listMoods(since), enabled: !!uid })
}
export const useJournal = () => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'journal'), queryFn: api.listJournal, enabled: !!uid }) }
export const useJournalEntry = (id?: string) => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'journal', id), queryFn: () => api.getJournal(id!), enabled: !!uid && !!id }) }
export const useSafePlan = () => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'safe-plan'), queryFn: api.getSafePlan, enabled: !!uid }) }
export const useContacts = () => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'contacts'), queryFn: api.listContacts, enabled: !!uid }) }
export const useSaved = () => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'saved'), queryFn: api.listSaved, enabled: !!uid }) }
export const useNotifPrefs = () => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'notif'), queryFn: api.getNotificationPrefs, enabled: !!uid }) }

/** Run a write, then refresh everything this user has cached. */
export function useWrite<A>(fn: (uid: string, arg: A) => Promise<unknown>) {
  const uid = useUid(); const qc = useQueryClient()
  return useMutation({ mutationFn: (arg: A) => fn(uid, arg), onSuccess: () => qc.invalidateQueries({ queryKey: ['me', uid] }) })
}
