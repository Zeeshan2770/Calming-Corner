import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

// Service worker registration. A new version is never applied by surprise: the person is told and chooses.
let needRefresh = false
let update: ((reloadPage?: boolean) => Promise<void>) | undefined
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())

/**
 * Registers the service worker after the page has loaded and gone quiet. Storing the app for offline use downloads
 * about a megabyte, and that should never compete with the first screen or with the first taps.
 */
export function initPwa() {
  if (!import.meta.env.PROD || update) return
  const start = () => {
    update ??= registerSW({
      immediate: true,
      onNeedRefresh() { needRefresh = true; emit() },
      // Look for a new version whenever the tab comes back into view and every 20 minutes, not only on first load.
      onRegisteredSW(_url, reg) {
        if (!reg) return
        const check = () => { void reg.update().catch(() => {}) }
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
        setInterval(check, 20 * 60 * 1000)
      },
    })
    // Apply a waiting update quietly while the tab is in the background, so nobody has to find the banner.
    // Never when something is being typed (journal, messages), so no one loses their words.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden' || !needRefresh) return
      const typing = [...document.querySelectorAll('textarea, input[type="text"], input[type="search"]')].some(el => (el as HTMLInputElement).value.trim().length > 0)
      if (!typing) applyUpdate()
    })
  }
  const later = () => setTimeout(start, 3000)
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true })
}
export const applyUpdate = () => { void update?.(true) }
export const useNeedRefresh = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l) }, () => needRefresh, () => false)

/** Live online/offline state from the browser. */
export const useOnline = () => useSyncExternalStore(
  l => { window.addEventListener('online', l); window.addEventListener('offline', l); return () => { window.removeEventListener('online', l); window.removeEventListener('offline', l) } },
  () => navigator.onLine, () => true,
)
