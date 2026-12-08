import { useQuery } from '@tanstack/react-query'
import { fetchCalm } from '@/services/calm'
export const useCalmContent = () => useQuery({ queryKey: ['calm-content'], queryFn: fetchCalm, staleTime: 10 * 60_000 })
