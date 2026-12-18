import { executeQuery, executePracticeQuery } from './executeQuery.js';

describe('executeQuery', () => {
  it('returns the database results when execution succeeds', () => {
    const results = [{ kind: 'rows', cols: ['id'], rows: [[1]] }];
    const database = { run: vi.fn(() => results) };

    const outcome = executeQuery(database, 'SELECT 1;');

    expect(database.run).toHaveBeenCalledWith('SELECT 1;');
    expect(outcome).toEqual({ ok: true, results, error: null });
  });

  it('returns the error message when execution throws', () => {
    const database = { run: vi.fn(() => { throw new Error("Table 'missing' not found"); }) };

    const outcome = executeQuery(database, 'SELECT * FROM missing;');

    expect(outcome).toEqual({ ok: false, results: null, error: "Table 'missing' not found" });
  });

  it('handles non-Error thrown values', () => {
    const database = { run: vi.fn(() => { throw 'boom'; }) };
    expect(executeQuery(database, 'bad')).toEqual({ ok: false, results: null, error: 'boom' });
  });
});

describe('executePracticeQuery', () => {
  it('returns the last statement result', () => {
    const database = {
      run: vi.fn(() => [
        { kind: 'msg', msg: 'ok' },
        { kind: 'rows', cols: ['name'], rows: [['Alice']] },
      ]),
    };

    expect(executePracticeQuery(database, 'CREATE TABLE t (id INT); SELECT name FROM t;')).toEqual({
      ok: true,
      result: { kind: 'rows', cols: ['name'], rows: [['Alice']] },
      error: null,
    });
  });

  it('returns a null result when no statements are present', () => {
    const database = { run: vi.fn(() => []) };
    expect(executePracticeQuery(database, '')).toEqual({ ok: true, result: null, error: null });
  });

  it('propagates execution errors', () => {
    const database = { run: vi.fn(() => { throw new Error('bad sql'); }) };
    expect(executePracticeQuery(database, 'bad')).toEqual({ ok: false, result: null, error: 'bad sql' });
  });
});
