import { buildAutocompletePool, getAutocompleteMatches } from './autocomplete.js';

const tables = {
  employees: { cols: ['id', 'name', 'department_id'] },
  departments: { cols: ['id', 'name', 'location'] },
};

describe('buildAutocompletePool', () => {
  it('includes keywords, functions, tables, and deduplicated columns', () => {
    const pool = buildAutocompletePool(tables);

    expect(pool).toEqual(expect.arrayContaining([
      { label: 'SELECT', kind: 'kw' },
      { label: 'COUNT', kind: 'fn' },
      { label: 'employees', kind: 'tbl' },
      { label: 'departments', kind: 'tbl' },
      { label: 'location', kind: 'col' },
    ]));
    const columnLabels = pool.filter(item => item.kind === 'col').map(item => item.label);
    expect(columnLabels).toEqual(['id', 'name', 'department_id', 'location']);
  });

  it('works without tables', () => {
    const pool = buildAutocompletePool();
    expect(pool.some(item => item.kind === 'kw')).toBe(true);
    expect(pool.some(item => item.kind === 'tbl')).toBe(false);
  });
});

describe('getAutocompleteMatches', () => {
  const pool = buildAutocompletePool(tables);

  it('matches prefix candidates case-insensitively and excludes an exact word', () => {
    const partial = getAutocompleteMatches(pool, 'SELECT em', 9);
    expect(partial.word).toBe('em');
    expect(partial.wordStart).toBe(7);
    expect(partial.matches).toEqual([{ label: 'employees', kind: 'tbl' }]);

    const exact = getAutocompleteMatches(pool, 'SELECT', 6);
    expect(exact.matches.some(item => item.label === 'SELECT')).toBe(false);
  });

  it('limits matches to 20 candidates', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ label: `col_${i}`, kind: 'col' }));
    const result = getAutocompleteMatches(many, 'col_', 4);
    expect(result.matches).toHaveLength(20);
  });

  it('returns no matches when the cursor is not after a word', () => {
    expect(getAutocompleteMatches(pool, 'SELECT ', 7)).toEqual({ matches: [], wordStart: 7, word: '' });
    expect(getAutocompleteMatches(pool, 'SELECT xyz', 10)).toEqual({ matches: [], wordStart: 7, word: 'xyz' });
  });
});
