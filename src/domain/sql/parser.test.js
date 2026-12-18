import { tokenize } from './tokenizer.js'
import { SQLParser } from './parser.js'

const parse = (sql) => new SQLParser(tokenize(sql)).stmt()

describe('SQLParser', () => {
  it('parses a SELECT with joins, filtering, grouping, ordering, and pagination', () => {
    const ast = parse(`
      SELECT DISTINCT d.name AS department, COUNT(*) AS total
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE e.salary > 80000 AND e.name LIKE 'A%'
      GROUP BY d.name
      HAVING COUNT(*) > 1
      ORDER BY total DESC
      LIMIT 2 OFFSET 1;
    `)

    expect(ast.T).toBe('SELECT')
    expect(ast.distinct).toBe(true)
    expect(ast.cols).toHaveLength(2)
    expect(ast.cols[0]).toMatchObject({ alias: 'department' })
    expect(ast.from).toMatchObject({ name: 'employees', alias: 'e' })
    expect(ast.joins).toHaveLength(1)
    expect(ast.joins[0]).toMatchObject({ jt: 'LEFT', t: { name: 'departments', alias: 'd' } })
    expect(ast.where.T).toBe('binop')
    expect(ast.groupBy).toHaveLength(1)
    expect(ast.having).not.toBeNull()
    expect(ast.orderBy).toEqual([expect.objectContaining({ d: 'DESC' })])
    expect(ast.limit).toBe(2)
    expect(ast.offset).toBe(1)
  })

  it('parses MySQL-style LIMIT offset, count', () => {
    const ast = parse('SELECT * FROM employees LIMIT 1, 1;')
    expect(ast.offset).toBe(1)
    expect(ast.limit).toBe(1)
  })

  it('parses DDL and DML statements', () => {
    expect(parse('CREATE TABLE IF NOT EXISTS t (id INTEGER, name VARCHAR(50));')).toMatchObject({
      T: 'CREATE',
      name: 't',
      cols: [{ name: 'id', type: 'INTEGER' }, { name: 'name', type: 'VARCHAR' }],
    })
    expect(parse("INSERT INTO t (id, name) VALUES (1, 'a'), (2, 'b');")).toMatchObject({
      T: 'INSERT',
      name: 't',
      cols: ['id', 'name'],
    })
    expect(parse('UPDATE t SET name = \'c\' WHERE id = 1;')).toMatchObject({ T: 'UPDATE', name: 't' })
    expect(parse('DELETE FROM t WHERE id = 1;')).toMatchObject({ T: 'DELETE', name: 't' })
    expect(parse('DROP TABLE IF EXISTS a, b;')).toMatchObject({ T: 'DROP', names: ['a', 'b'] })
  })

  it('parses CASE expressions and function calls', () => {
    const ast = parse("SELECT CASE WHEN salary >= 100000 THEN 'Senior' ELSE 'Other' END AS level, UPPER(name) FROM employees;")
    expect(ast.cols[0].expr.T).toBe('case')
    expect(ast.cols[1].expr).toMatchObject({ T: 'call', fn: 'UPPER' })
  })

  it('reports parse errors for unsupported or incomplete statements', () => {
    expect(() => parse('EXPLAIN SELECT 1;')).toThrow("Unknown statement: 'EXPLAIN'")
    expect(() => parse('SELECT * FROM employees WHERE;')).toThrow('Unexpected token')
  })
})
