import { ACCENT, BG, BLUE, BORDER, MONO, MUTED, SANS, SURF, TEXT } from '../theme.js';

function EditorTabs({
  editors,
  activeId,
  renamingId,
  renameVal,
  sidebarOpen,
  onShowSidebar,
  onSelectEditor,
  onStartRename,
  onCommitRename,
  onCancelRename,
  onRenameValChange,
  onCloseEditor,
  onAddEditor,
  onRun,
  onResetSql,
  onClearSql,
  onExportSql,
}) {
  return (
    <div style={{display:'flex',flexDirection:'column',background:SURF,borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
      {/* Tab bar */}
      <div style={{display:'flex',alignItems:'stretch',overflowX:'auto',borderBottom:`1px solid ${BORDER}`,height:35,background:SURF}}>
        {!sidebarOpen && (
          <button onClick={onShowSidebar} title="Show Explorer" className="btn-hover"
            style={{padding:'0 12px',background:'none',border:'none',borderRight:`1px solid ${BORDER}`,color:MUTED,cursor:'pointer',fontSize:15,flexShrink:0}}>
            ☰
          </button>
        )}
        {editors.map(ed=>(
          <div key={ed.id} className="editor-tab" onClick={()=>onSelectEditor(ed.id)}
            style={{display:'flex',alignItems:'center',gap:6,padding:'0 12px',cursor:'pointer',
              borderRight:`1px solid ${BORDER}`,flexShrink:0,
              background: ed.id===activeId ? BG : SURF,
              borderTop: ed.id===activeId ? `1px solid ${ACCENT}` : '1px solid transparent',
              minWidth:100, maxWidth:180}}>
            {renamingId===ed.id ? (
              <input autoFocus value={renameVal} onChange={e=>onRenameValChange(e.target.value)}
                onBlur={onCommitRename} onKeyDown={e=>{if(e.key==='Enter')onCommitRename();if(e.key==='Escape')onCancelRename();}}
                onClick={e=>e.stopPropagation()}
                style={{background:'transparent',border:'none',outline:'none',color:TEXT,fontFamily:MONO,fontSize:12,width:'100%'}}/>
            ) : (
              <span onDoubleClick={e=>onStartRename(ed,e)} style={{fontSize:12,fontFamily:MONO,color:ed.id===activeId?TEXT:MUTED,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1}}>
                {ed.name}
              </span>
            )}
            <button onClick={e=>onCloseEditor(ed.id,e)} className="btn-hover"
              style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:12,lineHeight:1,padding:'0 1px',flexShrink:0,opacity:ed.id===activeId?0.7:0.3}}>✕</button>
          </div>
        ))}
        <button onClick={onAddEditor} title="New tab" className="btn-hover"
          style={{padding:'0 12px',background:'none',border:'none',borderRight:`1px solid ${BORDER}`,color:MUTED,cursor:'pointer',fontSize:18,flexShrink:0}}>+</button>
      </div>
      {/* Toolbar */}
      <div style={{display:'flex',alignItems:'center',gap:6,padding:'5px 12px'}}>
        <button onClick={onRun} className="btn-hover" style={{display:'flex',alignItems:'center',gap:5,padding:'4px 12px',background:BLUE,color:'#fff',border:'none',borderRadius:2,fontWeight:600,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
          ▶ Run
        </button>
        <button onClick={onResetSql} className="btn-hover" style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
          Reset
        </button>
        <button onClick={onClearSql} className="btn-hover" style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
          Clear
        </button>
        <button onClick={onExportSql} className="btn-hover"
          style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
          Export .sql
        </button>
        <div style={{marginLeft:'auto',fontSize:11,color:MUTED,fontFamily:MONO}}>Ctrl+Enter to run</div>
      </div>
    </div>
  );
}

export { EditorTabs };
