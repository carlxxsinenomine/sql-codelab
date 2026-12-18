import {
  COL_TYPES,
  COL_DEFAULTS,
  COL_INDEXES,
  needsLength as domainNeedsLength,
  buildCreateTableSQL,
} from '../../domain/tableBuilder.js';

function needsLength(type) {
  return domainNeedsLength(type);
}

function generateTableSQL(options) {
  return buildCreateTableSQL(options);
}

function createTableColumn({ id = Date.now() + Math.random() } = {}) {
  return {
    id,
    name: '',
    type: 'VARCHAR',
    length: '255',
    defaultVal: 'None',
    nullable: true,
    index: '---',
    autoInc: false,
    comment: '',
  };
}

function updateTableColumn(cols, id, patch) {
  return cols.map(col => (col.id === id ? { ...col, ...patch } : col));
}

function addTableColumn(cols, column) {
  return [...cols, column];
}

function removeTableColumn(cols, id) {
  return cols.filter(col => col.id !== id);
}

function moveTableColumn(cols, id, direction) {
  const index = cols.findIndex(col => col.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= cols.length) return cols;
  const next = [...cols];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export {
  COL_TYPES,
  COL_DEFAULTS,
  COL_INDEXES,
  needsLength,
  generateTableSQL,
  createTableColumn,
  updateTableColumn,
  addTableColumn,
  removeTableColumn,
  moveTableColumn,
};
