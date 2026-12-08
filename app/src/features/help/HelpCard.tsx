import { useState } from 'react'
import { Check, CircleHelp, Copy, ExternalLink, MessageSquareText, Phone } from 'lucide-react'
import { useI18n } from '@/i18n'
import { safeWebsite, smsHref, telHref } from '@/features/help/logic'
import type { EmergencyResource } from '@/types'

// One help-number card. Used by /get-help and by each country page, so a number is always shown (and can be called, texted or copied) the same way.
const linkBtn = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full font-semibold transition duration-200'
const primaryBtn = `${linkBtn} bg-good text-bg hover:brightness-110`
const quietBtn = `${linkBtn} border border-line-strong text-ink hover:bg-surface-2`

function CopyButton({ value, name }: { value: string; name: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  if (typeof navigator === 'undefined' || !navigator.clipboard) return null
  const copy = async () => { try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch { /* clipboard blocked: the number is still shown */ } }
  return (
    <button type="button" onClick={copy} aria-label={t('help.copyAria', { name })} className={quietBtn}>
      {copied ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={18} />}{copied ? t('help.copied') : t('help.copy')}
      <span className="sr-only" role="status">{copied ? t('help.copiedSr') : ''}</span>
    </button>
  )
}

export function HelpCard({ r, big }: { r: EmergencyResource; big: boolean }) {
  const { t } = useI18n()
  const tel = telHref(r.phone), sms = smsHref(r.sms), site = safeWebsite(r.website)
  const verified = r.verified && r.verified_at
  return (
    <li className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <h4 className="font-semibold">{r.name}</h4>
        {verified
          ? <span className="inline-flex items-center gap-1 text-xs text-muted"><Check aria-hidden size={14} className="text-good" />{t('help.checked', { date: r.verified_at ?? '' })}</span>
          : <span className="inline-flex items-center gap-1 text-xs text-warn"><CircleHelp aria-hidden size={14} />{t('help.unverified')}</span>}
      </div>
      {r.description && <p className="text-sm text-muted">{r.description}</p>}
      {(r.is_24_7 || r.hours) && <p className="text-sm">{r.is_24_7 ? t('help.open247') : r.hours}</p>}
      <div className="flex flex-wrap gap-2">
        {tel && <a className={`${primaryBtn} ${big ? 'min-h-[52px] text-lg px-7' : ''}`} href={tel}><Phone aria-hidden size={big ? 20 : 18} />{t('help.call')}{' '}<bdi dir="ltr">{r.phone}</bdi></a>}
        {!tel && r.phone && <p className="text-sm">{t('help.phone', { phone: r.phone })}</p>}
        {sms && <a className={quietBtn} href={sms}><MessageSquareText aria-hidden size={18} />{t('help.textTo')}{' '}<bdi dir="ltr">{r.sms}</bdi></a>}
        {tel && <CopyButton value={r.phone ?? ''} name={r.name} />}
        {site && <a className={quietBtn} href={site} rel="noopener noreferrer" target="_blank">{t('help.website')}<ExternalLink aria-hidden size={16} /><span className="sr-only">{t('help.newTab')}</span></a>}
      </div>
    </li>
  )
}

