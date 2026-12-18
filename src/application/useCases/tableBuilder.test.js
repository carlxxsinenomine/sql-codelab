import {
  createTableColumn,
  updateTableColumn,
  addTableColumn,
  removeTableColumn,
  moveTableColumn,
  generateTableSQL,
  needsLength,
} from './tableBuilder.js';

describe('table builder use cases', () => {
  it('creates default columns with a stable id', () => {
    expect(createTableColumn({ id: 'c1' })).toEqual({
      id: 'c1',
      name: '',
      type: 'VARCHAR',
      length: '255',
      defaultVal: 'None',
      nullable: true,
      index: '---',
      autoInc: false,
      comment: '',
    });
  });

  it('updates, adds, removes, and reorders columns immutably', () => {
    const a = createTableColumn({ id: 'a' });
    const b = createTableColumn({ id: 'b' });
    const c = createTableColumn({ id: 'c' });

    const updated = updateTableColumn([a, b], 'b', { name: 'email' });
    expect(updated[0]).toBe(a);
    expect(updated[1]).toMatchObject({ id: 'b', name: 'email' });

    const added = addTableColumn([a], b);
    expect(added).toEqual([a, b]);

    const removed = removeTableColumn([a, b, c], 'b');
    expect(removed).toEqual([a, c]);

    const moved = moveTableColumn([a, b, c], 'c', -1);
    expect(moved.map(col => col.id)).toEqual(['a', 'c', 'b']);
    expect(moveTableColumn([a, b], 'a', -1)).toEqual([a, b]);
    expect(moveTableColumn([a, b], 'b', 1)).toEqual([a, b]);
    expect(moveTableColumn([a, b], 'missing', 1)).toEqual([a, b]);
  });

  it('generates CREATE TABLE SQL and exposes length requirements', () => {
    const cols = [
      { ...createTableColumn({ id: '1' }), name: 'id', type: 'INT', index: 'PRIMARY', nullable: false },
      { ...createTableColumn({ id: '2' }), name: 'name', type: 'VARCHAR', length: '100' },
    ];
    const sql = generateTableSQL({ tableName: 'users', ifNotExists: true, cols, customDefaults: {} });

    expect(sql).toContain('CREATE TABLE IF NOT EXISTS `users` (');
    expect(sql).toContain('`id` INT NOT NULL');
    expect(sql).toContain('`name` VARCHAR(100)');
    expect(sql).toContain('PRIMARY KEY (`id`)');
    expect(needsLength('VARCHAR')).toBe(true);
    expect(needsLength('INT')).toBe(false);
  });
});
