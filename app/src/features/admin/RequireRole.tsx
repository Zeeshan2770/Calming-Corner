import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { Alert, LoadingState } from '@/components/ui'
import * as api from '@/services/admin'

export function useMyRoles() {
  const { user } = useAuth()
  return useQuery({ queryKey: ['me', user?.id ?? '', 'roles'], queryFn: api.myRoles, enabled: !!user, staleTime: 60_000 })
}
export const useIsAdmin = () => { const q = useMyRoles(); return !!q.data?.some(r => r === 'admin' || r === 'super_admin') }

/** UI gate only. The database enforces who can really read and write; this just avoids showing a broken screen. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const q = useMyRoles()
  if (q.isLoading) return <LoadingState />
  if (q.isError) return <div className="space-y-4"><h1 className="text-2xl font-semibold">Admin</h1><Alert tone="warn" title="We couldn't check your access">Please try again in a moment.</Alert></div>
  if (!q.data?.some(r => r === 'admin' || r === 'super_admin')) return <div className="space-y-4"><h1 className="text-2xl font-semibold">Admin</h1><Alert tone="info" title="This area is for administrators">Your account doesn't have access. <Link viewTransition className="underline" to="/dashboard">Back to your space</Link></Alert></div>
  return <>{children}</>
}

/** Generic role gate (UI only; the database enforces access). */
export function RequireRoles({ roles, title, children }: { roles: string[]; title: string; children: ReactNode }) {
  const q = useMyRoles()
  if (q.isLoading) return <LoadingState />
  const wrap = (a: ReactNode) => <div className="space-y-4"><h1 className="text-2xl font-semibold">{title}</h1>{a}</div>
  if (q.isError) return wrap(<Alert tone="warn" title="We couldn't check your access">Please try again in a moment.</Alert>)
  if (!q.data?.some(r => roles.includes(r))) return wrap(<Alert tone="info" title="This area is for authorised team members">Your account doesn't have access. <Link viewTransition className="underline" to="/dashboard">Back to your space</Link></Alert>)
  return <>{children}</>
}
export const useHasRole = (...roles: string[]) => { const q = useMyRoles(); return !!q.data?.some(r => roles.includes(r)) }
