import { useCallback, useEffect, useState } from 'react'

export type Theme = 'dark' | 'light' | 'system'
export type Prefs = {
  contrast: 'normal' | 'high'; text: 'normal' | 'large'; theme: Theme; motion: 'normal' | 'reduced'
  /** Press Escape twice to leave quickly. Off by default so Escape keeps behaving normally. */ escExit: boolean
  /** Blur the page when the window loses focus or the tab is hidden. */ blurAway: boolean
  /** Show a plain tab title instead of the site name. */ neutralTitle: boolean
}

const KEY = 'sh-prefs'
const DEFAULTS: Prefs = { contrast: 'normal', text: 'normal', theme: 'system', motion: 'normal', escExit: false, blurAway: false, neutralTitle: false }
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed as readonly string[]).includes(v as string) ? (v as T) : fallback

/** Defensive parse: a corrupt or hand-edited value can never produce an invalid state. */
export function parsePrefs(raw: string | null): Prefs {
  let o: Record<string, unknown> = {}
  try { const v = JSON.parse(raw ?? '{}'); if (v && typeof v === 'object') o = v as Record<string, unknown> } catch { /* use defaults */ }
  return {
    contrast: pick(o.contrast, ['normal', 'high'] as const, DEFAULTS.contrast),
    text: pick(o.text, ['normal', 'large'] as const, DEFAULTS.text),
    theme: pick(o.theme, ['dark', 'light', 'system'] as const, DEFAULTS.theme),
    motion: pick(o.motion, ['normal', 'reduced'] as const, DEFAULTS.motion),
    escExit: o.escExit === true, blurAway: o.blurAway === true, neutralTitle: o.neutralTitle === true,
  }
}

function load(): Prefs { try { return parsePrefs(localStorage.getItem(KEY)) } catch { return DEFAULTS } }
const systemLight = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches

/** Writes the preferences onto <html>. Reduced motion is also honoured automatically from the OS setting in CSS. */
export function applyPrefs(p: Prefs) {
  const el = document.documentElement
  el.dataset.contrast = p.contrast
  el.dataset.text = p.text
  el.dataset.themePref = p.theme
  el.dataset.theme = p.theme === 'system' ? (systemLight() ? 'light' : 'dark') : p.theme
  el.dataset.motion = p.motion
  // Keep the browser / phone status bar colour in step with the page.
  const bar = p.contrast === 'high' ? '#000000' : el.dataset.theme === 'light' ? '#faf6ee' : '#0f1424'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar)
}

export function usePreferences() {
  const [prefs, setPrefsState] = useState<Prefs>(load)
  useEffect(() => {
    applyPrefs(prefs)
    try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* storage unavailable */ }
  }, [prefs])
  // While the preference is "system", follow live changes of the OS theme.
  useEffect(() => {
    if (prefs.theme !== 'system' || typeof matchMedia !== 'function') return
    const mq = matchMedia('(prefers-color-scheme: light)')
    const on = () => applyPrefs(prefs)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [prefs])
  const setPrefs = useCallback((u: Prefs | ((p: Prefs) => Prefs)) => setPrefsState(u), [])
  return { prefs, setPrefs }
}
