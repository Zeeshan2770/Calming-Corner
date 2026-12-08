import { useState } from 'react'
import { RefreshCw, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui'
import { useI18n } from '@/i18n'
import { applyUpdate, useNeedRefresh, useOnline } from './register'

/** Two quiet notices under the header: "you're offline" and "a new version is ready". Neither blocks anything. */
export default function PwaStatus() {
  const { t } = useI18n()
  const online = useOnline(), needRefresh = useNeedRefresh()
  const [later, setLater] = useState(false)
  return (
    <>
      {!online && (
        <div role="status" className="mx-auto w-full max-w-6xl px-3 pt-3 sm:px-5">
          <div className="glass glass-light flex items-start gap-3 rounded-2xl px-4 py-3 text-sm">
            <WifiOff aria-hidden size={18} className="mt-0.5 shrink-0 text-warn" />
            <p className="text-muted"><strong className="text-ink">{t('pwa.offline.title')}</strong> {t('pwa.offline.body')}</p>
          </div>
        </div>
      )}
      {needRefresh && !later && (
        <section aria-label={t('pwa.update.label')} className="mx-auto w-full max-w-6xl px-3 pt-3 sm:px-5">
          <div className="glass glass-light flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm">
            <RefreshCw aria-hidden size={18} className="shrink-0 text-accent" />
            <p className="flex-1 text-muted">{t('pwa.update.text')}</p>
            <Button variant="secondary" className="!py-2" onClick={applyUpdate}>{t('pwa.update.now')}</Button>
            <Button variant="ghost" className="!py-2" onClick={() => setLater(true)}>{t('pwa.update.later')}</Button>
          </div>
        </section>
      )}
    </>
  )
}
