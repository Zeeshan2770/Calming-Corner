import { QUICK_EXIT_URL } from '@/config/site'

/**
 * Leaves the site straight away. The page is hidden first so nothing stays on screen, then the current
 * history entry is replaced with a plain page. This does NOT erase browser history: earlier pages the person
 * visited on this site can still appear if they press Back, and the people who control a device or network can
 * still see activity. The interface says so honestly.
 */
export function leaveQuickly(url: string = QUICK_EXIT_URL) {
  try { document.documentElement.style.visibility = 'hidden'; document.title = 'New Tab' } catch { /* ignore */ }
  window.location.replace(url)
}
