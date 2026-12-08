import { useEffect } from 'react'
/** Asks the browser to confirm before the tab is closed or reloaded while a form has unsaved changes. */
export function useDirtyGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h)
  }, [dirty])
}
