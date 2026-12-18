import { tokenize } from './tokenizer.js'

describe('tokenize', () => {
  it('classifies keywords, functions, identifiers, numbers, strings, and punctuation', () => {
    const tokens = tokenize("SELECT COUNT(*), name FROM employees WHERE salary > 80000 AND name LIKE 'A%';")
    const significant = tokens.filter(t => t.t !== 'ws')

    expect(significant.map(t => [t.t, t.v])).toEqual([
      ['kw', 'SELECT'],
      ['fn', 'COUNT'],
      ['punct', '('],
      ['op', '*'],
      ['punct', ')'],
      ['punct', ','],
      ['ident', 'name'],
      ['kw', 'FROM'],
      ['ident', 'employees'],
      ['kw', 'WHERE'],
      ['ident', 'salary'],
      ['op', '>'],
      ['number', '80000'],
      ['kw', 'AND'],
      ['ident', 'name'],
      ['kw', 'LIKE'],
      ['string', "'A%'"],
      ['punct', ';'],
    ])
  })

  it('supports line comments, block comments, backtick identifiers, and multi-character operators', () => {
    const tokens = tokenize('SELECT `first name` -- note\nFROM t /* block */ WHERE a != 1 AND b <= 2 OR c || d;')
    expect(tokens.some(t => t.t === 'comment' && t.v === '-- note')).toBe(true)
    expect(tokens.some(t => t.t === 'comment' && t.v === '/* block */')).toBe(true)
    expect(tokens.some(t => t.t === 'ident' && t.v === 'first name')).toBe(true)
    expect(tokens.some(t => t.t === 'op' && t.v === '!=')).toBe(true)
    expect(tokens.some(t => t.t === 'op' && t.v === '<=')).toBe(true)
    expect(tokens.some(t => t.t === 'op' && t.v === '||')).toBe(true)
  })
})
