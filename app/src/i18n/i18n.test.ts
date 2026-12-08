import { describe, expect, it } from 'vitest'
import { dirOf, format, translate } from './index'

describe('helpers', () => {
  it('formats placeholders and leaves unknown ones visible', () => { expect(format('Hi {a} {b}', { a: 1 })).toBe('Hi 1 {b}'); expect(translate('en', 'step.of', { i: 2, n: 5 })).toBe('Step 2 of 5') })
  it('is left-to-right English only', () => { expect(dirOf('en')).toBe('ltr') })
})
