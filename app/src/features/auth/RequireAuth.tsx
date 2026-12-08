import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { LoadingState } from '@/components/ui'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <LoadingState />
  if (!user) return <Navigate to="/sign-in" state={{ from: loc.pathname }} replace />
  return <>{children}</>
}
