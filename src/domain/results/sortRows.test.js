import { sortResultRows } from './sortRows.js'

const result = {
  cols: ['name', 'salary'],
  rows: [['Carol', 110000], ['Alice', 95000], ['Bob', 72000]],
}

describe('sortResultRows', () => {
  it('sorts ascending and descending without mutating the original result', () => {
    const asc = sortResultRows(result, 'salary', 'asc')
    expect(asc.rows.map(r => r[0])).toEqual(['Bob', 'Alice', 'Carol'])
    expect(result.rows.map(r => r[0])).toEqual(['Carol', 'Alice', 'Bob'])

    const desc = sortResultRows(result, 'salary', 'desc')
    expect(desc.rows.map(r => r[0])).toEqual(['Carol', 'Alice', 'Bob'])
  })

  it('sorts string columns and keeps nulls last in ascending order', () => {
    const sorted = sortResultRows({
      cols: ['name'],
      rows: [['Zoe'], [null], ['Ada']],
    }, 'name', 'asc')
    expect(sorted.rows).toEqual([['Ada'], ['Zoe'], [null]])
  })

  it('returns the original result when no sort column or an unknown column is provided', () => {
    expect(sortResultRows(result, null, 'asc')).toBe(result)
    expect(sortResultRows(result, 'missing', 'asc')).toBe(result)
    expect(sortResultRows(null, 'salary', 'asc')).toBeNull()
  })
})
