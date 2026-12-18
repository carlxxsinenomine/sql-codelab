const PERSISTED_STATE_VERSION = 1;

function serializeDatabase(db) {
  if (!db) return {};
  if (typeof db.serialize === 'function') {
    return db.serialize();
  }
  if (typeof db.getTables === 'function') {
    return JSON.parse(JSON.stringify(db.getTables()));
  }
  return {};
}

function serializePractice(practice = {}) {
  return {
    selectedId: practice.selectedId,
    userSql: practice.userSql,
    result: practice.result ?? null,
    execError: practice.execError ?? null,
    checkResult: practice.checkResult ?? null,
    showHint: Boolean(practice.showHint),
    showSolution: Boolean(practice.showSolution),
    completed: Array.from(practice.completed ?? []),
    listOpen: practice.listOpen !== false,
  };
}

/**
 * Converts runtime app state into a JSON-safe snapshot for persistence.
 * Ephemeral interaction state (in-progress rename values and the transient
 * "Copied" snippet marker) is intentionally omitted.
 */
function serializePersistedState(state) {
  return {
    version: PERSISTED_STATE_VERSION,
    tab: state.tab,
    editors: state.editors,
    activeId: state.activeId,
    resultView: state.resultView,
    cookCat: state.cookCat,
    cookSidebarOpen: state.cookSidebarOpen,
    schemaVer: state.schemaVer,
    folderVer: state.folderVer,
    expandedTbls: Array.from(state.expandedTbls ?? []),
    sortCol: state.sortCol ?? null,
    sortDir: state.sortDir,
    sidebarOpen: state.sidebarOpen,
    sidebarWidth: state.sidebarWidth,
    resultsOpen: state.resultsOpen,
    resultsHeight: state.resultsHeight,
    folders: (state.folders ?? []).map(folder => ({
      id: folder.id,
      name: folder.name,
      tables: serializeDatabase(folder.db),
    })),
    activeFolderId: state.activeFolderId,
    expandedFolderIds: Array.from(state.expandedFolderIds ?? []),
    practice: serializePractice(state.practice),
    tableBuilder: state.tableBuilder,
    erDiagram: state.erDiagram,
  };
}

export { PERSISTED_STATE_VERSION, serializePersistedState };
