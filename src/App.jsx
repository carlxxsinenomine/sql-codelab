import { useState, useEffect } from "react";
import { buildAutocompletePool } from "./application/useCases/autocomplete.js";
import { prepareResults } from "./application/useCases/prepareResults.js";
import { createInMemoryDatabase } from "./infrastructure/database/inMemoryDatabaseFactory.js";
import { createClipboardGateway } from "./infrastructure/browser/clipboardGateway.js";
import { createFileExportGateway } from "./infrastructure/browser/fileExportGateway.js";
import { createLocalStorageGateway } from "./infrastructure/browser/localStorageGateway.js";
import { createAppStore } from "./presentation/state/createAppStore.js";
import { AppStoreProvider } from "./presentation/state/AppStoreProvider.jsx";
import { useAppStore } from "./presentation/state/appStoreContext.js";
import { useCodeEditor } from "./presentation/hooks/useCodeEditor.js";
import { useIsMobile } from "./presentation/hooks/useIsMobile.js";
import { useSidebarResize, useResultsResize } from "./presentation/hooks/useResizablePanels.js";
import { AppHeader } from "./presentation/components/AppHeader.jsx";
import { ExplorerSidebar } from "./presentation/components/ExplorerSidebar.jsx";
import { EditorTabs } from "./presentation/components/EditorTabs.jsx";
import { SqlCodeEditor } from "./presentation/components/SqlCodeEditor.jsx";
import { LintErrorsPanel } from "./presentation/components/LintErrorsPanel.jsx";
import { ResultsPanel } from "./presentation/components/ResultsPanel.jsx";
import { CookbookTab } from "./presentation/components/CookbookTab.jsx";
import { TableBuilder } from "./presentation/components/TableBuilder.jsx";
import { ERDiagram } from "./presentation/components/ERDiagram.jsx";
import { PracticeTab } from "./presentation/components/PracticeTab.jsx";
import { StatusBar } from "./presentation/components/StatusBar.jsx";
import { BG, SANS, TEXT, BORDER, ACCENT } from "./presentation/theme.js";

