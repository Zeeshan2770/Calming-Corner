import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import { AuthProvider } from '@/features/auth/AuthContext'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { I18nProvider } from '@/i18n'
import { initPwa } from '@/features/pwa/register'
import { startVitals } from '@/features/perf/vitals'
import './index.css'

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } })

initPwa()
startVitals()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={qc}>
        <I18nProvider><AuthProvider><App /></AuthProvider></I18nProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)
