import { createInMemoryDatabase } from './inMemoryDatabaseFactory.js';

describe('createInMemoryDatabase', () => {
  it('creates a seeded database by default', () => {
    const db = createInMemoryDatabase();
    expect(Object.keys(db.getTables())).toEqual(['departments', 'employees', 'products', 'orders']);
    expect(db.getTables().employees.rows).toHaveLength(10);
    expect(db.run('SELECT name FROM employees WHERE id = 1;')[0].rows).toEqual([['Alice Chen']]);
  });

  it('creates an empty database when seeded is false', () => {
    const db = createInMemoryDatabase({ seeded: false });
    expect(db.getTables()).toEqual({});
    expect(() => db.run('SELECT * FROM employees;')).toThrow("Table 'employees' not found");
  });

  it('executes SQL and resets to the seed data', () => {
    const db = createInMemoryDatabase();
    db.run('DELETE FROM employees;');
    expect(db.getTables().employees.rows).toHaveLength(0);

    db.reset();
    expect(db.getTables().employees.rows).toHaveLength(10);
  });

  it('serializes and restores database state', () => {
    const db = createInMemoryDatabase();
    db.run('CREATE TABLE notes (id INT); INSERT INTO notes VALUES (7);');
    const snapshot = db.serialize();

    const restored = createInMemoryDatabase({ seeded: false });
    restored.restore(snapshot);

    expect(restored.getTables().notes.rows).toEqual([[7]]);
    expect(restored.getTables().employees.rows).toHaveLength(10);
    expect(restored.getTables()).not.toBe(snapshot);
  });
});
