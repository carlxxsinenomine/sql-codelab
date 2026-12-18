import { lint } from '../../domain/sql/linter.js';

function lintSql(sql) {
  try {
    return lint(sql);
  } catch {
    return [];
  }
}

export { lintSql };
