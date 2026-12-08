import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthContext'
import * as api from '@/services/volunteer'

const useUid = () => useAuth().user?.id ?? ''
const key = (uid: string, ...k: unknown[]) => ['me', uid, 'vol', ...k]
export const useMyVolunteer = () => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'self'), queryFn: () => api.getMyVolunteer(uid), enabled: !!uid }) }
export const useModules = (enabled: boolean) => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'modules'), queryFn: api.listModules, enabled: !!uid && enabled }) }
export const useMyTraining = (enabled: boolean) => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'training'), queryFn: () => api.listMyTraining(uid), enabled: !!uid && enabled }) }
export const useSlots = (enabled: boolean) => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'slots'), queryFn: () => api.listSlots(uid), enabled: !!uid && enabled }) }
export const useHasSupervisor = (enabled: boolean) => { const uid = useUid(); return useQuery({ queryKey: key(uid, 'supervisor'), queryFn: () => api.hasSupervisor(uid), enabled: !!uid && enabled }) }
