import { useEffect, useId, useRef } from 'react'
import { LogOut } from 'lucide-react'
import { useI18n } from '@/i18n'
import { leaveQuickly } from './quickExit'

/** "Leave quickly" button. `compact` shows only the icon (the accessible name is still "Leave quickly"). */
export function QuickExitButton({ compact, className = '', escExit }: { compact?: boolean; className?: string; escExit?: boolean }) {
  const id = useId()
  const { t } = useI18n()
  return (
    <>
      <button type="button" onClick={() => leaveQuickly()} aria-describedby={id} title={t('qe.button')}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full border border-line-strong/60 text-ink hover:border-accent/60 hover:bg-accent/10 transition duration-200 ${compact ? 'min-w-[44px] px-0' : 'px-4 font-medium'} ${className}`}>
        <LogOut aria-hidden size={18} />
        {compact ? <span className="sr-only">{t('qe.button')}</span> : t('qe.button')}
      </button>
      <span id={id} className="sr-only">{t('qe.desc')}{escExit ? t('qe.descEsc') : ''}</span>
    </>
  )
}

/** Press Escape twice quickly to leave. Does nothing while a dialog is open, so it never competes with closing one. */
export function useDoubleEscape(enabled: boolean) {
  const last = useRef(0)
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.repeat || e.defaultPrevented) return
      if (document.querySelector('dialog[open]')) return
      const now = Date.now()
      if (now - last.current < 800) { last.current = 0; leaveQuickly() } else last.current = now
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