function SQLCodelabShell() {
  const tab = useAppStore(state => state.tab);
  const editors = useAppStore(state => state.editors);
  const activeId = useAppStore(state => state.activeId);
  const renamingId = useAppStore(state => state.renamingId);
  const renameVal = useAppStore(state => state.renameVal);
  const resultView = useAppStore(state => state.resultView);
  const cookCat = useAppStore(state => state.cookCat);
  const cookSidebarOpen = useAppStore(state => state.cookSidebarOpen);
  const schemaVer = useAppStore(state => state.schemaVer);
  const folderVer = useAppStore(state => state.folderVer);
  const expandedTbls = useAppStore(state => state.expandedTbls);
  const sortCol = useAppStore(state => state.sortCol);
  const sortDir = useAppStore(state => state.sortDir);
  const copiedSnippet = useAppStore(state => state.copiedSnippet);
  const sidebarOpen = useAppStore(state => state.sidebarOpen);
  const resultsOpen = useAppStore(state => state.resultsOpen);
  const folders = useAppStore(state => state.folders);
  const activeFolderId = useAppStore(state => state.activeFolderId);
  const renamingFolderId = useAppStore(state => state.renamingFolderId);
  const folderRenameVal = useAppStore(state => state.folderRenameVal);
  const expandedFolderIds = useAppStore(state => state.expandedFolderIds);

  const setTab = useAppStore(state => state.setTab);
  const setActiveId = useAppStore(state => state.setActiveId);
  const setSql = useAppStore(state => state.setSql);
  const setRenameVal = useAppStore(state => state.setRenameVal);
  const startRenameEditor = useAppStore(state => state.startRenameEditor);
  const commitRenameEditor = useAppStore(state => state.commitRenameEditor);
  const cancelRenameEditor = useAppStore(state => state.cancelRenameEditor);
  const addEditor = useAppStore(state => state.addEditor);
  const closeEditor = useAppStore(state => state.closeEditor);
  const exportSql = useAppStore(state => state.exportSql);
  const runActiveQuery = useAppStore(state => state.runActiveQuery);
  const lintActiveEditor = useAppStore(state => state.lintActiveEditor);
  const resetSql = useAppStore(state => state.resetSql);
  const clearSql = useAppStore(state => state.clearSql);
  const setResultView = useAppStore(state => state.setResultView);
  const sortColumn = useAppStore(state => state.sortColumn);
  const setSidebarOpen = useAppStore(state => state.setSidebarOpen);
  const setResultsOpen = useAppStore(state => state.setResultsOpen);
  const selectCookCategory = useAppStore(state => state.selectCookCategory);
  const setCookSidebarOpen = useAppStore(state => state.setCookSidebarOpen);
  const copySnippet = useAppStore(state => state.copySnippet);
  const runSnippet = useAppStore(state => state.runSnippet);
  const copyText = useAppStore(state => state.copyText);
  const addFolder = useAppStore(state => state.addFolder);
  const deleteFolder = useAppStore(state => state.deleteFolder);
  const openFolder = useAppStore(state => state.openFolder);
  const toggleFolderExpand = useAppStore(state => state.toggleFolderExpand);
  const startFolderRename = useAppStore(state => state.startFolderRename);
  const setFolderRenameVal = useAppStore(state => state.setFolderRenameVal);
  const commitFolderRename = useAppStore(state => state.commitFolderRename);
  const cancelFolderRename = useAppStore(state => state.cancelFolderRename);
  const resetActiveDb = useAppStore(state => state.resetActiveDb);
  const toggleTable = useAppStore(state => state.toggleTable);
  const runBuilderSql = useAppStore(state => state.runBuilderSql);
  const sendBuilderSqlToEditor = useAppStore(state => state.sendBuilderSqlToEditor);

  const isMobile = useIsMobile();
  const { sidebarWidth, startSidebarDrag } = useSidebarResize();
  const { resultsHeight, startResultsDrag } = useResultsResize();

  // ── Active folder / db ──
  const activeFolder = folders.find(folder => folder.id === activeFolderId) || folders[0];
  const activeDb = activeFolder?.db;
  const schema = activeDb?.getTables() || {};

  // Active editor shorthand
  const activeEditor = editors.find(editor => editor.id === activeId) || editors[0];
  const sql = activeEditor?.sql || '';

  useEffect(() => {
    const timer = setTimeout(() => {
      lintActiveEditor();
    }, 400);
    return () => clearTimeout(timer);
  }, [sql, lintActiveEditor]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runActiveQuery();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [runActiveQuery]);

  // ── Autocomplete ──
  const suggestionPool = buildAutocompletePool(activeDb?.getTables() || {});
  const codeEditor = useCodeEditor({ value: sql, onChange: setSql, suggestionPool });

  // ── Multi-editor management ──
  function handleCloseEditor(id, e) {
    e.stopPropagation();
    closeEditor(id);
  }
  function startRename(ed, e) {
    e.stopPropagation(); e.preventDefault();
    startRenameEditor(ed.id);
  }

  // ── Folder management ──
  function handleDeleteFolder(id, e) {
    e?.stopPropagation();
    deleteFolder(id);
  }
  function handleToggleFolderExpand(id, e) {
    e?.stopPropagation();
    toggleFolderExpand(id);
  }
  function startFolderRenameHandler(folder, e) {
    e?.stopPropagation(); e?.preventDefault();
    startFolderRename(folder.id);
  }

  const results = activeEditor?.results;
  const execErr = activeEditor?.execErr;
  const lintErrors = activeEditor?.lintErrors || [];

  const { messages, sortedResult, chartConfig } = prepareResults(results, sortCol, sortDir);
  const lineCount = sql.split('\n').length;

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',width:'100%',background:BG,color:TEXT,fontFamily:SANS,overflow:'hidden'}}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root { width: 100%; height: 100%; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #424242; border-radius: 0; }
        ::-webkit-scrollbar-thumb:hover { background: #555; }
        textarea { outline: none; border: none; resize: none; }
        .btn-hover:hover { filter: brightness(1.15); }
        .row-hover:hover { background: rgba(255,255,255,0.04) !important; }
        .schema-row:hover { background: rgba(255,255,255,0.06); }
        .snippet-card:hover { border-color: ${ACCENT}66 !important; }
        .editor-tab:hover { background: ${BG} !important; }
        .folder-row:hover .folder-actions { opacity: 1 !important; }
        .folder-row:hover { background: rgba(255,255,255,0.06) !important; }
        .tbl-row:hover { background: rgba(255,255,255,0.04) !important; }
        .resize-handle-x { cursor: col-resize; width: 4px; background: transparent; flex-shrink:0; transition: background 0.15s; }
        .resize-handle-x:hover, .resize-handle-x:active { background: ${ACCENT}88; }
        .resize-handle-y { cursor: row-resize; height: 4px; background: transparent; flex-shrink:0; transition: background 0.15s; }
        .resize-handle-y:hover, .resize-handle-y:active { background: ${ACCENT}88; }
      `}</style>

      <AppHeader tab={tab} onSelectTab={setTab} lintErrors={lintErrors} />

      {tab==='editor' ? (
        /* ── EDITOR TAB ── */
        <div style={{display:'flex',flex:1,overflow:'hidden'}}>

          {/* Sidebar */}
          {sidebarOpen && (
            <ExplorerSidebar
              folders={folders}
              activeFolderId={activeFolderId}
              folderVer={folderVer}
              schemaVer={schemaVer}
              renamingFolderId={renamingFolderId}
              folderRenameVal={folderRenameVal}
              expandedFolderIds={expandedFolderIds}
              expandedTbls={expandedTbls}
              sidebarWidth={sidebarWidth}
              onAddFolder={addFolder}
              onDeleteFolder={handleDeleteFolder}
              onOpenFolder={openFolder}
              onToggleFolderExpand={handleToggleFolderExpand}
              onStartFolderRename={startFolderRenameHandler}
              onCommitFolderRename={commitFolderRename}
              onCancelFolderRename={cancelFolderRename}
              onFolderRenameChange={setFolderRenameVal}
              onClose={()=>setSidebarOpen(false)}
              onResetActiveDb={resetActiveDb}
              onToggleTable={toggleTable}
            />
          )}

          {/* Sidebar resize handle */}
          {sidebarOpen && (
            <div className="resize-handle-x" onMouseDown={startSidebarDrag} style={{borderRight:`1px solid ${BORDER}`}}/>
          )}

          {/* Main Editor + Results */}
          <div data-editor-container style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

            <EditorTabs
              editors={editors}
              activeId={activeId}
              renamingId={renamingId}
              renameVal={renameVal}
              sidebarOpen={sidebarOpen}
              onShowSidebar={()=>setSidebarOpen(true)}
              onSelectEditor={setActiveId}
              onStartRename={startRename}
              onCommitRename={commitRenameEditor}
              onCancelRename={cancelRenameEditor}
              onRenameValChange={setRenameVal}
              onCloseEditor={handleCloseEditor}
              onAddEditor={addEditor}
              onRun={runActiveQuery}
              onResetSql={resetSql}
              onClearSql={clearSql}
              onExportSql={exportSql}
            />

            <SqlCodeEditor
              value={sql}
              onChange={setSql}
              editor={codeEditor}
              style={{
                flex: resultsOpen ? `0 0 ${100 - resultsHeight}%` : '1',
                borderBottom: resultsOpen ? `1px solid ${BORDER}` : 'none',
              }}
            />

            <LintErrorsPanel lintErrors={lintErrors} />

            <ResultsPanel
              results={results}
              sortedResult={sortedResult}
              messages={messages}
              execErr={execErr}
              chartConfig={chartConfig}
              resultView={resultView}
              onResultViewChange={setResultView}
              sortCol={sortCol}
              sortDir={sortDir}
              onSortColumn={sortColumn}
              resultsOpen={resultsOpen}
              resultsHeight={resultsHeight}
              onClose={()=>setResultsOpen(false)}
              onOpen={()=>setResultsOpen(true)}
              onStartResize={startResultsDrag}
            />
          </div>
        </div>
      ) : tab === 'tablebuilder' ? (
        /* ── TABLE BUILDER TAB ── */
        <TableBuilder
          onRunSQL={runBuilderSql}
          onSendToEditor={sendBuilderSqlToEditor}
          onCopySQL={copyText}
        />
      ) : tab === 'erdiagram' ? (
        /* ── ER DIAGRAM TAB ── */
        <ERDiagram schema={schema} schemaVer={schemaVer + folderVer + activeFolderId} />
      ) : tab === 'practice' ? (
        /* ── PRACTICE TAB ── */
        <PracticeTab activeDb={activeDb} isMobile={isMobile} />
      ) : (
        /* ── COOKBOOK TAB ── */
        <CookbookTab
          isMobile={isMobile}
          cookCat={cookCat}
          onSelectCategory={(id)=>selectCookCategory(id, isMobile)}
          cookSidebarOpen={cookSidebarOpen}
          onOpenSidebar={()=>setCookSidebarOpen(true)}
          onCloseSidebar={()=>setCookSidebarOpen(false)}
          copiedSnippet={copiedSnippet}
          onCopySnippet={copySnippet}
          onRunSnippet={runSnippet}
        />
      )}

      <StatusBar
        lintErrors={lintErrors}
        activeFolderName={activeFolder?.name}
        tableCount={Object.keys(schema).length}
        sortedResult={sortedResult}
        lineCount={lineCount}
      />
    </div>
  );
}

export default function SQLCodelab() {
  const [store] = useState(() => createAppStore({
    createDatabase: createInMemoryDatabase,
    clipboard: createClipboardGateway(),
    fileExport: createFileExportGateway(),
    persistence: createLocalStorageGateway(),
  }));

  return (
    <AppStoreProvider store={store}>
      <SQLCodelabShell />
    </AppStoreProvider>
  );
}
