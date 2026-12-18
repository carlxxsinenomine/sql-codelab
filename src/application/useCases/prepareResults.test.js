import { prepareResults } from './prepareResults.js';

describe('prepareResults', () => {
  const rowsResult = {
    kind: 'rows',
    cols: ['name', 'salary'],
    rows: [['Bob', 72000], ['Alice', 95000]],
  };

  it('selects the last row result, keeps messages, and prepares sorting and chart data', () => {
    const results = [
      { kind: 'msg', msg: 'created' },
      { kind: 'rows', cols: ['x'], rows: [[1]] },
      rowsResult,
      { kind: 'msg', msg: 'done' },
    ];

    const prepared = prepareResults(results, 'salary', 'desc');

    expect(prepared.displayResult).toBe(rowsResult);
    expect(prepared.messages).toEqual([{ kind: 'msg', msg: 'created' }, { kind: 'msg', msg: 'done' }]);
    expect(prepared.sortedResult.rows).toEqual([['Alice', 95000], ['Bob', 72000]]);
    expect(prepared.chartConfig).toEqual({
      data: [
        { _lbl: 'Alice', salary: 95000 },
        { _lbl: 'Bob', salary: 72000 },
      ],
      numCols: ['salary'],
    });
  });

  it('handles missing or empty results', () => {
    expect(prepareResults(undefined, null, 'asc')).toEqual({
      displayResult: null,
      messages: [],
      sortedResult: null,
      chartConfig: null,
    });
    expect(prepareResults([], 'name', 'asc')).toEqual({
      displayResult: null,
      messages: [],
      sortedResult: null,
      chartConfig: null,
    });
  });

  it('returns a null chart config when there are no numeric columns', () => {
    const prepared = prepareResults([{ kind: 'rows', cols: ['name'], rows: [['Alice']] }], null, 'asc');
    expect(prepared.sortedResult.rows).toEqual([['Alice']]);
    expect(prepared.chartConfig).toBeNull();
  });
});
