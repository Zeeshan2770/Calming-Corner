import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import Markdown, { parseMarkdown, safeHref } from './Markdown'

const html = (s: string) => renderToStaticMarkup(<MemoryRouter><Markdown source={s} /></MemoryRouter>)

describe('markdown parsing', () => {
  it('parses headings, lists and paragraphs', () => {
    expect(parseMarkdown('## Title\n\nHello\nworld\n\n- a\n- b\n\n### Sub')).toEqual([
      { t: 'h2', text: 'Title' }, { t: 'p', text: 'Hello world' }, { t: 'ul', items: ['a', 'b'] }, { t: 'h3', text: 'Sub' }])
  })
  it('parses numbered lists and keeps them separate from bullet lists', () => {
    expect(parseMarkdown('1. one\n2. two\n\n- a')).toEqual([{ t: 'ol', items: ['one', 'two'] }, { t: 'ul', items: ['a'] }])
    expect(html('1. first\n2. second')).toContain('<ol')
  })
  it('handles Windows line endings and empty input', () => { expect(parseMarkdown('a\r\n\r\nb')).toHaveLength(2); expect(parseMarkdown('')).toEqual([]) })
})

describe('markdown safety (content is admin-written, but must never run code)', () => {
  it('does not interpret raw HTML', () => {
    const out = html('<script>alert(1)</script> <img src=x onerror=alert(1)>')
    expect(out).not.toContain('<script'); expect(out).not.toContain('<img'); expect(out).toContain('&lt;script&gt;')
  })
  it('rejects javascript:, data: and protocol-relative links, keeping only the label', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', '//evil.com', 'http://insecure.example', 'JaVaScRiPt:alert(1)']) {
      const out = html(`[click me](${bad})`); expect(out, bad).not.toContain('href='); expect(out).toContain('click me')
    }
  })
  it('allows https, mailto and internal links; external ones are noopener', () => {
    expect(safeHref('https://example.org/a?b=1')?.kind).toBe('external'); expect(safeHref('mailto:a@b.org')?.kind).toBe('mail'); expect(safeHref('/calm/rescue')?.kind).toBe('internal')
    const out = html('[x](https://example.org)'); expect(out).toContain('rel="noopener noreferrer"'); expect(out).toContain('target="_blank"')
  })
  it('renders bold as strong, not as HTML', () => expect(html('**care**')).toContain('<strong>care</strong>'))
})
