import { useEffect } from 'react'
import type { Prefs } from '@/hooks/usePreferences'

const NEUTRAL_TITLE = 'Notes'

/** Optional privacy settings. Visual only: blurring a page is not encryption and it does not lock anything. */
export function usePrivacyScreen(prefs: Pick<Prefs, 'blurAway' | 'neutralTitle'>) {
  useEffect(() => {
    const original = document.title === NEUTRAL_TITLE ? 'Calming Corner' : document.title
    document.title = prefs.neutralTitle ? NEUTRAL_TITLE : original
  }, [prefs.neutralTitle])

  useEffect(() => {
    if (!prefs.blurAway) return
    const el = document.documentElement
    const hide = () => { el.dataset.privacy = 'blur' }
    const show = () => { if (document.visibilityState === 'visible') delete el.dataset.privacy }
    const onVis = () => (document.visibilityState === 'hidden' ? hide() : show())
    window.addEventListener('blur', hide); window.addEventListener('focus', show); document.addEventListener('visibilitychange', onVis)
    return () => { window.removeEventListener('blur', hide); window.removeEventListener('focus', show); document.removeEventListener('visibilitychange', onVis); delete el.dataset.privacy }
  }, [prefs.blurAway])
}
