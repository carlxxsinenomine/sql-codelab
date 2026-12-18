import { lintSql } from './lintSql.js';

describe('lintSql', () => {
  it('returns no diagnostics for valid SQL', () => {
    expect(lintSql('SELECT * FROM employees;')).toEqual([]);
  });

  it('returns diagnostics for invalid SQL', () => {
    const errors = lintSql('SELECT (1 + 2 FROM employees;');
    expect(errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ msg: '1 unclosed parenthesis', sev: 'error' }),
    ]));
  });

  it('returns parser errors with location details', () => {
    const errors = lintSql('SELECT * FROM employees WHERE;');
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]).toEqual(expect.objectContaining({ line: 1, sev: 'error' }));
  });
});
