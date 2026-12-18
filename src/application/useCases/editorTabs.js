import { DEFAULT_SQL } from '../content.js';

function buildEditor({ id, name, sql = DEFAULT_SQL }) {
  return {
    id,
    name,
    sql,
    results: null,
    execErr: null,
    lintErrors: [],
  };
}

function createEditorFactory({
  makeId = () => Date.now() + Math.random(),
  defaultSql = DEFAULT_SQL,
  startIndex = 1,
} = {}) {
  let counter = startIndex;
  return function makeEditor(sql = defaultSql) {
    return buildEditor({ id: makeId(), name: `Query ${counter++}`, sql });
  };
}

function updateEditor(editors, id, patch) {
  return editors.map(editor => (editor.id === id ? { ...editor, ...patch } : editor));
}

function closeEditor(editors, id, activeId, createReplacement) {
  const remaining = editors.filter(editor => editor.id !== id);
  if (remaining.length === 0) {
    const fresh = createReplacement();
    return { editors: [fresh], activeId: fresh.id };
  }
  return {
    editors: remaining,
    activeId: id === activeId ? remaining[remaining.length - 1].id : activeId,
  };
}

function renameEditor(editors, id, name) {
  const trimmed = name.trim();
  if (!trimmed) return editors;
  return updateEditor(editors, id, { name: trimmed });
}

export { buildEditor, createEditorFactory, updateEditor, closeEditor, renameEditor };
