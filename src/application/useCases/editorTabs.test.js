import { buildEditor, createEditorFactory, updateEditor, closeEditor, renameEditor } from './editorTabs.js';

describe('editor tab use cases', () => {
  it('builds editor state with empty execution and lint fields', () => {
    expect(buildEditor({ id: 1, name: 'Query 1', sql: 'SELECT 1;' })).toEqual({
      id: 1,
      name: 'Query 1',
      sql: 'SELECT 1;',
      results: null,
      execErr: null,
      lintErrors: [],
    });
  });

  it('creates named editors with incrementing counters', () => {
    let id = 0;
    const makeEditor = createEditorFactory({
      makeId: () => ++id,
      defaultSql: 'SELECT 1;',
      startIndex: 3,
    });

    expect(makeEditor()).toMatchObject({ id: 1, name: 'Query 3', sql: 'SELECT 1;' });
    expect(makeEditor('SELECT 2;')).toMatchObject({ id: 2, name: 'Query 4', sql: 'SELECT 2;' });
  });

  it('updates one editor immutably', () => {
    const editors = [
      { id: 1, name: 'One', sql: 'a' },
      { id: 2, name: 'Two', sql: 'b' },
    ];
    const updated = updateEditor(editors, 2, { sql: 'c' });
    expect(updated).not.toBe(editors);
    expect(updated[0]).toBe(editors[0]);
    expect(updated[1]).toEqual({ id: 2, name: 'Two', sql: 'c' });
  });

  it('closes an inactive tab without changing the active tab', () => {
    const editors = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const outcome = closeEditor(editors, 2, 1, () => ({ id: 99 }));
    expect(outcome.editors.map(e => e.id)).toEqual([1, 3]);
    expect(outcome.activeId).toBe(1);
  });

  it('activates the last remaining tab when closing the active tab', () => {
    const editors = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const outcome = closeEditor(editors, 3, 3, () => ({ id: 99 }));
    expect(outcome.editors.map(e => e.id)).toEqual([1, 2]);
    expect(outcome.activeId).toBe(2);
  });

  it('creates a replacement editor when closing the last tab', () => {
    const editors = [{ id: 1 }];
    const outcome = closeEditor(editors, 1, 1, () => ({ id: 99 }));
    expect(outcome.editors).toEqual([{ id: 99 }]);
    expect(outcome.activeId).toBe(99);
  });

  it('renames an editor with trimmed text and ignores blank names', () => {
    const editors = [{ id: 1, name: 'Query 1' }];
    expect(renameEditor(editors, 1, '  Sales report  ')).toEqual([{ id: 1, name: 'Sales report' }]);
    expect(renameEditor(editors, 1, '   ')).toBe(editors);
  });
});
