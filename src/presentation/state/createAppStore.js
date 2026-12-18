import { createStore } from 'zustand/vanilla';
import { executeQuery, executePracticeQuery } from '../../application/useCases/executeQuery.js';
import { lintSql } from '../../application/useCases/lintSql.js';
import {
  createEditorFactory,
  updateEditor,
  closeEditor as closeEditorUseCase,
  renameEditor as renameEditorUseCase,
} from '../../application/useCases/editorTabs.js';
import {
  createFolderFactory,
  removeFolder as removeFolderUseCase,
  renameFolder as renameFolderUseCase,
  resetDatabase as resetDatabaseUseCase,
} from '../../application/useCases/workspace.js';
import { checkPracticeAnswer as checkPracticeAnswerUseCase } from '../../application/useCases/practice.js';
import {
  createTableColumn,
  updateTableColumn,
  addTableColumn,
  removeTableColumn,
  moveTableColumn,
} from '../../application/useCases/tableBuilder.js';
import { COOKBOOK, DEFAULT_SQL, PRACTICE_PROBLEMS } from '../../application/content.js';
import { serializePersistedState } from './persistence.js';

const VALID_TABS = new Set(['editor', 'tablebuilder', 'cookbook', 'erdiagram', 'practice']);
const VALID_RESULT_VIEWS = new Set(['table', 'chart', 'pie']);
const COOKBOOK_IDS = new Set(COOKBOOK.map(category => category.id));
const PRACTICE_IDS = new Set(PRACTICE_PROBLEMS.map(problem => problem.id));
const PRACTICE_DEFAULT_SQL = '-- Write your SQL here\n\n';
const NEW_EDITOR_SQL = '-- New query\nSELECT * FROM employees LIMIT 5;';
const DEFAULT_EXPANDED_TABLES = ['employees', 'departments'];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function clampNumber(value, min, max, fallback) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return fallback;
  }
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function restoreEditors(rawEditors) {
  if (!Array.isArray(rawEditors) || rawEditors.length === 0) return null;
  return rawEditors.map((editor, index) => ({
    id: editor?.id ?? `editor-${index + 1}`,
    name: typeof editor?.name === 'string' && editor.name.trim() ? editor.name : `Query ${index + 1}`,
    sql: typeof editor?.sql === 'string' ? editor.sql : DEFAULT_SQL,
    results: Array.isArray(editor?.results) ? editor.results : null,
    execErr: typeof editor?.execErr === 'string' ? editor.execErr : null,
    lintErrors: Array.isArray(editor?.lintErrors) ? editor.lintErrors : [],
  }));
}

function createRestoredDatabase(createDatabase, tables) {
  if (isPlainObject(tables)) {
    try {
      const db = createDatabase({ seeded: false });
      if (typeof db.restore === 'function') {
        db.restore(tables);
      }
      return db;
    } catch {
      return createDatabase({ seeded: true });
    }
  }
  return createDatabase({ seeded: true });
}

function restoreFolders(rawFolders, createDatabase) {
  if (!Array.isArray(rawFolders) || rawFolders.length === 0) return null;
  return rawFolders.map((folder, index) => ({
    id: folder?.id ?? index + 1,
    name: typeof folder?.name === 'string' && folder.name.trim() ? folder.name : `Database ${index + 1}`,
    db: createRestoredDatabase(createDatabase, folder?.tables),
    expanded: true,
  }));
}

function restorePractice(rawPractice) {
  const base = createDefaultPractice();
  if (!isPlainObject(rawPractice)) return base;
  return {
    selectedId: PRACTICE_IDS.has(rawPractice.selectedId) ? rawPractice.selectedId : base.selectedId,
    userSql: typeof rawPractice.userSql === 'string' ? rawPractice.userSql : base.userSql,
    result: isPlainObject(rawPractice.result) ? rawPractice.result : null,
    execError: typeof rawPractice.execError === 'string' ? rawPractice.execError : null,
    checkResult: isPlainObject(rawPractice.checkResult) ? rawPractice.checkResult : null,
    showHint: Boolean(rawPractice.showHint),
    showSolution: Boolean(rawPractice.showSolution),
    completed: new Set(
      Array.isArray(rawPractice.completed)
        ? rawPractice.completed.filter(id => PRACTICE_IDS.has(id))
        : [],
    ),
    listOpen: rawPractice.listOpen !== false,
  };
}

