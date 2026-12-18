import { getChartConfig } from './chartConfig.js'

describe('getChartConfig', () => {
  it('builds chart data from the first string column and all numeric columns', () => {
    const config = getChartConfig(
      ['name', 'salary', 'bonus'],
      [['Alice', 95000, 5000], ['Bob', 72000, 3000]],
    )
    expect(config).toEqual({
      data: [
        { _lbl: 'Alice', salary: 95000, bonus: 5000 },
        { _lbl: 'Bob', salary: 72000, bonus: 3000 },
      ],
      numCols: ['salary', 'bonus'],
    })
  })

  it('uses generated row labels when there is no string column', () => {
    const config = getChartConfig(['total'], [[10], [20]])
    expect(config).toEqual({
      data: [{ _lbl: 'Row 1', total: 10 }, { _lbl: 'Row 2', total: 20 }],
      numCols: ['total'],
    })
  })

  it('returns null when there is no numeric data or the result is empty', () => {
    expect(getChartConfig(['name'], [['Alice']])).toBeNull()
    expect(getChartConfig([], [])).toBeNull()
    expect(getChartConfig(['name', 'salary'], [])).toBeNull()
  })
})
