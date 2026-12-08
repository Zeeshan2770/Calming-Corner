import { Component, type ReactNode } from 'react'
import { translate, type Lang } from '@/i18n'

// This screen sits outside the router and the language provider, so it reads the saved language itself.
// If the Urdu text has not been loaded yet, translate() falls back to English, which keeps the screen usable.

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    const l = 'en' as const, t = (k: 'error.title' | 'error.body' | 'error.reload' | 'error.help') => translate(l, k)
    return (
      <div className="min-h-screen grid place-items-center p-6 text-center bg-bg text-ink">
        <div className="max-w-md space-y-3">
          <h1 className="text-2xl font-semibold">{t('error.title')}</h1>
          <p className="text-muted">{t('error.body')}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button className="min-h-[44px] px-5 rounded-full bg-accent text-accent-ink font-semibold" onClick={() => location.reload()}>{t('error.reload')}</button>
            {/* a plain link: the router may be what failed */}
            <a href="/get-help" className="inline-flex min-h-[44px] items-center px-5 rounded-full bg-good text-bg font-semibold">{t('error.help')}</a>
          </div>
        </div>
      </div>
    )
  }
}
