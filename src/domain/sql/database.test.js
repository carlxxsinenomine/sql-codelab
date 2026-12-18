import { Database } from './database.js'

const query = (db, sql) => db.run(sql)[0]

describe('Database engine', () => {
  it('seeds the sample tables', () => {
    const db = new Database()
    expect(Object.keys(db.tables)).toEqual(['departments', 'employees', 'products', 'orders'])
    expect(db.tables.employees.rows).toHaveLength(10)
  })

  it('executes SELECT, WHERE, ORDER BY, DISTINCT, LIMIT, and OFFSET', () => {
    const db = new Database()

    const filtered = query(db, 'SELECT name, salary FROM employees WHERE salary > 90000 ORDER BY salary DESC;')
    expect(filtered.kind).toBe('rows')
    expect(filtered.cols).toEqual(['name', 'salary'])
    expect(filtered.rows[0]).toEqual(['Carol White', 110000])
    expect(filtered.rows.every(([, salary]) => salary > 90000)).toBe(true)

    const categories = query(db, 'SELECT DISTINCT category FROM products ORDER BY category;')
    expect(categories.rows.map(([c]) => c)).toEqual(['Electronics', 'Furniture', 'Office', 'Stationery'])

    const limited = query(db, 'SELECT name FROM employees ORDER BY id LIMIT 1, 1;')
    expect(limited.rows).toEqual([['Bob Smith']])
  })

  it('executes INNER and LEFT joins', () => {
    const db = new Database()

    const inner = query(db, `
      SELECT e.name, d.name AS department
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      ORDER BY e.id;
    `)
    expect(inner.cols).toEqual(['name', 'department'])
    expect(inner.rows[0]).toEqual(['Alice Chen', 'Engineering'])
    expect(inner.rows).toHaveLength(10)

    const left = query(db, `
      SELECT e.name, d.name AS department
      FROM employees e
      LEFT JOIN departments d ON e.department_id = 999
      ORDER BY e.id;
    `)
    expect(left.rows).toHaveLength(10)
    expect(left.rows[0]).toEqual(['Alice Chen', null])
  })

  it('supports GROUP BY, HAVING, and aggregate functions', () => {
    const db = new Database()
    const result = query(db, `
      SELECT department_id, COUNT(*) AS headcount, ROUND(AVG(salary), 0) AS avg_salary
      FROM employees
      GROUP BY department_id
      HAVING COUNT(*) > 2
      ORDER BY department_id;
    `)
    expect(result.rows).toEqual([[1, 4, 101250]])
  })

  it('evaluates expressions, string functions, CASE, and NULL helpers', () => {
    const db = new Database()
    const result = query(db, `
      SELECT
        UPPER(SUBSTR(name, 1, 5)) || '-' || LENGTH(name) AS label,
        CASE WHEN salary >= 100000 THEN 'Senior' ELSE 'Other' END AS level,
        COALESCE(NULLIF(salary, 95000), 0) AS adjusted
      FROM employees
      WHERE id = 1;
    `)
    expect(result.rows).toEqual([['ALICE-10', 'Other', 0]])
  })

  it('supports CREATE TABLE, INSERT, UPDATE, DELETE, and DROP for multiple tables', () => {
    const db = new Database()
    const messages = db.run(`
      CREATE TABLE customers (id INTEGER, name VARCHAR(50), active BOOLEAN);
      INSERT INTO customers (id, name, active) VALUES (1, 'Ada', TRUE), (2, 'Linus', FALSE);
      UPDATE customers SET name = 'Ada Lovelace' WHERE id = 1;
      DELETE FROM customers WHERE id = 2;
      CREATE TABLE temp_a (id INTEGER);
      CREATE TABLE temp_b (id INTEGER);
      DROP TABLE temp_a, temp_b;
    `)

    expect(messages.every(m => m.kind === 'msg')).toBe(true)
    expect(query(db, 'SELECT * FROM customers;').rows).toEqual([[1, 'Ada Lovelace', true]])
    expect(db.tables.temp_a).toBeUndefined()
    expect(db.tables.temp_b).toBeUndefined()
  })

  it('throws helpful errors for missing tables and invalid statements', () => {
    const db = new Database()
    expect(() => query(db, 'SELECT * FROM missing_table;')).toThrow("Table 'missing_table' not found")
    expect(() => query(db, 'CREATE TABLE employees (id INTEGER);')).toThrow("Table 'employees' already exists")
    expect(() => query(db, 'SELECT * FROM employees WHERE;')).toThrow('Unexpected end of expression')
  })

  it('resets to the original seed data', () => {
    const db = new Database()
    db.run('DELETE FROM employees;')
    expect(db.tables.employees.rows).toHaveLength(0)
    db.seed()
    expect(db.tables.employees.rows).toHaveLength(10)
  })

  it('exports and imports isolated table snapshots', () => {
    const db = new Database()
    db.run('DELETE FROM employees;')
    const snapshot = db.exportTables()

    const restored = new Database()
    restored.importTables(snapshot)
    expect(restored.tables.employees.rows).toHaveLength(0)

    snapshot.employees.rows.push([999, 'Mutation', 1, 1, '2026-01-01'])
    expect(restored.tables.employees.rows).toHaveLength(0)
    expect(() => restored.importTables(null)).toThrow('Invalid database snapshot')
  })
})
