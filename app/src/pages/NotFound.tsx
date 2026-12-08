import { ButtonLink, EmptyState } from '@/components/ui'
import { useI18n } from '@/i18n'
import { usePageSeo } from '@/features/seo/SeoManager'

export default function NotFound() {
  const { t } = useI18n()
  usePageSeo({ forceNoindex: true, title: 'Page not found' })
  return (
    <EmptyState title={t('notfound.title')} action={<div className="flex flex-wrap justify-center gap-3"><ButtonLink to="/">{t('notfound.home')}</ButtonLink><ButtonLink to="/get-help" variant="support">{t('header.getHelp')}</ButtonLink></div>}>
      {t('notfound.body')}
    </EmptyState>
  )
}
