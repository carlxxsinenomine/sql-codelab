import { PRACTICE_PROBLEMS } from '../../application/content.js';
import { buildAutocompletePool } from '../../application/useCases/autocomplete.js';
import { useAppStore } from '../state/appStoreContext.js';
import { highlight } from '../highlight.js';
import { useCodeEditor } from '../hooks/useCodeEditor.js';
import { SqlCodeEditor } from './SqlCodeEditor.jsx';
import { ACCENT, AMBER, BG, BLUE, BORDER, GREEN, MONO, MUTED, RED, SANS, SURF, SURF2, TEXT } from '../theme.js';

function PracticeTab({ activeDb, isMobile }) {
  const selectedId = useAppStore(state => state.practice.selectedId);
  const userSql = useAppStore(state => state.practice.userSql);
  const result = useAppStore(state => state.practice.result);
  const execError = useAppStore(state => state.practice.execError);
  const checkResult = useAppStore(state => state.practice.checkResult);
  const showHint = useAppStore(state => state.practice.showHint);
  const showSolution = useAppStore(state => state.practice.showSolution);
  const completed = useAppStore(state => state.practice.completed);
  const listOpen = useAppStore(state => state.practice.listOpen);

  const selectPracticeProblem = useAppStore(state => state.selectPracticeProblem);
  const setPracticeSql = useAppStore(state => state.setPracticeSql);
  const clearPracticeSql = useAppStore(state => state.clearPracticeSql);
  const runPracticeQuery = useAppStore(state => state.runPracticeQuery);
  const checkPracticeAnswer = useAppStore(state => state.checkPracticeAnswer);
  const togglePracticeHint = useAppStore(state => state.togglePracticeHint);
  const togglePracticeSolution = useAppStore(state => state.togglePracticeSolution);
  const setPracticeListOpen = useAppStore(state => state.setPracticeListOpen);
  const usePracticeSolution = useAppStore(state => state.usePracticeSolution);

  const problem = PRACTICE_PROBLEMS.find(p => p.id === selectedId);
  const suggestionPool = buildAutocompletePool(activeDb?.getTables?.() || {});
  const editor = useCodeEditor({
    value: userSql,
    onChange: setPracticeSql,
    suggestionPool,
    onRun: runQuery,
  });

  function runQuery() {
    editor.clearSuggestions();
    runPracticeQuery();
  }

  // Reset when switching problems
  function selectProblem(id) {
    if (id === selectedId) return;
    selectPracticeProblem(id);
    editor.clearSuggestions();
  }

  const checkAnswer = () => {
    checkPracticeAnswer();
  };

  const diffColor = d => d === 'Hard' ? RED : d === 'Medium' ? AMBER : GREEN;
  const lineCount = userSql.split('\n').length;

  return (
    <div style={{display:'flex',flex:1,overflow:'hidden',flexDirection:isMobile?'column':'row'}}>

      {/* ── Problem List Sidebar ── */}
      {(!isMobile || listOpen) && (
        <aside style={{width:isMobile?'100%':220,maxHeight:isMobile?220:'none',borderRight:isMobile?'none':`1px solid ${BORDER}`,borderBottom:isMobile?`1px solid ${BORDER}`:'none',background:SURF,display:'flex',flexDirection:'column',overflow:'hidden',flexShrink:0}}>
          <div style={{padding:'0 12px',height:35,display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
            <span style={{fontSize:10,fontWeight:700,letterSpacing:'0.1em',color:MUTED,textTransform:'uppercase',fontFamily:SANS}}>
              Problems &nbsp;<span style={{color:GREEN}}>{completed.size}/{PRACTICE_PROBLEMS.length}</span>
            </span>
            {isMobile && <button onClick={()=>setPracticeListOpen(false)} style={{background:'transparent',border:'none',color:MUTED,cursor:'pointer',fontSize:13}}>✕</button>}
          </div>
          <div style={{overflowY:'auto',flex:1}}>
            {PRACTICE_PROBLEMS.map((p, i) => (
              <div key={p.id} onClick={()=>{ selectProblem(p.id); if(isMobile)setPracticeListOpen(false); }}
                className="schema-row"
                style={{padding:'9px 12px',cursor:'pointer',borderLeft:`2px solid ${selectedId===p.id?ACCENT:'transparent'}`,background:selectedId===p.id?`${ACCENT}15`:'transparent',transition:'background 0.1s',borderBottom:`1px solid ${BORDER}22`}}>
                <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:3}}>
                  <span style={{fontSize:10,fontFamily:MONO,fontWeight:600,color:completed.has(p.id)?GREEN:MUTED,minWidth:16,textAlign:'left'}}>{completed.has(p.id)?'✓':`${i+1}.`}</span>
                  <span style={{fontSize:11,fontFamily:SANS,fontWeight:600,color:TEXT,flex:1,lineHeight:'1.3',textAlign:'left'}}>{p.title}</span>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:5,paddingLeft:22}}>
                  <span style={{fontSize:9,fontFamily:MONO,fontWeight:700,color:diffColor(p.difficulty),padding:'1px 5px',border:`1px solid ${diffColor(p.difficulty)}44`,borderRadius:2}}>{p.difficulty}</span>
                  <span style={{fontSize:9,fontFamily:SANS,color:MUTED,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.category}</span>
                </div>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* ── Main Practice Area ── */}
      <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

        {/* Problem Header bar */}
        <div style={{padding:'0 16px',height:35,display:'flex',alignItems:'center',gap:8,borderBottom:`1px solid ${BORDER}`,background:SURF,flexShrink:0,flexWrap:'wrap'}}>
          {isMobile && !listOpen && (
            <button onClick={()=>setPracticeListOpen(true)} className="btn-hover"
              style={{padding:'3px 8px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
              Problems
            </button>
          )}
          <span style={{fontSize:13,fontWeight:700,color:TEXT,fontFamily:SANS}}>{problem.title}</span>
          <span style={{fontSize:9,fontFamily:MONO,fontWeight:700,color:diffColor(problem.difficulty),padding:'2px 7px',border:`1px solid ${diffColor(problem.difficulty)}55`,borderRadius:2}}>{problem.difficulty}</span>
          {completed.has(problem.id) && <span style={{fontSize:11,color:GREEN,fontFamily:MONO,fontWeight:600}}>Solved</span>}
          <div style={{marginLeft:'auto',display:'flex',gap:4,flexWrap:'wrap'}}>
            {problem.tags.map(tag=>(
              <span key={tag} style={{fontSize:9,fontFamily:MONO,color:MUTED,padding:'1px 6px',background:SURF2,borderRadius:2,border:`1px solid ${BORDER}`}}>{tag}</span>
            ))}
          </div>
        </div>

        <div style={{flex:1,display:'flex',flexDirection:isMobile?'column':'row',overflow:'hidden'}}>

          {/* ── Left: Description + Editor + Results ── */}
          <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',minWidth:0}}>

            {/* Description panel */}
            <div style={{padding:'10px 16px',borderBottom:`1px solid ${BORDER}`,background:BG,flexShrink:0,maxHeight:isMobile?130:170,overflowY:'auto'}}>
              {problem.description.split('\n').map((line, i) => {
                const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
                return (
                  <p key={i} style={{margin:'0 0 5px',fontSize:12,fontFamily:SANS,color:TEXT,lineHeight:'1.6',textAlign:'left'}}>
                    {parts.map((pt, j) => {
                      if (pt.startsWith('**') && pt.endsWith('**')) return <strong key={j} style={{color:ACCENT}}>{pt.slice(2,-2)}</strong>;
                      if (pt.startsWith('`') && pt.endsWith('`')) return <code key={j} style={{fontFamily:MONO,fontSize:11,color:AMBER,background:SURF2,padding:'1px 4px',borderRadius:2}}>{pt.slice(1,-1)}</code>;
                      return pt;
                    })}
                  </p>
                );
              })}
            </div>

            {/* Editor toolbar */}
            <div style={{display:'flex',alignItems:'center',gap:6,padding:'5px 12px',borderBottom:`1px solid ${BORDER}`,background:SURF,flexShrink:0}}>
              <span style={{fontSize:10,fontWeight:700,color:MUTED,fontFamily:SANS,textTransform:'uppercase',letterSpacing:'0.08em'}}>SQL Editor</span>
              <span style={{fontSize:10,color:MUTED,fontFamily:MONO,marginLeft:4}}>{lineCount} lines</span>
              <div style={{marginLeft:'auto',display:'flex',gap:6,alignItems:'center'}}>
                <span style={{fontSize:10,color:MUTED,fontFamily:MONO}}>Ctrl+Enter to run</span>
                <button onClick={()=>{ clearPracticeSql(); editor.clearSuggestions(); }} className="btn-hover"
                  style={{padding:'3px 9px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>Clear</button>
                <button onClick={runQuery} className="btn-hover"
                  style={{padding:'3px 12px',background:BLUE,color:'#fff',border:'none',borderRadius:2,fontWeight:600,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>&#9654; Run</button>
                <button onClick={checkAnswer} className="btn-hover"
                  style={{padding:'3px 12px',background:GREEN,color:'#111',border:'none',borderRadius:2,fontWeight:600,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>Check</button>
              </div>
            </div>

            {/* Code Editor area */}
            <SqlCodeEditor
              value={userSql}
              onChange={setPracticeSql}
              editor={editor}
              style={{flex:1,minHeight:isMobile?110:0}}
            />

            {/* Check result banner */}
            {checkResult && (
              <div style={{padding:'7px 14px',borderTop:`1px solid ${BORDER}`,background:checkResult.ok?'#1a2e1a':'#2e1a1a',flexShrink:0,display:'flex',alignItems:'center',gap:8}}>
                <span style={{fontSize:11,fontFamily:MONO,fontWeight:700,color:checkResult.ok?GREEN:RED}}>{checkResult.ok?'PASS':'FAIL'}</span>
                <span style={{fontSize:11,fontFamily:MONO,color:checkResult.ok?GREEN:RED}}>{checkResult.msg}</span>
              </div>
            )}

            {/* Exec error banner */}
            {execError && (
              <div style={{padding:'7px 14px',borderTop:`1px solid #5C2020`,background:'#1C1414',flexShrink:0}}>
                <span style={{fontSize:11,fontFamily:MONO,color:RED,textAlign:'left',display:'block'}}>Error: {execError}</span>
              </div>
            )}

            {/* Results table */}
            {result && result.cols && (
              <div style={{borderTop:`1px solid ${BORDER}`,flex:'0 0 auto',maxHeight:190,overflowY:'auto',overflowX:'auto',flexShrink:0}}>
                <div style={{padding:'4px 12px 3px',fontSize:10,fontWeight:700,color:MUTED,fontFamily:SANS,textTransform:'uppercase',letterSpacing:'0.08em',borderBottom:`1px solid ${BORDER}`,background:SURF,display:'flex',alignItems:'center',gap:8}}>
                  <span>Results</span>
                  <span style={{color:GREEN,fontFamily:MONO,fontSize:11}}>{result.rows.length} rows</span>
                </div>
                <table style={{width:'100%',borderCollapse:'collapse',fontSize:11,fontFamily:MONO}}>
                  <thead>
                    <tr>
                      {result.cols.map(col=>(
                        <th key={col} style={{padding:'4px 10px',textAlign:'left',fontSize:10,fontWeight:700,color:ACCENT,textTransform:'uppercase',letterSpacing:'0.06em',borderBottom:`1px solid ${BORDER}`,background:SURF2,whiteSpace:'nowrap'}}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.slice(0,50).map((row,ri)=>(
                      <tr key={ri} className="row-hover" style={{borderBottom:`1px solid ${BORDER}22`,background:ri%2===0?'transparent':'rgba(255,255,255,0.02)'}}>
                        {row.map((cell,ci)=>(
                          <td key={ci} style={{padding:'4px 10px',color:cell==null?MUTED:typeof cell==='number'?GREEN:TEXT,whiteSpace:'nowrap',maxWidth:220,overflow:'hidden',textOverflow:'ellipsis',textAlign:'left'}}>
                            {cell==null?<span style={{fontStyle:'italic',color:MUTED}}>NULL</span>:String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ── Right panel: Hint + Solution + Schema + Nav ── */}
          <div style={{width:isMobile?'100%':240,borderLeft:isMobile?'none':`1px solid ${BORDER}`,borderTop:isMobile?`1px solid ${BORDER}`:'none',background:SURF,display:'flex',flexDirection:'column',overflow:'hidden',flexShrink:0}}>

            {/* Hint */}
            <div style={{borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
              <button onClick={togglePracticeHint} className="btn-hover"
                style={{width:'100%',padding:'8px 14px',background:'transparent',border:'none',display:'flex',alignItems:'center',gap:8,cursor:'pointer',textAlign:'left'}}>
                <span style={{fontSize:12,color:MUTED}}>{showHint?'▾':'▸'}</span>
                <span style={{fontSize:11,fontWeight:700,color:AMBER,fontFamily:SANS}}>Hint</span>
              </button>
              {showHint && (
                <div style={{padding:'6px 14px 12px',borderTop:`1px solid ${BORDER}22`}}>
                  <p style={{margin:0,fontSize:11,fontFamily:SANS,color:TEXT,lineHeight:'1.6',textAlign:'left'}}>{problem.hint}</p>
                </div>
              )}
            </div>

            {/* Solution */}
            <div style={{borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
              <button onClick={togglePracticeSolution} className="btn-hover"
                style={{width:'100%',padding:'8px 14px',background:'transparent',border:'none',display:'flex',alignItems:'center',gap:8,cursor:'pointer',textAlign:'left'}}>
                <span style={{fontSize:12,color:MUTED}}>{showSolution?'▾':'▸'}</span>
                <span style={{fontSize:11,fontWeight:700,color:MUTED,fontFamily:SANS}}>Show Solution</span>
              </button>
              {showSolution && (
                <div style={{borderTop:`1px solid ${BORDER}22`}}>
                  <div style={{padding:'4px 8px',display:'flex',justifyContent:'flex-end'}}>
                    <button onClick={usePracticeSolution} className="btn-hover"
                      style={{padding:'2px 8px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:10,fontFamily:SANS,cursor:'pointer'}}>Use in Editor</button>
                  </div>
                  <pre style={{margin:0,padding:'4px 12px 12px',background:BG,fontSize:10,fontFamily:MONO,lineHeight:'1.65',overflowX:'auto',color:TEXT,textAlign:'left'}} dangerouslySetInnerHTML={{__html:highlight(problem.solutionSql)}}/>
                </div>
              )}
            </div>

            {/* Schema reference */}
            <div style={{flex:1,overflowY:'auto'}}>
              <div style={{padding:'8px 14px 4px',fontSize:10,fontWeight:700,color:MUTED,textTransform:'uppercase',letterSpacing:'0.08em',fontFamily:SANS,textAlign:'left'}}>Schema Reference</div>
              {[
                {name:'employees',  cols:['id','name','department_id','salary','hire_date']},
                {name:'departments',cols:['id','name','location']},
                {name:'products',   cols:['id','name','category','price','stock']},
                {name:'orders',     cols:['id','product_id','quantity','total','order_date']},
              ].map(tbl=>(
                <div key={tbl.name} style={{padding:'4px 14px 8px'}}>
                  <div style={{fontSize:11,fontFamily:MONO,fontWeight:600,color:ACCENT,marginBottom:3,textAlign:'left'}}>{tbl.name}</div>
                  {tbl.cols.map(col=>(
                    <div key={col} style={{fontSize:10,fontFamily:MONO,color:MUTED,paddingLeft:10,lineHeight:'1.7',textAlign:'left'}}>— {col}</div>
                  ))}
                </div>
              ))}
            </div>

            {/* Prev / Next navigation */}
            <div style={{padding:'8px 10px',borderTop:`1px solid ${BORDER}`,display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
              {(() => {
                const idx  = PRACTICE_PROBLEMS.findIndex(p => p.id === selectedId);
                const prev = PRACTICE_PROBLEMS[idx - 1];
                const next = PRACTICE_PROBLEMS[idx + 1];
                return (<>
                  <button onClick={()=>prev&&selectProblem(prev.id)} disabled={!prev} className="btn-hover"
                    style={{padding:'4px 10px',background:'transparent',border:`1px solid ${prev?BORDER:'transparent'}`,borderRadius:2,color:prev?MUTED:BORDER,fontSize:11,fontFamily:SANS,cursor:prev?'pointer':'default'}}>&#8592; Prev</button>
                  <span style={{fontSize:10,color:MUTED,fontFamily:MONO}}>{idx+1}/{PRACTICE_PROBLEMS.length}</span>
                  <button onClick={()=>next&&selectProblem(next.id)} disabled={!next} className="btn-hover"
                    style={{padding:'4px 10px',background:'transparent',border:`1px solid ${next?BORDER:'transparent'}`,borderRadius:2,color:next?MUTED:BORDER,fontSize:11,fontFamily:SANS,cursor:next?'pointer':'default'}}>Next &#8594;</button>
                </>);
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { PracticeTab };
