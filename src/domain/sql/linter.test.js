import { lint } from './linter.js'

describe('lint', () => {
  it('returns no errors for valid SQL with multiple statements', () => {
    expect(lint('SELECT * FROM employees; SELECT COUNT(*) FROM departments;')).toEqual([])
  })

  it('detects unclosed string literals and parentheses', () => {
    const stringErrors = lint("SELECT 'unterminated FROM employees;")
    expect(stringErrors).toEqual(expect.arrayContaining([
      expect.objectContaining({ msg: 'Unclosed string literal', sev: 'error' }),
    ]))

    const parenErrors = lint('SELECT (1 + 2 FROM employees;')
    expect(parenErrors).toEqual(expect.arrayContaining([
      expect.objectContaining({ msg: '1 unclosed parenthesis', sev: 'error' }),
    ]))
  })

  it('detects unexpected closing parentheses', () => {
    const errors = lint('SELECT 1) FROM employees;')
    expect(errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ msg: 'Unexpected closing parenthesis', sev: 'error' }),
    ]))
  })

  it('reports parser errors with location information', () => {
    const errors = lint('FOO BAR;')
    expect(errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ line: 1, col: 1, sev: 'error' }),
    ]))
    expect(errors[0].msg).toContain('Unknown statement')
  })
})
