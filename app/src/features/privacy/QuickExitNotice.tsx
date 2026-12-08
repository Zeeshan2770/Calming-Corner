import { useState } from 'react'
import { Info, X } from 'lucide-react'
import { useI18n } from '@/i18n'

const KEY = 'sh-qe-seen'

/** One short explanation, shown once, and easy to dismiss. It is a plain region, not an alert, so it is not announced on every page. */
export default function QuickExitNotice() {
  const { t } = useI18n()
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(KEY) === '1' } catch { return true } })
  if (seen) return null
  const dismiss = () => { setSeen(true); try { localStorage.setItem(KEY, '1') } catch { /* ignore */ } }
  return (
    <section aria-label={t('qe.noticeLabel')} className="mx-auto w-full max-w-6xl px-3 pt-3 sm:px-5">
      <div className="glass glass-light flex items-start gap-3 rounded-2xl px-4 py-3 text-sm">
        <Info aria-hidden size={18} className="mt-0.5 shrink-0 text-accent" />
        <p className="flex-1 text-muted">
          {t('qe.notice.a')}<strong className="text-ink">{t('qe.notice.b')}</strong>{t('qe.notice.c')} {t('qe.notice.d')}
        </p>
        <button type="button" onClick={dismiss} className="grid min-h-[44px] min-w-[44px] place-items-center rounded-full text-muted hover:text-ink">
          <X aria-hidden size={18} /><span className="sr-only">{t('qe.dismiss')}</span>
        </button>
      </div>
    </section>
  )
}
