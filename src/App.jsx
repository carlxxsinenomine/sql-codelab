import { useState, useEffect, useRef, useCallback } from "react";
import { executeQuery } from "./application/useCases/executeQuery.js";
import { lintSql } from "./application/useCases/lintSql.js";
import { buildAutocompletePool } from "./application/useCases/autocomplete.js";
import { createEditorFactory, updateEditor, closeEditor, renameEditor } from "./application/useCases/editorTabs.js";
import { createFolderFactory, removeFolder, renameFolder, resetDatabase } from "./application/useCases/workspace.js";
import { prepareResults } from "./application/useCases/prepareResults.js";
import { DEFAULT_SQL } from "./application/content.js";
import { createInMemoryDatabase } from "./infrastructure/database/inMemoryDatabaseFactory.js";
import { createClipboardGateway } from "./infrastructure/browser/clipboardGateway.js";
import { createFileExportGateway } from "./infrastructure/browser/fileExportGateway.js";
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

export default function SQLCodelab() {
  const [tab, setTab] = useState('editor');
  const [makeEditor] = useState(() => createEditorFactory());
  const [makeFolder] = useState(() => createFolderFactory({ createDatabase: createInMemoryDatabase }));
  const [clipboard] = useState(() => createClipboardGateway());
  const [fileExport] = useState(() => createFileExportGateway());

  // ── Multi-editor tabs ──
  const [editors, setEditors] = useState(() => [makeEditor()]);
  const [activeId, setActiveId] = useState(() => editors[0]?.id);
  const [renamingId, setRenamingId] = useState(null);
  const [renameVal, setRenameVal] = useState('');

  const [resultView, setResultView] = useState('table');
  const [cookCat, setCookCat] = useState('basics');
  const [cookSidebarOpen, setCookSidebarOpen] = useState(true);
  const isMobile = useIsMobile();

  const [schemaVer, setSchemaVer] = useState(0);
  const [expandedTbls, setExpandedTbls] = useState(new Set(['employees','departments']));
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [copiedSnippet, setCopiedSnippet] = useState(null);

  // ── Sidebar ──
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { sidebarWidth, startSidebarDrag } = useSidebarResize(210);

  // ── Results panel ──
  const [resultsOpen, setResultsOpen] = useState(true);
  const { resultsHeight, startResultsDrag } = useResultsResize(42);

  // ── Folder / Workspace system ──
  const [folders, setFolders] = useState(() => [makeFolder('Default DB', true)]);
  const [activeFolderId, setActiveFolderId] = useState(() => folders[0].id);
  const [folderVer, setFolderVer] = useState(0);
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [folderRenameVal, setFolderRenameVal] = useState('');
  const [expandedFolderIds, setExpandedFolderIds] = useState(() => new Set([folders[0].id]));

  // ── Active folder / db ──
  const activeFolder = folders.find(f => f.id === activeFolderId) || folders[0];
  const activeDb = activeFolder?.db;
  const schema = activeDb?.getTables() || {};

  // Active editor shorthand
  const activeEditor = editors.find(e => e.id === activeId) || editors[0];
  const sql = activeEditor?.sql || '';

  const updateActive = useCallback((patch) => {
    setEditors(eds => updateEditor(eds, activeId, patch));
  }, [activeId]);
  const setSQL = useCallback((v) => updateActive({ sql: v }), [updateActive]);

  useEffect(() => {
    const timer = setTimeout(() => {
      updateActive({ lintErrors: lintSql(sql) });
    }, 400);
    return () => clearTimeout(timer);
  }, [sql, updateActive]);

  const run = () => {
    setSortCol(null);
    if (!activeDb) return;
    const outcome = executeQuery(activeDb, sql);
    if (outcome.ok) {
      updateActive({ results: outcome.results, execErr: null });
      setSchemaVer(v => v + 1);
    } else {
      updateActive({ execErr: outcome.error, results: null });
    }
  };

  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runRef.current();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── Autocomplete ──
  const suggestionPool = buildAutocompletePool(activeDb?.getTables() || {});
  const codeEditor = useCodeEditor({ value: sql, onChange: setSQL, suggestionPool });

  // ── Multi-editor management ──
  function addEditor() {
    const ed = makeEditor('-- New query\nSELECT * FROM employees LIMIT 5;');
    setEditors(eds => [...eds, ed]);
    setActiveId(ed.id);
  }
  function handleCloseEditor(id, e) {
    e.stopPropagation();
    const outcome = closeEditor(editors, id, activeId, makeEditor);
    setEditors(outcome.editors);
    setActiveId(outcome.activeId);
  }
  function startRename(ed, e) {
    e.stopPropagation(); e.preventDefault();
    setRenamingId(ed.id); setRenameVal(ed.name);
  }
  function commitRename() {
    if (renameVal.trim()) setEditors(eds => renameEditor(eds, renamingId, renameVal));
    setRenamingId(null);
  }

  // ── Export ──
  function exportSQL() {
    fileExport.downloadText(`${activeEditor?.name || 'query'}.sql`, sql);
  }

  const results = activeEditor?.results;
  const execErr = activeEditor?.execErr;
  const lintErrors = activeEditor?.lintErrors || [];

  // ── Folder management ──
  function addFolder() {
    const folder = makeFolder(`Database ${folders.length + 1}`, false);
    setFolders(prev => [...prev, folder]);
    setActiveFolderId(folder.id);
    setExpandedFolderIds(s => new Set([...s, folder.id]));
    setFolderVer(v => v + 1);
    setSchemaVer(v => v + 1);
  }
  function deleteFolder(id, e) {
    e?.stopPropagation();
    const outcome = removeFolder(folders, id, activeFolderId);
    if (!outcome.removed) return;
    setFolders(outcome.folders);
    setActiveFolderId(outcome.activeFolderId);
    setFolderVer(v => v + 1);
    setSchemaVer(v => v + 1);
  }
  function openFolder(id) {
    setActiveFolderId(id);
    setExpandedFolderIds(s => new Set([...s, id]));
    setSchemaVer(v => v + 1);
    updateActive({ results: null, execErr: null });
  }
  function toggleFolderExpand(id, e) {
    e?.stopPropagation();
    setExpandedFolderIds(s => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }
  function startFolderRename(f, e) {
    e?.stopPropagation(); e?.preventDefault();
    setRenamingFolderId(f.id); setFolderRenameVal(f.name);
  }
  function commitFolderRename() {
    if (folderRenameVal.trim()) {
      setFolders(prev => renameFolder(prev, renamingFolderId, folderRenameVal));
      setFolderVer(v => v + 1);
    }
    setRenamingFolderId(null);
  }
  function resetActiveDb() {
    if (!activeDb) return;
    resetDatabase(activeDb);
    setSchemaVer(v => v + 1);
    updateActive({ results: null, execErr: null });
  }
  function toggleTable(tname) {
    setExpandedTbls(s => {
      const n = new Set(s);
      if (n.has(tname)) n.delete(tname); else n.add(tname);
      return n;
    });
  }

  const { messages, sortedResult, chartConfig } = prepareResults(results, sortCol, sortDir);
  const lineCount = sql.split('\n').length;

  function handleSortColumn(col) {
    if (sortCol === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  }

  function copySnippet(snippetSql, id) {
    clipboard.writeText(snippetSql);
    setCopiedSnippet(id);
    setTimeout(() => setCopiedSnippet(null), 1500);
  }

  function handleRunSnippet(snippetSql) {
    setSQL(snippetSql);
    setTab('editor');
  }

  function handleBuilderRunSQL(builderSql) {
    setSQL(builderSql);
    if (!activeDb) return;
    const outcome = executeQuery(activeDb, builderSql);
    if (outcome.ok) {
      updateActive({ results: outcome.results, execErr: null });
      setSchemaVer(v => v + 1);
    } else {
      updateActive({ execErr: outcome.error, results: null });
    }
  }

  function handleSendToEditor(builderSql) {
    setSQL(builderSql);
    setTab('editor');
  }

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
              onDeleteFolder={deleteFolder}
              onOpenFolder={openFolder}
              onToggleFolderExpand={toggleFolderExpand}
              onStartFolderRename={startFolderRename}
              onCommitFolderRename={commitFolderRename}
              onCancelFolderRename={()=>setRenamingFolderId(null)}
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
              onCommitRename={commitRename}
              onCancelRename={()=>setRenamingId(null)}
              onRenameValChange={setRenameVal}
              onCloseEditor={handleCloseEditor}
              onAddEditor={addEditor}
              onRun={run}
              onResetSql={()=>setSQL(DEFAULT_SQL)}
              onClearSql={()=>setSQL('')}
              onExportSql={exportSQL}
            />

            <SqlCodeEditor
              value={sql}
              onChange={setSQL}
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
              onSortColumn={handleSortColumn}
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
          onRunSQL={handleBuilderRunSQL}
          onSendToEditor={handleSendToEditor}
          onCopySQL={(text) => clipboard.writeText(text)}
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
          onSelectCategory={(id)=>{ setCookCat(id); if(isMobile) setCookSidebarOpen(false); }}
          cookSidebarOpen={cookSidebarOpen}
          onOpenSidebar={()=>setCookSidebarOpen(true)}
          onCloseSidebar={()=>setCookSidebarOpen(false)}
          copiedSnippet={copiedSnippet}
          onCopySnippet={copySnippet}
          onRunSnippet={handleRunSnippet}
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
