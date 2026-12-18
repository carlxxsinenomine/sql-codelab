import { detectRelationships, inferColType } from '../../domain/schema/relationships.js';

function buildRelationships(schema) {
  return detectRelationships(schema);
}

function describeColumnType(table, column, columnIndex) {
  return inferColType(table, column, columnIndex);
}

export { buildRelationships, describeColumnType };
