import { createInMemoryDatabase } from '../../infrastructure/database/inMemoryDatabaseFactory.js';
import { DEFAULT_SQL } from '../../application/content.js';
import { PRACTICE_PROBLEMS } from '../../application/content.js';
import {
  createAppStore,
  selectActiveDatabase,
  selectActiveEditor,
  selectActiveFolder,
  selectActiveSql,
} from './createAppStore.js';

function createMemoryPersistence(initial = null) {
  let snapshot = initial;
  return {
    load: vi.fn(() => snapshot),
    save: vi.fn(state => {
      snapshot = JSON.parse(JSON.stringify(state));
    }),
    clear: vi.fn(() => {
      snapshot = null;
    }),
    getSnapshot: () => snapshot,
  };
}

function createDeps(overrides = {}) {
  return {
    createDatabase: createInMemoryDatabase,
    clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    fileExport: { downloadText: vi.fn() },
    persistence: null,
    ...overrides,
  };
}

describe('createAppStore', () => {
  it('initializes default workspace, editor, layout, and feature state', () => {
    const store = createAppStore(createDeps());
    const state = store.getState();

    expect(state.tab).toBe('editor');
    expect(state.editors).toHaveLength(1);
    expect(state.editors[0]).toMatchObject({
      name: 'Query 1',
      sql: DEFAULT_SQL,
      results: null,
      execErr: null,
      lintErrors: [],
    });
    expect(state.activeId).toBe(state.editors[0].id);
    expect(state.folders).toHaveLength(1);
    expect(state.folders[0].name).toBe('Default DB');
    expect(state.folders[0].db.getTables().employees.rows).toHaveLength(10);
    expect(state.activeFolderId).toBe(state.folders[0].id);
    expect(state.expandedFolderIds.has(state.activeFolderId)).toBe(true);
    expect(state.expandedTbls.has('employees')).toBe(true);
    expect(state.expandedTbls.has('departments')).toBe(true);
    expect(state.sidebarOpen).toBe(true);
    expect(state.sidebarWidth).toBe(210);
    expect(state.resultsOpen).toBe(true);
    expect(state.resultsHeight).toBe(42);
    expect(state.practice.selectedId).toBe(PRACTICE_PROBLEMS[0].id);
    expect(state.practice.completed).toBeInstanceOf(Set);
    expect(state.practice.completed.size).toBe(0);
    expect(state.tableBuilder.cols).toHaveLength(3);
    expect(state.erDiagram.positions).toEqual({});
  });

  it('exposes active workspace and editor selectors', () => {
    const store = createAppStore(createDeps());
    const state = store.getState();

    expect(selectActiveFolder(state)).toBe(state.folders[0]);
    expect(selectActiveDatabase(state)).toBe(state.folders[0].db);
    expect(selectActiveEditor(state)).toBe(state.editors[0]);
    expect(selectActiveSql(state)).toBe(DEFAULT_SQL);
  });

  it('runs queries, records execution errors, and increments schema versions', () => {
    const store = createAppStore(createDeps());

    store.getState().runActiveQuery();
    let state = store.getState();
    expect(state.editors[0].results).toEqual([
      expect.objectContaining({ kind: 'rows', cols: ['name', 'department', 'salary'] }),
    ]);
    expect(state.editors[0].results[0].rows).toHaveLength(7);
    expect(state.schemaVer).toBe(1);

    store.getState().setSql('SELECT * FROM missing;');
    store.getState().runActiveQuery();
    state = store.getState();
    expect(state.editors[0].results).toBeNull();
    expect(state.editors[0].execErr).toContain("Table 'missing' not found");
    expect(state.schemaVer).toBe(1);

    store.getState().setSql('DELETE FROM employees;');
    store.getState().runActiveQuery();
    state = store.getState();
    expect(state.schemaVer).toBe(2);
    expect(selectActiveDatabase(state).getTables().employees.rows).toHaveLength(0);
  });

  it('manages editor tabs, renaming, linting, SQL actions, and export', () => {
    const fileExport = { downloadText: vi.fn() };
    const store = createAppStore(createDeps({ fileExport }));
    const firstId = store.getState().editors[0].id;

    store.getState().addEditor();
    let state = store.getState();
    expect(state.editors).toHaveLength(2);
    expect(state.activeId).toBe(state.editors[1].id);
    expect(state.editors[1].name).toBe('Query 2');
    expect(state.editors[1].sql).toContain('-- New query');

    store.getState().startRenameEditor(firstId);
    store.getState().setRenameVal('  Sales  ');
    store.getState().commitRenameEditor();
    state = store.getState();
    expect(state.editors[0].name).toBe('Sales');
    expect(state.renamingId).toBeNull();

    store.getState().setSql('SELECT (1 + 2 FROM employees;');
    store.getState().lintActiveEditor();
    expect(store.getState().editors[1].lintErrors.length).toBeGreaterThan(0);

    store.getState().setSql('SELECT 1;');
    store.getState().exportSql();
    expect(fileExport.downloadText).toHaveBeenCalledWith('Query 2.sql', 'SELECT 1;');

    store.getState().resetSql();
    expect(store.getState().editors[1].sql).toBe(DEFAULT_SQL);
    store.getState().clearSql();
    expect(store.getState().editors[1].sql).toBe('');

    const secondId = store.getState().editors[1].id;
    store.getState().closeEditor(secondId);
    state = store.getState();
    expect(state.editors).toHaveLength(1);
    expect(state.activeId).toBe(firstId);

    store.getState().closeEditor(firstId);
    state = store.getState();
    expect(state.editors).toHaveLength(1);
    expect(state.activeId).toBe(state.editors[0].id);
  });

  it('manages workspace folders, database isolation, renaming, deletion, and reset', () => {
    const store = createAppStore(createDeps());

    store.getState().addFolder();
    let state = store.getState();
    expect(state.folders).toHaveLength(2);
    const defaultFolderId = state.folders[0].id;
    const scratchFolderId = state.folders[1].id;
    expect(state.activeFolderId).toBe(scratchFolderId);
    expect(state.folders[1].name).toBe('Database 2');
    expect(state.folders[1].db.getTables()).toEqual({});
    expect(state.expandedFolderIds.has(scratchFolderId)).toBe(true);

    store.getState().setSql('CREATE TABLE notes (id INT); INSERT INTO notes VALUES (1);');
    store.getState().runActiveQuery();
    expect(store.getState().folders[1].db.getTables().notes.rows).toEqual([[1]]);
    expect(store.getState().folders[0].db.getTables().notes).toBeUndefined();

    store.getState().openFolder(defaultFolderId);
    state = store.getState();
    expect(state.activeFolderId).toBe(defaultFolderId);
    expect(state.editors[0].results).toBeNull();
    expect(state.editors[0].execErr).toBeNull();

    store.getState().setSql('DELETE FROM employees;');
    store.getState().runActiveQuery();
    expect(store.getState().folders[0].db.getTables().employees.rows).toHaveLength(0);
    store.getState().resetActiveDb();
    expect(store.getState().folders[0].db.getTables().employees.rows).toHaveLength(10);

    store.getState().startFolderRename(scratchFolderId);
    store.getState().setFolderRenameVal('Scratch');
    store.getState().commitFolderRename();
    state = store.getState();
    expect(state.folders[1].name).toBe('Scratch');

    store.getState().deleteFolder(defaultFolderId);
    state = store.getState();
    expect(state.folders).toHaveLength(1);
    expect(state.activeFolderId).toBe(scratchFolderId);
    expect(state.folders[0].name).toBe('Scratch');

    store.getState().deleteFolder(scratchFolderId);
    expect(store.getState().folders).toHaveLength(1);
  });

  it('manages layout, result view/sorting, cookbook, clipboard, and snippet actions', () => {
    vi.useFakeTimers();
    try {
      const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
      const store = createAppStore(createDeps({ clipboard }));

      store.getState().setResultView('chart');
      expect(store.getState().resultView).toBe('chart');
      store.getState().sortColumn('salary');
      expect(store.getState()).toMatchObject({ sortCol: 'salary', sortDir: 'asc' });
      store.getState().sortColumn('salary');
      expect(store.getState()).toMatchObject({ sortCol: 'salary', sortDir: 'desc' });

      store.getState().setSidebarOpen(false);
      store.getState().setSidebarWidth(999);
      store.getState().setResultsOpen(false);
      store.getState().setResultsHeight(5);
      expect(store.getState()).toMatchObject({
        sidebarOpen: false,
        sidebarWidth: 400,
        resultsOpen: false,
        resultsHeight: 15,
      });

      store.getState().selectCookCategory('joins', true);
      expect(store.getState()).toMatchObject({ cookCat: 'joins', cookSidebarOpen: false });
      store.getState().setCookSidebarOpen(true);
      expect(store.getState().cookSidebarOpen).toBe(true);

      store.getState().copyText('SELECT 2;');
      expect(clipboard.writeText).toHaveBeenCalledWith('SELECT 2;');
      store.getState().copySnippet('SELECT 1;', 'basics-0');
      expect(clipboard.writeText).toHaveBeenCalledWith('SELECT 1;');
      expect(store.getState().copiedSnippet).toBe('basics-0');
      vi.advanceTimersByTime(1500);
      expect(store.getState().copiedSnippet).toBeNull();

      store.getState().runSnippet('SELECT * FROM employees;');
      expect(store.getState().tab).toBe('editor');
      expect(store.getState().editors[0].sql).toBe('SELECT * FROM employees;');
    } finally {
      vi.useRealTimers();
    }
  });

  it('manages practice, table builder, and ER diagram state through use cases', () => {
    const store = createAppStore(createDeps());
    const problem = PRACTICE_PROBLEMS[0];

    store.getState().selectPracticeProblem(PRACTICE_PROBLEMS[1].id);
    let state = store.getState();
    expect(state.practice.selectedId).toBe(PRACTICE_PROBLEMS[1].id);
    expect(state.practice.userSql).toBe('-- Write your SQL here\n\n');

    store.getState().selectPracticeProblem(problem.id);
    store.getState().usePracticeSolution();
    store.getState().runPracticeQuery();
    state = store.getState();
    expect(state.practice.result.rows.length).toBeGreaterThan(0);
    expect(state.practice.checkResult).toBeNull();

    store.getState().checkPracticeAnswer();
    state = store.getState();
    expect(state.practice.checkResult.ok).toBe(true);
    expect(state.practice.completed.has(problem.id)).toBe(true);

    store.getState().togglePracticeHint();
    store.getState().togglePracticeSolution();
    store.getState().setPracticeListOpen(false);
    expect(store.getState().practice).toMatchObject({
      showHint: true,
      showSolution: true,
      listOpen: false,
    });
    store.getState().clearPracticeSql();
    expect(store.getState().practice.userSql).toBe('-- Write your SQL here\n\n');

    store.getState().setTableName('projects');
    store.getState().setTableIfNotExists(false);
    const firstColId = store.getState().tableBuilder.cols[0].id;
    store.getState().updateTableBuilderColumn(firstColId, { name: 'id', type: 'INT' });
    store.getState().setTableBuilderCustomDefault(firstColId, '42');
    store.getState().addTableBuilderColumn();
    expect(store.getState().tableBuilder.cols).toHaveLength(4);
    store.getState().moveTableBuilderColumn(firstColId, 1);
    expect(store.getState().tableBuilder.cols[1].id).toBe(firstColId);
    store.getState().removeTableBuilderColumn(firstColId);
    store.getState().toggleTableBuilderPreview();
    state = store.getState();
    expect(state.tableBuilder).toMatchObject({
      tableName: 'projects',
      ifNotExists: false,
      previewOpen: false,
      customDefaults: { [firstColId]: '42' },
    });
    expect(state.tableBuilder.cols).toHaveLength(3);

    store.getState().setTablePosition('employees', { x: 120, y: 240 });
    expect(store.getState().erDiagram.positions.employees).toEqual({ x: 120, y: 240 });
  });

  it('persists and restores full state including workspace database snapshots', () => {
    const persistence = createMemoryPersistence();
    const store = createAppStore(createDeps({ persistence }));

    store.getState().setTab('cookbook');
    store.getState().addEditor();

    const problem = PRACTICE_PROBLEMS[0];
    store.getState().selectPracticeProblem(problem.id);
    store.getState().usePracticeSolution();
    store.getState().runPracticeQuery();
    store.getState().checkPracticeAnswer();

    store.getState().setSql('DELETE FROM employees;');
    store.getState().runActiveQuery();
    store.getState().addFolder();
    store.getState().setSql('CREATE TABLE notes (id INT); INSERT INTO notes VALUES (1);');
    store.getState().runActiveQuery();
    store.getState().setSidebarOpen(false);
    store.getState().setSidebarWidth(333);
    store.getState().setResultsOpen(false);
    store.getState().setResultsHeight(60);
    store.getState().setResultView('pie');
    store.getState().selectCookCategory('joins');
    store.getState().sortColumn('salary');
    store.getState().toggleTable('employees');

    const firstColId = store.getState().tableBuilder.cols[0].id;
    store.getState().setTableName('projects');
    store.getState().updateTableBuilderColumn(firstColId, { name: 'id', type: 'INT' });
    store.getState().setTablePosition('employees', { x: 120, y: 240 });

    const saved = persistence.getSnapshot();
    expect(saved.version).toBe(1);
    expect(saved.expandedTbls).not.toContain('employees');
    expect(Array.isArray(saved.expandedFolderIds)).toBe(true);
    expect(Array.isArray(saved.practice.completed)).toBe(true);
    expect(saved.practice.completed).toContain(problem.id);
    expect(saved.folders).toHaveLength(2);
    expect(saved.folders[0].tables.employees.rows).toHaveLength(0);
    expect(saved.folders[1].tables.notes.rows).toEqual([[1]]);
    expect(saved).not.toHaveProperty('folders.0.db');
    expect(saved).not.toHaveProperty('renamingId');

    const restored = createAppStore(createDeps({ persistence }));
    const state = restored.getState();
    expect(state.tab).toBe('cookbook');
    expect(state.editors).toHaveLength(2);
    expect(state.editors[0].sql).toBe(DEFAULT_SQL);
    expect(state.editors[1].sql).toContain('CREATE TABLE notes');
    expect(state.activeId).toBe(state.editors[1].id);
    expect(state.folders).toHaveLength(2);
    expect(state.activeFolderId).toBe(state.folders[1].id);
    expect(state.folders[0].db.getTables().employees.rows).toHaveLength(0);
    expect(state.folders[1].db.getTables().notes.rows).toEqual([[1]]);
    expect(state.folders[1].db.getTables().employees).toBeUndefined();
    expect(state).toMatchObject({
      sidebarOpen: false,
      sidebarWidth: 333,
      resultsOpen: false,
      resultsHeight: 60,
      resultView: 'pie',
      cookCat: 'joins',
      sortCol: 'salary',
      sortDir: 'asc',
    });
    expect(state.expandedTbls.has('employees')).toBe(false);
    expect(state.expandedFolderIds.has(state.folders[1].id)).toBe(true);
    expect(state.practice.selectedId).toBe(problem.id);
    expect(state.practice.completed.has(problem.id)).toBe(true);
    expect(state.practice.result.rows.length).toBeGreaterThan(0);
    expect(state.practice.checkResult.ok).toBe(true);
    expect(state.tableBuilder.tableName).toBe('projects');
    expect(state.tableBuilder.cols[0].name).toBe('id');
    expect(state.erDiagram.positions.employees).toEqual({ x: 120, y: 240 });

    restored.getState().addFolder();
    expect(restored.getState().folders).toHaveLength(3);
    expect(new Set(restored.getState().folders.map(folder => folder.id)).size).toBe(3);
    restored.getState().addEditor();
    expect(restored.getState().editors[2].name).toBe('Query 3');
  });

  it('falls back to defaults for malformed persisted state', () => {
    const persistence = createMemoryPersistence({
      tab: 'unknown',
      editors: [],
      folders: [{ id: 9, name: '', tables: 'invalid' }],
      activeFolderId: 999,
      expandedTbls: 'invalid',
      expandedFolderIds: 'invalid',
      resultView: 'unknown',
      cookCat: 'unknown',
      sidebarWidth: 'wide',
      resultsHeight: null,
      practice: {
        selectedId: 'unknown',
        userSql: 42,
        completed: 'invalid',
        result: 'invalid',
      },
      tableBuilder: { cols: [] },
      erDiagram: { positions: { employees: { x: 'bad', y: 10 } } },
    });
    const store = createAppStore(createDeps({ persistence }));
    const state = store.getState();

    expect(state.tab).toBe('editor');
    expect(state.editors).toHaveLength(1);
    expect(state.folders).toHaveLength(1);
    expect(state.folders[0].name).toBe('Database 1');
    expect(state.folders[0].db.getTables().employees.rows).toHaveLength(10);
    expect(state.activeFolderId).toBe(9);
    expect(state.expandedTbls.has('employees')).toBe(true);
    expect(state.expandedFolderIds.has(9)).toBe(true);
    expect(state.resultView).toBe('table');
    expect(state.cookCat).toBe('basics');
    expect(state.sidebarWidth).toBe(210);
    expect(state.resultsHeight).toBe(42);
    expect(state.practice.selectedId).toBe(PRACTICE_PROBLEMS[0].id);
    expect(state.practice.userSql).toBe('-- Write your SQL here\n\n');
    expect(state.practice.completed.size).toBe(0);
    expect(state.tableBuilder.cols).toHaveLength(3);
    expect(state.erDiagram.positions).toEqual({});
  });
});
