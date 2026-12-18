import { detectRelationships, inferColType } from './relationships.js'

const schema = {
  departments: { cols: ['id', 'name', 'location'], rows: [[1, 'Engineering', 'Floor 3']] },
  employees: { cols: ['id', 'name', 'department_id', 'salary', 'hire_date'], rows: [[1, 'Alice', 1, 95000, '2020-03-15']] },
  products: { cols: ['id', 'name', 'category', 'price', 'stock'], rows: [[1, 'Laptop', 'Electronics', 1299.99, 45]] },
  orders: { cols: ['id', 'product_id', 'quantity', 'total', 'order_date'], rows: [[1, 1, 2, 2599.98, '2024-01-15']] },
}

describe('detectRelationships', () => {
  it('detects foreign keys based on *_id column names', () => {
    const relationships = detectRelationships(schema)
    expect(relationships).toEqual(expect.arrayContaining([
      expect.objectContaining({ fromTable: 'employees', fromCol: 'department_id', toTable: 'departments', toCol: 'id' }),
      expect.objectContaining({ fromTable: 'orders', fromCol: 'product_id', toTable: 'products', toCol: 'id' }),
    ]))
    expect(relationships.every(r => r.color)).toBe(true)
  })

  it('ignores the primary id column and unknown references', () => {
    const relationships = detectRelationships({
      items: { cols: ['id', 'name', 'owner_id'], rows: [] },
    })
    expect(relationships).toEqual([])
  })
})

describe('inferColType', () => {
  it('infers ids, integers, decimals, dates, and strings', () => {
    const table = {
      cols: ['id', 'qty', 'price', 'created_at', 'code', 'title'],
      rows: [[1, 2, 12.5, '2024-01-15', 'AB', 'A longer title']],
    }
    expect(inferColType(table, 'id', 0)).toBe('int')
    expect(inferColType(table, 'qty', 1)).toBe('int')
    expect(inferColType(table, 'price', 2)).toBe('decimal')
    expect(inferColType(table, 'created_at', 3)).toBe('date')
    expect(inferColType(table, 'code', 4)).toBe('char(2)')
    expect(inferColType(table, 'title', 5)).toBe('varchar(48)')
    expect(inferColType({ cols: ['x'], rows: [] }, 'x', 0)).toBe('text')
  })
})
