import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { ACCENT, BORDER, CHART_COLORS, GREEN, MONO, MUTED, RED, SANS, SURF, SURF2, TEXT } from '../theme.js';

function ResultsPanel({
  results,
  sortedResult,
  messages,
  execErr,
  chartConfig,
  resultView,
  onResultViewChange,
  sortCol,
  sortDir,
  onSortColumn,
  resultsOpen,
  resultsHeight,
  onClose,
  onOpen,
  onStartResize,
}) {
  return (
    <>
      {/* Results resize handle */}
      {resultsOpen && (
        <div className="resize-handle-y" onMouseDown={onStartResize} style={{borderTop:`1px solid ${BORDER}44`}}/>
      )}

      {/* Results Panel */}
      {resultsOpen ? (
        <div style={{flex:`0 0 ${resultsHeight}%`,overflow:'hidden',display:'flex',flexDirection:'column',minHeight:0}}>
          {/* Results Toolbar */}
          <div style={{display:'flex',alignItems:'center',gap:8,padding:'4px 12px',borderBottom:`1px solid ${BORDER}`,background:SURF,flexShrink:0}}>
            <span style={{fontSize:11,fontWeight:700,color:MUTED,letterSpacing:'0.08em',textTransform:'uppercase',fontFamily:SANS}}>Results</span>
            {sortedResult&&<>
              <span style={{fontSize:11,color:GREEN,fontFamily:MONO,marginLeft:4}}>{sortedResult.rows.length} rows × {sortedResult.cols.length} cols</span>
              <div style={{display:'flex',gap:3,marginLeft:'auto'}}>
                {['table','chart','pie'].map(v=>(
                  <button key={v} onClick={()=>onResultViewChange(v)} className="btn-hover"
                    style={{padding:'2px 9px',borderRadius:2,border:`1px solid ${resultView===v?ACCENT:BORDER}`,background:resultView===v?`${ACCENT}20`:'transparent',color:resultView===v?ACCENT:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
                    {v==='table'?'Table':v==='chart'?'Bar':' Pie'}
                  </button>
                ))}
              </div>
            </>}
            {execErr&&<span style={{fontSize:11,color:RED,fontFamily:MONO,marginLeft:4}}>Error</span>}
            <button onClick={onClose} title="Close results" className="btn-hover"
              style={{marginLeft:sortedResult?6:'auto',background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:13,lineHeight:1,padding:'0 2px'}}>✕</button>
          </div>

          {/* Results Content */}
          <div style={{flex:1,overflow:'auto',padding:'0'}}>
            {execErr&&(
              <div style={{margin:12,padding:10,background:'#1C1414',border:`1px solid ${RED}44`,borderRadius:2,fontFamily:MONO,fontSize:12,color:'#F48771'}}>
                <span style={{color:RED,fontWeight:700,marginRight:8}}>error</span>{execErr}
              </div>
            )}
            {messages?.map((m,i)=>(
              <div key={i} style={{margin:'6px 12px',padding:'6px 10px',background:'#132113',border:`1px solid ${GREEN}44`,borderRadius:2,fontFamily:MONO,fontSize:12,color:GREEN}}>{m.msg}</div>
            ))}
            {sortedResult&&resultView==='table'&&(
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,fontFamily:MONO}}>
                  <thead>
                    <tr style={{background:SURF2,position:'sticky',top:0,zIndex:5}}>
                      <th style={{padding:'6px 10px',textAlign:'right',fontWeight:400,color:MUTED,fontSize:11,borderBottom:`1px solid ${BORDER}`,width:36}}>#</th>
                      {sortedResult.cols.map(col=>(
                        <th key={col} onClick={()=>onSortColumn(col)}
                          style={{padding:'6px 12px',textAlign:'left',fontWeight:600,color:sortCol===col?ACCENT:MUTED,fontSize:11,borderBottom:`1px solid ${sortCol===col?ACCENT:BORDER}`,cursor:'pointer',userSelect:'none',whiteSpace:'nowrap',letterSpacing:'0.02em'}}>
                          {col}{sortCol===col?sortDir==='asc'?' ↑':' ↓':''}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedResult.rows.map((row,ri)=>(
                      <tr key={ri} className="row-hover" style={{borderBottom:`1px solid ${BORDER}22`}}>
                        <td style={{padding:'5px 10px',color:MUTED,textAlign:'right',fontSize:11}}>{ri+1}</td>
                        {row.map((cell,ci)=>{
                          const isNum=cell!==null&&!isNaN(+cell)&&typeof cell!=='string';
                          return(
                            <td key={ci} style={{padding:'5px 12px',color:cell===null?MUTED:isNum?'#B5CEA8':TEXT,fontStyle:cell===null?'italic':'normal',whiteSpace:'nowrap',maxWidth:280,overflow:'hidden',textOverflow:'ellipsis'}}>
                              {cell===null?'NULL':String(cell)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {sortedResult&&resultView==='chart'&&chartConfig&&(
              <div style={{padding:16}}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={chartConfig.data} margin={{top:8,right:16,left:0,bottom:40}}>
                    <CartesianGrid strokeDasharray="3 3" stroke={BORDER}/>
                    <XAxis dataKey="_lbl" tick={{fill:MUTED,fontSize:11,fontFamily:MONO}} angle={-30} textAnchor="end" interval={0}/>
                    <YAxis tick={{fill:MUTED,fontSize:11,fontFamily:MONO}}/>
                    <Tooltip contentStyle={{background:SURF2,border:`1px solid ${BORDER}`,borderRadius:8,fontFamily:MONO,fontSize:12}}/>
                    {chartConfig.numCols.map((col,i)=>(
                      <Bar key={col} dataKey={col} fill={CHART_COLORS[i%CHART_COLORS.length]} radius={[4,4,0,0]}/>
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {sortedResult&&resultView==='pie'&&chartConfig&&(
              <div style={{padding:16}}>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={chartConfig.data} dataKey={chartConfig.numCols[0]} nameKey="_lbl" cx="50%" cy="50%" outerRadius={100} label={({_lbl,percent})=>`${_lbl} (${(percent*100).toFixed(0)}%)`} labelLine={false}>
                      {chartConfig.data.map((_,i)=><Cell key={i} fill={CHART_COLORS[i%CHART_COLORS.length]}/>)}
                    </Pie>
                    <Tooltip contentStyle={{background:SURF2,border:`1px solid ${BORDER}`,borderRadius:8,fontFamily:MONO,fontSize:12}}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            {sortedResult&&resultView==='chart'&&!chartConfig&&(
              <div style={{padding:32,textAlign:'center',color:MUTED,fontSize:13}}>No numeric columns detected for chart visualization.</div>
            )}
            {!results&&!execErr&&(
              <div style={{padding:32,textAlign:'center',color:MUTED,fontSize:12,fontFamily:MONO}}>
                Run a query to see results here
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{borderTop:`1px solid ${BORDER}`,background:SURF,padding:'4px 14px',display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
          <span style={{fontSize:11,color:MUTED,fontFamily:MONO,textTransform:'uppercase',letterSpacing:'0.06em'}}>Results</span>
          {sortedResult&&<span style={{fontSize:11,color:GREEN,fontFamily:MONO}}>{sortedResult.rows.length} rows</span>}
          {execErr&&<span style={{fontSize:11,color:RED,fontFamily:MONO}}>Error</span>}
          <button onClick={onOpen} className="btn-hover"
            style={{marginLeft:'auto',padding:'2px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
            Show Results
          </button>
        </div>
      )}
    </>
  );
}

export { ResultsPanel };
