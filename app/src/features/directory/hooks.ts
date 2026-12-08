import { useQuery } from '@tanstack/react-query'
import * as api from '@/services/directory'

export const usePros = () => useQuery({ queryKey: ['dir', 'pros'], queryFn: api.listPros, staleTime: 60_000 })
export const useOrgs = () => useQuery({ queryKey: ['dir', 'orgs'], queryFn: api.listOrgs, staleTime: 60_000 })
export const useLocs = () => useQuery({ queryKey: ['dir', 'locs'], queryFn: api.listPublicLocations, staleTime: 60_000 })
export const usePro = (id: string) => useQuery({ queryKey: ['dir', 'pro', id], queryFn: () => api.getPro(id) })
export const useOrg = (id: string) => useQuery({ queryKey: ['dir', 'org', id], queryFn: () => api.getOrg(id) })
