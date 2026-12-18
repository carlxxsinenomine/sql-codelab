import { SQL_KW, SQL_FN } from '../../domain/sql/keywords.js';

function buildAutocompletePool(tables = {}) {
  const keywords = [...SQL_KW].map(label => ({ label, kind: 'kw' }));
  const functions = [...SQL_FN].map(label => ({ label, kind: 'fn' }));
  const tableNames = Object.keys(tables).map(label => ({ label, kind: 'tbl' }));
  const seenColumns = new Set();
  const columns = Object.values(tables).flatMap(table =>
    table.cols
      .filter(col => {
        if (seenColumns.has(col)) return false;
        seenColumns.add(col);
        return true;
      })
      .map(label => ({ label, kind: 'col' })),
  );
  return [...keywords, ...functions, ...tableNames, ...columns];
}

function getAutocompleteMatches(pool, text, cursor) {
  let start = cursor;
  while (start > 0 && /\w/.test(text[start - 1])) start--;
  const word = text.slice(start, cursor);
  if (!word) return { matches: [], wordStart: start, word };
  const upper = word.toUpperCase();
  const matches = pool
    .filter(item => item.label.toUpperCase().startsWith(upper) && item.label.toUpperCase() !== upper)
    .slice(0, 20);
  return { matches, wordStart: start, word };
}

export { buildAutocompletePool, getAutocompleteMatches };
