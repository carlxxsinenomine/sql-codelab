import { ACCENT, BORDER, MONO, MUTED, SANS, SURF, SURF2, TEXT } from '../theme.js';

function ExplorerSidebar({
  folders,
  activeFolderId,
  folderVer,
  schemaVer,
  renamingFolderId,
  folderRenameVal,
  expandedFolderIds,
  expandedTbls,
  sidebarWidth,
  onAddFolder,
  onDeleteFolder,
  onOpenFolder,
  onToggleFolderExpand,
  onStartFolderRename,
  onCommitFolderRename,
  onCancelFolderRename,
  onFolderRenameChange,
  onClose,
  onResetActiveDb,
  onToggleTable,
}) {
  return (
    <aside style={{width:sidebarWidth,borderRight:`1px solid ${BORDER}`,background:SURF,display:'flex',flexDirection:'column',overflow:'hidden',flexShrink:0}}>

      {/* Explorer header */}
      <div style={{padding:'0 8px 0 12px',height:35,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0,borderBottom:`1px solid ${BORDER}`}}>
        <span style={{fontSize:11,fontWeight:700,letterSpacing:'0.08em',color:MUTED,textTransform:'uppercase',userSelect:'none',fontFamily:SANS}}>Explorer</span>
        <div style={{display:'flex',gap:2}}>
          <button title="New Database" onClick={onAddFolder} className="btn-hover"
            style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:17,lineHeight:'1',padding:'2px 4px',borderRadius:3}}>+</button>
          <button onClick={onClose} title="Close Explorer" className="btn-hover"
            style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:13,lineHeight:'1',padding:'2px 4px',borderRadius:3}}>✕</button>
        </div>
      </div>

      {/* Tree scroll area */}
      <div style={{overflowY:'auto',flex:1}}>
        <div style={{display:'flex',alignItems:'center',gap:4,padding:'6px 10px 4px 8px',userSelect:'none'}}>
          <span style={{fontSize:10,color:MUTED,fontWeight:700}}>▾</span>
          <span style={{fontSize:11,fontWeight:700,color:MUTED,textTransform:'uppercase',letterSpacing:'0.08em',fontFamily:SANS}}>SQL-CODELAB</span>
        </div>

        {folders.map(folder => {
          const isActive = folder.id === activeFolderId;
          const isExpanded = expandedFolderIds.has(folder.id);
          const folderTables = Object.entries(folder.db?.getTables?.() || {});
          return (
            <div key={folder.id + '-' + folderVer}>
              <div className="folder-row" onClick={() => onOpenFolder(folder.id)}
                style={{display:'flex',alignItems:'center',gap:0,padding:'3px 6px 3px 14px',cursor:'pointer',userSelect:'none',
                  borderLeft:`2px solid ${isActive ? ACCENT : 'transparent'}`,
                  background: isActive ? `${ACCENT}15` : 'transparent',
                  position:'relative'}}>
                <span onClick={e=>onToggleFolderExpand(folder.id,e)}
                  style={{fontSize:10,color:MUTED,width:14,flexShrink:0,display:'inline-block',
                    transform:isExpanded?'rotate(90deg)':'none',textAlign:'center',transition:'transform 0.1s'}}>›</span>
                {/* Folder icon — simple SVG, no Fragment */}
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{flexShrink:0,marginRight:5}}>
                  <path d="M1 4a1 1 0 011-1h4.5l1.5 1.5H14a1 1 0 011 1v6a1 1 0 01-1 1H2a1 1 0 01-1-1V4z"
                    fill={isActive || isExpanded ? ACCENT : MUTED} opacity={isActive || isExpanded ? '0.7' : '0.45'}/>
                </svg>
                {renamingFolderId === folder.id ? (
                  <input autoFocus value={folderRenameVal}
                    onChange={e=>onFolderRenameChange(e.target.value)}
                    onBlur={onCommitFolderRename}
                    onKeyDown={e=>{if(e.key==='Enter')onCommitFolderRename();if(e.key==='Escape')onCancelFolderRename();}}
                    onClick={e=>e.stopPropagation()}
                    style={{flex:1,background:SURF2,border:`1px solid ${ACCENT}`,borderRadius:2,color:TEXT,fontFamily:MONO,fontSize:11,padding:'1px 4px',outline:'none'}}/>
                ) : (
                  <span onDoubleClick={e=>onStartFolderRename(folder,e)}
                    style={{flex:1,fontSize:12,fontFamily:MONO,color:isActive?TEXT:MUTED,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontWeight:isActive?600:400}}>
                    {folder.name}
                  </span>
                )}
                <div className="folder-actions" style={{display:'flex',gap:2,opacity:0,transition:'opacity 0.1s',flexShrink:0,marginLeft:2}}>
                  <button title="Rename" onClick={e=>onStartFolderRename(folder,e)} className="btn-hover"
                    style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:12,padding:'0 3px',lineHeight:1}}>✎</button>
                  {folders.length > 1 && (
                    <button title="Delete" onClick={e=>onDeleteFolder(folder.id,e)} className="btn-hover"
                      style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:11,padding:'0 3px',lineHeight:1}}>✕</button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div>
                  {folderTables.length === 0 ? (
                    <div style={{padding:'4px 12px 4px 36px',fontSize:10,color:MUTED,fontStyle:'italic',fontFamily:SANS}}>
                      No tables — run CREATE TABLE
                    </div>
                  ) : folderTables.map(([tname, tbl]) => (
                    <div key={tname + schemaVer}>
                      <div className="tbl-row schema-row"
                        onClick={()=>onToggleTable(tname)}
                        style={{display:'flex',alignItems:'center',gap:5,padding:'3px 10px 3px 30px',cursor:'pointer',userSelect:'none'}}>
                        <span style={{fontSize:10,color:MUTED,display:'inline-block',transform:expandedTbls.has(tname)?'rotate(90deg)':'none',transition:'transform 0.1s'}}>›</span>
                        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" style={{flexShrink:0}}>
                          <rect x="1" y="2" width="14" height="12" rx="1" stroke={MUTED} strokeWidth="1.3" fill="none"/>
                          <line x1="1" y1="6" x2="15" y2="6" stroke={MUTED} strokeWidth="1"/>
                          <line x1="5" y1="2" x2="5" y2="14" stroke={MUTED} strokeWidth="1"/>
                        </svg>
                        <span style={{fontSize:11,fontFamily:MONO,color:TEXT,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{tname}</span>
                        <span style={{fontSize:9,color:MUTED,fontFamily:MONO,flexShrink:0}}>{tbl.rows.length}</span>
                      </div>
                      {expandedTbls.has(tname) && tbl.cols.map(col=>(
                        <div key={col} style={{padding:'2px 10px 2px 50px',fontSize:11,fontFamily:MONO,color:MUTED,display:'flex',alignItems:'center',gap:5}}>
                          <span style={{color:ACCENT,fontSize:9,flexShrink:0}}>─</span>
                          <span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{col}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{borderTop:`1px solid ${BORDER}`,padding:'8px 10px'}}>
        <button onClick={onResetActiveDb} className="btn-hover"
          style={{width:'100%',padding:'5px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
          Reset Active DB
        </button>
      </div>
    </aside>
  );
}

export { ExplorerSidebar };
