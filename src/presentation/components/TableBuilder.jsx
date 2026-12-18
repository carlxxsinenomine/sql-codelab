import {
  COL_TYPES,
  COL_DEFAULTS,
  COL_INDEXES,
  needsLength,
  generateTableSQL,
} from '../../application/useCases/tableBuilder.js';
import { useAppStore } from '../state/appStoreContext.js';
import { highlight } from '../highlight.js';
import { ACCENT, BG, BLUE, BORDER, MONO, MUTED, SANS, SURF, SURF2, TEXT } from '../theme.js';

function TableBuilder({ onRunSQL, onSendToEditor, onCopySQL = () => {} }) {
  const tableName = useAppStore(state => state.tableBuilder.tableName);
  const cols = useAppStore(state => state.tableBuilder.cols);
  const ifNotExists = useAppStore(state => state.tableBuilder.ifNotExists);
  const customDefaults = useAppStore(state => state.tableBuilder.customDefaults);
  const previewOpen = useAppStore(state => state.tableBuilder.previewOpen);

  const setTableName = useAppStore(state => state.setTableName);
  const setIfNotExists = useAppStore(state => state.setTableIfNotExists);
  const togglePreview = useAppStore(state => state.toggleTableBuilderPreview);
  const updateTableBuilderColumn = useAppStore(state => state.updateTableBuilderColumn);
  const addTableBuilderColumn = useAppStore(state => state.addTableBuilderColumn);
  const removeTableBuilderColumn = useAppStore(state => state.removeTableBuilderColumn);
  const moveTableBuilderColumn = useAppStore(state => state.moveTableBuilderColumn);
  const setTableBuilderCustomDefault = useAppStore(state => state.setTableBuilderCustomDefault);

  function updateCol(id, patch) {
    updateTableBuilderColumn(id, patch);
  }
  function addCol() { addTableBuilderColumn(); }
  function removeCol(id) { removeTableBuilderColumn(id); }
  function moveCol(id, dir) { moveTableBuilderColumn(id, dir); }

  const generatedSQL = generateTableSQL({ tableName, ifNotExists, cols, customDefaults });

  const inputStyle = {
    background: SURF2, border: `1px solid ${BORDER}`, borderRadius: 2,
    color: TEXT, fontFamily: MONO, fontSize: 11, padding: '3px 6px',
    outline: 'none', width: '100%',
  };
  const selectStyle = { ...inputStyle, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none' };
  const thStyle = {
    padding: '6px 8px', fontSize: 10, fontWeight: 700, color: MUTED,
    textTransform: 'uppercase', letterSpacing: '0.08em', textAlign: 'left',
    borderBottom: `1px solid ${BORDER}`, whiteSpace: 'nowrap', fontFamily: SANS,
    background: SURF2, userSelect: 'none',
  };

  return (
    <div style={{display:'flex',flex:1,overflow:'hidden',flexDirection:'column'}}>
      {/* Toolbar */}
      <div style={{display:'flex',alignItems:'center',gap:8,padding:'6px 14px',borderBottom:`1px solid ${BORDER}`,background:SURF,flexShrink:0}}>
        <span style={{fontSize:11,color:MUTED,fontFamily:SANS,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.08em'}}>Table Builder</span>
        <div style={{display:'flex',alignItems:'center',gap:6,marginLeft:8}}>
          <span style={{fontSize:11,color:MUTED,fontFamily:SANS}}>Table name:</span>
          <input value={tableName} onChange={e=>setTableName(e.target.value)}
            style={{...inputStyle, width:160, fontSize:12}}
            placeholder="table_name" spellCheck={false}/>
        </div>
        <label style={{display:'flex',alignItems:'center',gap:5,fontSize:11,color:MUTED,fontFamily:SANS,cursor:'pointer',userSelect:'none'}}>
          <input type="checkbox" checked={ifNotExists} onChange={e=>setIfNotExists(e.target.checked)} style={{accentColor:ACCENT}}/>
          IF NOT EXISTS
        </label>
        <div style={{marginLeft:'auto',display:'flex',gap:6}}>
          <button onClick={togglePreview} className="btn-hover"
            style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
            {previewOpen ? 'Hide SQL' : 'Show SQL'}
          </button>
          <button onClick={()=>onSendToEditor(generatedSQL)} className="btn-hover"
            style={{padding:'4px 10px',background:'transparent',border:`1px solid ${ACCENT}`,borderRadius:2,color:ACCENT,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
            Send to Editor
          </button>
          <button onClick={()=>onRunSQL(generatedSQL)} className="btn-hover"
            style={{padding:'4px 12px',background:BLUE,border:'none',borderRadius:2,color:'#fff',fontSize:11,fontFamily:SANS,cursor:'pointer',fontWeight:600}}>
            ▶ Run
          </button>
        </div>
      </div>

      <div style={{flex:1,display:'flex',overflow:'hidden'}}>
        {/* Column Editor */}
        <div style={{flex:1,overflowY:'auto',overflowX:'auto'}}>
          {/* Add column button row */}
          <div style={{padding:'8px 14px',borderBottom:`1px solid ${BORDER}`,display:'flex',alignItems:'center',gap:8}}>
            <button onClick={addCol} className="btn-hover"
              style={{padding:'4px 12px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
              + Add Column
            </button>
            <span style={{fontSize:11,color:MUTED,fontFamily:MONO}}>{cols.length} column{cols.length!==1?'s':''}</span>
          </div>

          <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,fontFamily:MONO}}>
            <thead>
              <tr>
                <th style={{...thStyle,width:28}}></th>
                <th style={{...thStyle,minWidth:130}}>Name</th>
                <th style={{...thStyle,width:120}}>Type</th>
                <th style={{...thStyle,width:80}}>Length</th>
                <th style={{...thStyle,width:130}}>Default</th>
                <th style={{...thStyle,width:60,textAlign:'center'}}>Null</th>
                <th style={{...thStyle,width:90}}>Index</th>
                <th style={{...thStyle,width:60,textAlign:'center'}}>A_I</th>
                <th style={{...thStyle,minWidth:140}}>Comment</th>
                <th style={{...thStyle,width:56,textAlign:'center'}}>Move</th>
                <th style={{...thStyle,width:36}}></th>
              </tr>
            </thead>
            <tbody>
              {cols.map((col, ci) => (
                <tr key={col.id} style={{borderBottom:`1px solid ${BORDER}22`, background: ci%2===0?'transparent':'rgba(255,255,255,0.02)'}}>
                  {/* Row number */}
                  <td style={{padding:'6px 8px',color:MUTED,fontSize:10,textAlign:'center',verticalAlign:'middle'}}>{ci+1}</td>

                  {/* Name */}
                  <td style={{padding:'4px 6px',verticalAlign:'middle'}}>
                    <input value={col.name} onChange={e=>updateCol(col.id,{name:e.target.value})}
                      style={inputStyle} placeholder={`column_${ci+1}`} spellCheck={false}/>
                  </td>

                  {/* Type */}
                  <td style={{padding:'4px 6px',verticalAlign:'middle'}}>
                    <div style={{position:'relative'}}>
                      <select value={col.type} onChange={e=>updateCol(col.id,{type:e.target.value,length:needsLength(e.target.value)?col.length:''})}
                        style={selectStyle}>
                        {COL_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                      </select>
                      <span style={{position:'absolute',right:6,top:'50%',transform:'translateY(-50%)',color:MUTED,fontSize:9,pointerEvents:'none'}}>▾</span>
                    </div>
                  </td>

                  {/* Length */}
                  <td style={{padding:'4px 6px',verticalAlign:'middle'}}>
                    {needsLength(col.type)
                      ? <input value={col.length} onChange={e=>updateCol(col.id,{length:e.target.value})}
                          style={inputStyle} placeholder="255" spellCheck={false}/>
                      : <span style={{color:MUTED,fontSize:10,padding:'0 4px'}}>—</span>
                    }
                  </td>

                  {/* Default */}
                  <td style={{padding:'4px 6px',verticalAlign:'middle'}}>
                    <div style={{display:'flex',flexDirection:'column',gap:2}}>
                      <div style={{position:'relative'}}>
                        <select value={col.defaultVal} onChange={e=>updateCol(col.id,{defaultVal:e.target.value})}
                          style={selectStyle}>
                          {COL_DEFAULTS.map(d=><option key={d} value={d}>{d}</option>)}
                        </select>
                        <span style={{position:'absolute',right:6,top:'50%',transform:'translateY(-50%)',color:MUTED,fontSize:9,pointerEvents:'none'}}>▾</span>
                      </div>
                      {col.defaultVal==='Custom...'&&(
                        <input value={customDefaults[col.id]||''} onChange={e=>setTableBuilderCustomDefault(col.id, e.target.value)}
                          style={{...inputStyle,fontSize:10}} placeholder="value" spellCheck={false}/>
                      )}
                    </div>
                  </td>

                  {/* Nullable */}
                  <td style={{padding:'4px 6px',textAlign:'center',verticalAlign:'middle'}}>
                    <input type="checkbox" checked={col.nullable} onChange={e=>updateCol(col.id,{nullable:e.target.checked})}
                      style={{accentColor:ACCENT,width:13,height:13,cursor:'pointer'}}/>
                  </td>

                  {/* Index */}
                  <td style={{padding:'4px 6px',verticalAlign:'middle'}}>
                    <div style={{position:'relative'}}>
                      <select value={col.index} onChange={e=>updateCol(col.id,{index:e.target.value})}
                        style={{...selectStyle,color:col.index!=='---'?ACCENT:MUTED}}>
                        {COL_INDEXES.map(ix=><option key={ix} value={ix}>{ix}</option>)}
                      </select>
                      <span style={{position:'absolute',right:6,top:'50%',transform:'translateY(-50%)',color:MUTED,fontSize:9,pointerEvents:'none'}}>▾</span>
                    </div>
                  </td>

                  {/* Auto increment */}
                  <td style={{padding:'4px 6px',textAlign:'center',verticalAlign:'middle'}}>
                    <input type="checkbox" checked={col.autoInc} onChange={e=>updateCol(col.id,{autoInc:e.target.checked})}
                      disabled={!['INT','BIGINT','SMALLINT','TINYINT'].includes(col.type)}
                      style={{accentColor:ACCENT,width:13,height:13,cursor:'pointer',opacity:['INT','BIGINT','SMALLINT','TINYINT'].includes(col.type)?1:0.25}}/>
                  </td>

                  {/* Comment */}
                  <td style={{padding:'4px 6px',verticalAlign:'middle'}}>
                    <input value={col.comment} onChange={e=>updateCol(col.id,{comment:e.target.value})}
                      style={inputStyle} placeholder="optional comment" spellCheck={false}/>
                  </td>

                  {/* Move up/down */}
                  <td style={{padding:'4px 2px',textAlign:'center',verticalAlign:'middle'}}>
                    <button onClick={()=>moveCol(col.id,-1)} disabled={ci===0} className="btn-hover"
                      style={{background:'none',border:'none',color:ci===0?BORDER:MUTED,cursor:ci===0?'default':'pointer',fontSize:11,padding:'1px 4px',lineHeight:1}}>▴</button>
                    <button onClick={()=>moveCol(col.id,1)} disabled={ci===cols.length-1} className="btn-hover"
                      style={{background:'none',border:'none',color:ci===cols.length-1?BORDER:MUTED,cursor:ci===cols.length-1?'default':'pointer',fontSize:11,padding:'1px 4px',lineHeight:1}}>▾</button>
                  </td>

                  {/* Remove */}
                  <td style={{padding:'4px 6px',textAlign:'center',verticalAlign:'middle'}}>
                    <button onClick={()=>removeCol(col.id)} className="btn-hover"
                      style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:13,padding:'1px 4px',lineHeight:1}}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Add row button at bottom */}
          <div style={{padding:'10px 14px'}}>
            <button onClick={addCol} className="btn-hover"
              style={{padding:'5px 14px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
              + Add Column
            </button>
          </div>
        </div>

        {/* SQL Preview Panel */}
        {previewOpen && (
          <div style={{width:340,borderLeft:`1px solid ${BORDER}`,display:'flex',flexDirection:'column',flexShrink:0}}>
            <div style={{padding:'6px 12px',borderBottom:`1px solid ${BORDER}`,background:SURF,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <span style={{fontSize:10,fontWeight:700,color:MUTED,textTransform:'uppercase',letterSpacing:'0.08em',fontFamily:SANS}}>SQL Preview</span>
              <button onClick={()=>onCopySQL(generatedSQL)} className="btn-hover"
                style={{padding:'2px 8px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:10,fontFamily:SANS,cursor:'pointer'}}>
                Copy
              </button>
            </div>
            <pre style={{flex:1,margin:0,padding:'12px 14px',background:BG,fontSize:12,fontFamily:MONO,lineHeight:'1.7',overflowY:'auto',overflowX:'auto',color:TEXT,whiteSpace:'pre-wrap',wordBreak:'break-all'}}
              dangerouslySetInnerHTML={{__html:highlight(generatedSQL)}}/>
          </div>
        )}
      </div>
    </div>
  );
}

export { TableBuilder };