function createDefaultPractice() {
  return {
    selectedId: PRACTICE_PROBLEMS[0].id,
    userSql: PRACTICE_DEFAULT_SQL,
    result: null,
    execError: null,
    checkResult: null,
    showHint: false,
    showSolution: false,
    completed: new Set(),
    listOpen: true,
  };
}

function createDefaultTableBuilder() {
  return {
    tableName: 'new_table',
    cols: [createTableColumn(), createTableColumn(), createTableColumn()],
    ifNotExists: true,
    customDefaults: {},
    previewOpen: true,
  };
}

function restoreTableBuilder(rawBuilder) {
  const base = createDefaultTableBuilder();
  if (!isPlainObject(rawBuilder)) return base;
  const cols = Array.isArray(rawBuilder.cols) && rawBuilder.cols.length > 0
    ? rawBuilder.cols.map(col => {
        const source = isPlainObject(col) ? col : {};
        const defaults = createTableColumn({ id: source.id ?? undefined });
        return { ...defaults, ...source, id: source.id ?? defaults.id };
      })
    : base.cols;
  return {
    tableName: typeof rawBuilder.tableName === 'string' ? rawBuilder.tableName : base.tableName,
    cols,
    ifNotExists: rawBuilder.ifNotExists !== false,
    customDefaults: isPlainObject(rawBuilder.customDefaults) ? rawBuilder.customDefaults : {},
    previewOpen: rawBuilder.previewOpen !== false,
  };
}

function restoreErDiagram(rawDiagram) {
  const positions = {};
  if (isPlainObject(rawDiagram?.positions)) {
    Object.entries(rawDiagram.positions).forEach(([tableName, position]) => {
      if (!isPlainObject(position)) return;
      const x = Number(position.x);
      const y = Number(position.y);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        positions[tableName] = { x, y };
      }
    });
  }
  return { positions };
}

function nextFolderId(folders) {
  if (!Array.isArray(folders) || folders.length === 0) return 1;
  const numericIds = folders
    .map(folder => Number(folder?.id))
    .filter(id => Number.isFinite(id));
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : folders.length + 1;
}

function nextEditorIndex(editors) {
  if (!Array.isArray(editors) || editors.length === 0) return 1;
  let max = 0;
  editors.forEach(editor => {
    const match = /^Query (\d+)$/.exec(editor?.name ?? '');
    if (match) max = Math.max(max, Number(match[1]));
  });
  return max > 0 ? max + 1 : editors.length + 1;
}

function loadPersistedState(persistence) {
  if (!persistence || typeof persistence.load !== 'function') return null;
  try {
    const loaded = persistence.load();
    return isPlainObject(loaded) ? loaded : null;
  } catch {
    return null;
  }
}

function selectActiveFolder(state) {
  return state.folders.find(folder => folder.id === state.activeFolderId) || state.folders[0] || null;
}

function selectActiveEditor(state) {
  return state.editors.find(editor => editor.id === state.activeId) || state.editors[0] || null;
}

function selectActiveDatabase(state) {
  return selectActiveFolder(state)?.db ?? null;
}

function selectActiveSql(state) {
  return selectActiveEditor(state)?.sql ?? '';
}

