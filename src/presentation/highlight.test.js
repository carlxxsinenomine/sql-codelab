import { highlight } from './highlight.js'

describe('highlight', () => {
  it('wraps tokens in colored spans and escapes HTML-sensitive characters', () => {
    const html = highlight("SELECT 'a<b' FROM t")
    expect(html).toContain('<span style="color:#569CD6">SELECT</span>')
    expect(html).toContain("'a&lt;b'")
    expect(html).toContain('<span style="color:#9CDCFE">t</span>')
  })

  it('leaves whitespace unwrapped', () => {
    expect(highlight('SELECT 1')).toBe('<span style="color:#569CD6">SELECT</span> <span style="color:#B5CEA8">1</span>')
  })
})
