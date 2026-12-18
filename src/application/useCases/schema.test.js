import { buildRelationships, describeColumnType } from './schema.js';

describe('schema use cases', () => {
  const schema = {
    departments: { cols: ['id', 'name'], rows: [[1, 'Engineering']] },
    employees: { cols: ['id', 'department_id', 'salary'], rows: [[1, 1, 95000]] },
  };

  it('builds table relationships through the domain helper', () => {
    expect(buildRelationships(schema)).toEqual([
      expect.objectContaining({
        fromTable: 'employees',
        fromCol: 'department_id',
        toTable: 'departments',
        toCol: 'id',
      }),
    ]);
  });

  it('describes column types through the domain helper', () => {
    expect(describeColumnType(schema.employees, 'id', 0)).toBe('int');
    expect(describeColumnType(schema.employees, 'salary', 2)).toBe('int');
  });
});
