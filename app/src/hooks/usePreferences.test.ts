import { describe, expect, it } from 'vitest'
import { parsePrefs } from './usePreferences'

describe('parsePrefs', () => {
  it('uses safe defaults for missing, corrupt or hostile values', () => {
    for (const raw of [null, '', 'not json', '[]', '{"theme":"neon","escExit":"yes"}']) {
      const p = parsePrefs(raw)
      expect(p.theme).toBe('system'); expect(p.contrast).toBe('normal'); expect(p.escExit).toBe(false); expect(p.blurAway).toBe(false); expect(p.neutralTitle).toBe(false)
    }
  })
  it('keeps valid values, and only a real true turns a privacy option on', () => {
    const p = parsePrefs('{"theme":"light","contrast":"high","motion":"reduced","escExit":true,"blurAway":true,"neutralTitle":1}')
    expect(p).toMatchObject({ theme: 'light', contrast: 'high', motion: 'reduced', escExit: true, blurAway: true, neutralTitle: false })
  })
})
