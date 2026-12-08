import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { en, type Key } from './en'

export type Lang = 'en'
export const LANGS: Lang[] = ['en']
export const dirOf = (_l: Lang) => 'ltr' as const

/** Replaces {name} placeholders. A missing value is left visible rather than silently dropped. */
export function format(s: string, vars?: Record<string, string | number>) {
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s
}
export function translate(_lang: Lang, key: Key, vars?: Record<string, string | number>) {
  return format(en[key], vars)
}

interface Ctx { lang: Lang; dir: 'ltr'; t: (key: Key, vars?: Record<string, string | number>) => string }
const Ctx = createContext<Ctx>({ lang: 'en', dir: 'ltr', t: (k, v) => translate('en', k, v) })
export const useI18n = () => useContext(Ctx)

export function I18nProvider({ children }: { children: ReactNode }) {
  useEffect(() => { const el = document.documentElement; el.lang = 'en'; el.dir = 'ltr' }, [])
  const t = useCallback((key: Key, vars?: Record<string, string | number>) => translate('en', key, vars), [])
  const value = useMemo(() => ({ lang: 'en' as const, dir: 'ltr' as const, t }), [t])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
