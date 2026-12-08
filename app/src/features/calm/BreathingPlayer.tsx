import { useMemo, useState } from 'react'
import { Alert, Card, Chips } from '@/components/ui'
import BreathingSession from './BreathingSession'
import { beginnerPattern, toPhases } from './engine'
import { soundSupported, vibrationSupported } from './cues'
import { isOrbStyle, ORB_STYLES, type OrbStyle } from './Orb'
import { useI18n } from '@/i18n'
import type { Key } from '@/i18n/en'
import type { BreathingPattern } from './types'

const DURATIONS = [60, 120, 180, 300, 600]
const KEY = 'sh-calm'

// Only harmless display choices are remembered on this device. Sound and vibration always start off.
function loadPrefs(): { style: OrbStyle; beginner: boolean } {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return { style: isOrbStyle(o.style) ? o.style : 'circle', beginner: o.beginner === true }
  } catch { return { style: 'circle', beginner: false } }
}
function savePrefs(p: { style: OrbStyle; beginner: boolean }) { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* storage unavailable */ } }

function Toggle({ id, label, checked, onChange, disabled, note }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; note?: string }) {
  return (
    <label htmlFor={id} className="flex min-h-[44px] items-center gap-3">
      <input id={id} type="checkbox" className="h-5 w-5 accent-[rgb(var(--accent))]" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
      <span>{label}{note && <span className="block text-sm text-muted">{note}</span>}</span>
    </label>
  )
}

export default function BreathingPlayer({ pattern, defaultDuration, safetyNote, slug }: { pattern: BreathingPattern; defaultDuration: number; safetyNote: string; slug: string }) {
  const { t } = useI18n()
  const [saved] = useState(loadPrefs)
  const [beginner, setBeginnerState] = useState(saved.beginner)
  const [style, setStyleState] = useState<OrbStyle>(saved.style)
  const [duration, setDuration] = useState(DURATIONS.includes(defaultDuration) ? defaultDuration : 120)
  const [sound, setSound] = useState(false)
  const [vibrate, setVibrate] = useState(false)
  const phases = useMemo(() => toPhases(beginner ? beginnerPattern(pattern) : pattern), [pattern, beginner])

  const setBeginner = (v: boolean) => { setBeginnerState(v); savePrefs({ style, beginner: v }) }
  const setStyle = (v: OrbStyle) => { setStyleState(v); savePrefs({ style: v, beginner }) }

  return (
    <div className="space-y-6">
      <Card>
        {/* key resets the session whenever the pattern or length changes */}
        <BreathingSession key={`${slug}-${beginner}-${duration}-${sound}-${vibrate}`} phases={phases} durationSec={duration} sound={sound} vibrate={vibrate} orbStyle={style} checkIn />
      </Card>

      <details open className="group rounded-card border border-line bg-surface shadow-soft">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 rounded-card px-6 py-3 font-semibold">
          <span>{t('set.h')}</span><span aria-hidden className="text-muted transition group-open:rotate-180">⌄</span>
        </summary>
        <div className="space-y-5 px-6 pb-6">
          <div role="group" aria-labelledby="len-l" className="space-y-2">
            <p id="len-l" className="text-sm font-medium">{t('set.length')}</p>
            <Chips label={t('set.length')} single value={[String(duration)]} onChange={v => { if (v[0]) setDuration(Number(v[0])) }}
              options={DURATIONS.map(d => ({ value: String(d), label: t('set.min', { n: d / 60 }) }))} />
          </div>
          <div role="group" aria-labelledby="sty-l" className="space-y-2">
            <p id="sty-l" className="text-sm font-medium">{t('set.look')}</p>
            <Chips label={t('set.look')} single value={[style]} onChange={v => { if (v[0] && isOrbStyle(v[0])) setStyle(v[0]) }} options={ORB_STYLES.map(o => ({ value: o.value, label: t(`orb.${o.value}` as Key) }))} />
          </div>
          <Toggle id="beginner" label={t('set.beginner')} note={t('set.beginnerNote')} checked={beginner} onChange={setBeginner} />
          <Toggle id="sound" label={t('set.sound')} checked={sound} onChange={setSound} disabled={!soundSupported}
            note={soundSupported ? t('set.soundNote') : t('set.na')} />
          <Toggle id="vibrate" label={t('set.vibrate')} checked={vibrate} onChange={setVibrate} disabled={!vibrationSupported}
            note={vibrationSupported ? t('set.offNote') : t('set.na')} />
        </div>
      </details>

      <Alert tone="warn" title={t('set.gently')}>{safetyNote}</Alert>
    </div>
  )
}