function createAppStore({
  createDatabase,
  clipboard,
  fileExport,
  persistence,
  makeEditorId,
  makeFolderId,
} = {}) {
  if (typeof createDatabase !== 'function') {
    throw new Error('createAppStore requires a createDatabase factory');
  }

  const persisted = loadPersistedState(persistence);
  let folderCounter = nextFolderId(persisted?.folders);
  const makeEditor = createEditorFactory({
    makeId: makeEditorId,
    startIndex: nextEditorIndex(persisted?.editors),
  });
  const makeFolder = createFolderFactory({
    createDatabase,
    makeId: makeFolderId ?? (() => folderCounter++),
  });

  const restoredEditors = restoreEditors(persisted?.editors);
  const restoredFolders = restoreFolders(persisted?.folders, createDatabase);
  const initialEditors = restoredEditors ?? [makeEditor()];
  const initialFolders = restoredFolders ?? [makeFolder('Default DB', true)];
  const activeId = initialEditors.some(editor => editor.id === persisted?.activeId)
    ? persisted.activeId
    : initialEditors[0].id;
  const activeFolderId = initialFolders.some(folder => folder.id === persisted?.activeFolderId)
    ? persisted.activeFolderId
    : initialFolders[0].id;
  const expandedFolderIds = Array.isArray(persisted?.expandedFolderIds)
    ? new Set(persisted.expandedFolderIds)
    : new Set([activeFolderId]);
  const expandedTbls = Array.isArray(persisted?.expandedTbls)
    ? new Set(persisted.expandedTbls)
    : new Set(DEFAULT_EXPANDED_TABLES);

  let copiedTimer = null;

  const initialState = {
    tab: VALID_TABS.has(persisted?.tab) ? persisted.tab : 'editor',
    editors: initialEditors,
    activeId,
    renamingId: null,
    renameVal: '',
    resultView: VALID_RESULT_VIEWS.has(persisted?.resultView) ? persisted.resultView : 'table',
    cookCat: COOKBOOK_IDS.has(persisted?.cookCat) ? persisted.cookCat : COOKBOOK[0].id,
    cookSidebarOpen: persisted?.cookSidebarOpen !== false,
    schemaVer: clampNumber(persisted?.schemaVer, 0, Number.MAX_SAFE_INTEGER, 0),
    folderVer: clampNumber(persisted?.folderVer, 0, Number.MAX_SAFE_INTEGER, 0),
    expandedTbls,
    sortCol: typeof persisted?.sortCol === 'string' ? persisted.sortCol : null,
    sortDir: persisted?.sortDir === 'desc' ? 'desc' : 'asc',
    copiedSnippet: null,
    sidebarOpen: persisted?.sidebarOpen !== false,
    sidebarWidth: clampNumber(persisted?.sidebarWidth, 140, 400, 210),
    resultsOpen: persisted?.resultsOpen !== false,
    resultsHeight: clampNumber(persisted?.resultsHeight, 15, 75, 42),
    folders: initialFolders,
    activeFolderId,
    renamingFolderId: null,
    folderRenameVal: '',
    expandedFolderIds,
    practice: restorePractice(persisted?.practice),
    tableBuilder: restoreTableBuilder(persisted?.tableBuilder),
    erDiagram: restoreErDiagram(persisted?.erDiagram),
  };

  const store = createStore((set, get) => ({
    ...initialState,

    // ── Navigation and shared UI ──
    setTab(tab) {
      if (VALID_TABS.has(tab)) set({ tab });
    },
    setResultView(resultView) {
      if (VALID_RESULT_VIEWS.has(resultView)) set({ resultView });
    },
    sortColumn(col) {
      set(state => {
        if (state.sortCol === col) {
          return { sortDir: state.sortDir === 'asc' ? 'desc' : 'asc' };
        }
        return { sortCol: col, sortDir: 'asc' };
      });
    },
    setSidebarOpen(sidebarOpen) {
      set({ sidebarOpen: Boolean(sidebarOpen) });
    },
    setSidebarWidth(width) {
      set({ sidebarWidth: clampNumber(width, 140, 400, 210) });
    },
    setResultsOpen(resultsOpen) {
      set({ resultsOpen: Boolean(resultsOpen) });
    },
    setResultsHeight(height) {
      set({ resultsHeight: clampNumber(height, 15, 75, 42) });
    },
    selectCookCategory(id, isMobile = false) {
      if (!COOKBOOK_IDS.has(id)) return;
      set(state => ({
        cookCat: id,
        cookSidebarOpen: isMobile ? false : state.cookSidebarOpen,
      }));
    },
    setCookSidebarOpen(cookSidebarOpen) {
      set({ cookSidebarOpen: Boolean(cookSidebarOpen) });
    },
    copyText(text) {
      try {
        const result = clipboard?.writeText?.(text);
        if (result && typeof result.catch === 'function') result.catch(() => {});
      } catch {
        // Clipboard failures should not block the UI.
      }
    },
    copySnippet(snippetSql, id) {
      get().copyText(snippetSql);
      if (copiedTimer) clearTimeout(copiedTimer);
      set({ copiedSnippet: id });
      copiedTimer = setTimeout(() => {
        copiedTimer = null;
        set({ copiedSnippet: null });
      }, 1500);
    },
    runSnippet(snippetSql) {
      get().setSql(snippetSql);
      set({ tab: 'editor' });
    },

    // ── Editor tabs ──
    setActiveId(id) {
      if (get().editors.some(editor => editor.id === id)) {
        set({ activeId: id });
      }
    },
    addEditor() {
      const editor = makeEditor(NEW_EDITOR_SQL);
      set(state => ({
        editors: [...state.editors, editor],
        activeId: editor.id,
      }));
    },
    closeEditor(id) {
      const state = get();
      const outcome = closeEditorUseCase(state.editors, id, state.activeId, makeEditor);
      const next = {
        editors: outcome.editors,
        activeId: outcome.activeId,
      };
      if (state.renamingId === id) {
        next.renamingId = null;
        next.renameVal = '';
      }
      set(next);
    },
    startRenameEditor(id) {
      const editor = get().editors.find(item => item.id === id);
      if (!editor) return;
      set({ renamingId: id, renameVal: editor.name });
    },
    setRenameVal(renameVal) {
      set({ renameVal });
    },
    commitRenameEditor() {
      const state = get();
      const editors = state.renameVal.trim()
        ? renameEditorUseCase(state.editors, state.renamingId, state.renameVal)
        : state.editors;
      set({ editors, renamingId: null, renameVal: '' });
    },
    cancelRenameEditor() {
      set({ renamingId: null, renameVal: '' });
    },
    updateActiveEditor(patch) {
      const state = get();
      const activeEditor = selectActiveEditor(state);
      if (!activeEditor) return;
      set({ editors: updateEditor(state.editors, activeEditor.id, patch) });
    },
    setSql(sql) {
      get().updateActiveEditor({ sql });
    },
    lintActiveEditor() {
      const state = get();
      const activeEditor = selectActiveEditor(state);
      if (!activeEditor) return;
      set({
        editors: updateEditor(state.editors, activeEditor.id, {
          lintErrors: lintSql(activeEditor.sql),
        }),
      });
    },
    resetSql() {
      get().setSql(DEFAULT_SQL);
    },
    clearSql() {
      get().setSql('');
    },
    exportSql() {
      const state = get();
      const activeEditor = selectActiveEditor(state);
      const sql = activeEditor?.sql ?? '';
      fileExport?.downloadText?.(`${activeEditor?.name || 'query'}.sql`, sql);
    },
    runActiveQuery() {
      const state = get();
      const activeEditor = selectActiveEditor(state);
      const activeDb = selectActiveFolder(state)?.db;
      if (!activeDb) {
        set({ sortCol: null });
        return;
      }
      const editorId = activeEditor?.id ?? state.activeId;
      const outcome = executeQuery(activeDb, activeEditor?.sql ?? '');
      if (outcome.ok) {
        set({
          sortCol: null,
          editors: updateEditor(state.editors, editorId, {
            results: outcome.results,
            execErr: null,
          }),
          schemaVer: state.schemaVer + 1,
        });
      } else {
        set({
          sortCol: null,
          editors: updateEditor(state.editors, editorId, {
            execErr: outcome.error,
            results: null,
          }),
        });
      }
    },
    runBuilderSql(builderSql) {
      const state = get();
      const activeEditor = selectActiveEditor(state);
      const activeDb = selectActiveFolder(state)?.db;
      const editorId = activeEditor?.id ?? state.activeId;
      if (!activeDb) {
        set({ editors: updateEditor(state.editors, editorId, { sql: builderSql }) });
        return;
      }
      const outcome = executeQuery(activeDb, builderSql);
      if (outcome.ok) {
        set({
          editors: updateEditor(state.editors, editorId, {
            sql: builderSql,
            results: outcome.results,
            execErr: null,
          }),
          schemaVer: state.schemaVer + 1,
        });
      } else {
        set({
          editors: updateEditor(state.editors, editorId, {
            sql: builderSql,
            execErr: outcome.error,
            results: null,
          }),
        });
      }
    },
    sendBuilderSqlToEditor(builderSql) {
      get().setSql(builderSql);
      set({ tab: 'editor' });
    },

    // ── Workspace folders and databases ──
    addFolder() {
      const state = get();
      const folder = makeFolder(`Database ${state.folders.length + 1}`, false);
      set({
        folders: [...state.folders, folder],
        activeFolderId: folder.id,
        expandedFolderIds: new Set([...state.expandedFolderIds, folder.id]),
        folderVer: state.folderVer + 1,
        schemaVer: state.schemaVer + 1,
      });
    },
    deleteFolder(id) {
      const state = get();
      const outcome = removeFolderUseCase(state.folders, id, state.activeFolderId);
      if (!outcome.removed) return;
      set({
        folders: outcome.folders,
        activeFolderId: outcome.activeFolderId,
        folderVer: state.folderVer + 1,
        schemaVer: state.schemaVer + 1,
      });
    },
    openFolder(id) {
      const state = get();
      const activeEditor = selectActiveEditor(state);
      const editors = activeEditor
        ? updateEditor(state.editors, activeEditor.id, { results: null, execErr: null })
        : state.editors;
      set({
        activeFolderId: id,
        expandedFolderIds: new Set([...state.expandedFolderIds, id]),
        schemaVer: state.schemaVer + 1,
        editors,
      });
    },
    toggleFolderExpand(id) {
      set(state => {
        const next = new Set(state.expandedFolderIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return { expandedFolderIds: next };
      });
    },
    startFolderRename(id) {
      const folder = get().folders.find(item => item.id === id);
      if (!folder) return;
      set({ renamingFolderId: id, folderRenameVal: folder.name });
    },
    setFolderRenameVal(folderRenameVal) {
      set({ folderRenameVal });
    },
    commitFolderRename() {
      const state = get();
      const shouldRename = state.renamingFolderId != null && state.folderRenameVal.trim();
      const folders = shouldRename
        ? renameFolderUseCase(state.folders, state.renamingFolderId, state.folderRenameVal)
        : state.folders;
      set({
        folders,
        folderVer: shouldRename ? state.folderVer + 1 : state.folderVer,
        renamingFolderId: null,
        folderRenameVal: '',
      });
    },
    cancelFolderRename() {
      set({ renamingFolderId: null, folderRenameVal: '' });
    },
    resetActiveDb() {
      const state = get();
      const activeFolder = selectActiveFolder(state);
      if (!activeFolder?.db) return;
      resetDatabaseUseCase(activeFolder.db);
      const activeEditor = selectActiveEditor(state);
      const editors = activeEditor
        ? updateEditor(state.editors, activeEditor.id, { results: null, execErr: null })
        : state.editors;
      set({ schemaVer: state.schemaVer + 1, editors });
    },
    toggleTable(tableName) {
      set(state => {
        const next = new Set(state.expandedTbls);
        if (next.has(tableName)) next.delete(tableName);
        else next.add(tableName);
        return { expandedTbls: next };
      });
    },

    // ── Practice tab ──
    selectPracticeProblem(id) {
      const state = get();
      if (id === state.practice.selectedId || !PRACTICE_IDS.has(id)) return;
      set({
        practice: {
          ...state.practice,
          selectedId: id,
          userSql: PRACTICE_DEFAULT_SQL,
          result: null,
          execError: null,
          checkResult: null,
          showHint: false,
          showSolution: false,
        },
      });
    },
    setPracticeSql(userSql) {
      set(state => ({ practice: { ...state.practice, userSql } }));
    },
    clearPracticeSql() {
      set(state => ({ practice: { ...state.practice, userSql: PRACTICE_DEFAULT_SQL } }));
    },
    runPracticeQuery() {
      const state = get();
      const activeDb = selectActiveFolder(state)?.db ?? null;
      const outcome = executePracticeQuery(activeDb, state.practice.userSql);
      if (outcome.ok) {
        set(current => ({
          practice: {
            ...current.practice,
            result: outcome.result,
            execError: null,
            checkResult: null,
          },
        }));
      } else {
        set(current => ({
          practice: {
            ...current.practice,
            execError: outcome.error,
            result: null,
          },
        }));
      }
    },
    checkPracticeAnswer() {
      const state = get();
      const problem = PRACTICE_PROBLEMS.find(item => item.id === state.practice.selectedId)
        ?? PRACTICE_PROBLEMS[0];
      const checkResult = checkPracticeAnswerUseCase(problem, state.practice.result);
      const completed = checkResult.ok
        ? new Set([...state.practice.completed, state.practice.selectedId])
        : state.practice.completed;
      set({
        practice: {
          ...state.practice,
          checkResult,
          completed,
        },
      });
    },
    togglePracticeHint() {
      set(state => ({ practice: { ...state.practice, showHint: !state.practice.showHint } }));
    },
    togglePracticeSolution() {
      set(state => ({
        practice: { ...state.practice, showSolution: !state.practice.showSolution },
      }));
    },
    setPracticeListOpen(listOpen) {
      set(state => ({ practice: { ...state.practice, listOpen: Boolean(listOpen) } }));
    },
    usePracticeSolution() {
      const state = get();
      const problem = PRACTICE_PROBLEMS.find(item => item.id === state.practice.selectedId);
      if (!problem) return;
      set({ practice: { ...state.practice, userSql: problem.solutionSql } });
    },

    // ── Table Builder tab ──
    setTableBuilder(patch) {
      set(state => ({ tableBuilder: { ...state.tableBuilder, ...patch } }));
    },
    setTableName(tableName) {
      get().setTableBuilder({ tableName });
    },
    setTableIfNotExists(ifNotExists) {
      get().setTableBuilder({ ifNotExists });
    },
    toggleTableBuilderPreview() {
      set(state => ({
        tableBuilder: { ...state.tableBuilder, previewOpen: !state.tableBuilder.previewOpen },
      }));
    },
    updateTableBuilderColumn(id, patch) {
      set(state => ({
        tableBuilder: {
          ...state.tableBuilder,
          cols: updateTableColumn(state.tableBuilder.cols, id, patch),
        },
      }));
    },
    addTableBuilderColumn() {
      set(state => ({
        tableBuilder: {
          ...state.tableBuilder,
          cols: addTableColumn(state.tableBuilder.cols, createTableColumn()),
        },
      }));
    },
    removeTableBuilderColumn(id) {
      set(state => ({
        tableBuilder: {
          ...state.tableBuilder,
          cols: removeTableColumn(state.tableBuilder.cols, id),
        },
      }));
    },
    moveTableBuilderColumn(id, direction) {
      set(state => ({
        tableBuilder: {
          ...state.tableBuilder,
          cols: moveTableColumn(state.tableBuilder.cols, id, direction),
        },
      }));
    },
    setTableBuilderCustomDefault(id, value) {
      set(state => ({
        tableBuilder: {
          ...state.tableBuilder,
          customDefaults: { ...state.tableBuilder.customDefaults, [id]: value },
        },
      }));
    },

    // ── ER Diagram tab ──
    setTablePosition(tableName, position) {
      set(state => ({
        erDiagram: {
          ...state.erDiagram,
          positions: { ...state.erDiagram.positions, [tableName]: position },
        },
      }));
    },
  }));

  if (persistence && typeof persistence.save === 'function') {
    store.subscribe(state => {
      try {
        persistence.save(serializePersistedState(state));
      } catch {
        // Persistence failures must not break app interactions.
      }
    });
  }

  return store;
}

export {
  createAppStore,
  selectActiveDatabase,
  selectActiveEditor,
  selectActiveFolder,
  selectActiveSql,
};
