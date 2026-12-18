import { Database } from '../../domain/sql/database.js';

function createInMemoryDatabase({ seeded = true } = {}) {
  const database = new Database();
  if (!seeded) {
    database.tables = {};
  }
  return {
    run(sql) {
      return database.run(sql);
    },
    getTables() {
      return database.tables;
    },
    reset() {
      database.seed();
    },
    serialize() {
      return database.exportTables();
    },
    restore(tables) {
      database.importTables(tables);
    },
  };
}

export { createInMemoryDatabase };
