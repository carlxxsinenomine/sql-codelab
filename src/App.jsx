import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { SQL_KW, SQL_FN } from "./domain/sql/keywords.js";
import { Database } from "./domain/sql/database.js";
import { lint } from "./domain/sql/linter.js";
import { COOKBOOK } from "./domain/content/cookbook.js";
import { PRACTICE_PROBLEMS } from "./domain/content/practiceProblems.js";
import { getChartConfig } from "./domain/results/chartConfig.js";
import { sortResultRows } from "./domain/results/sortRows.js";
import { detectRelationships, inferColType } from "./domain/schema/relationships.js";
import { COL_TYPES, COL_DEFAULTS, COL_INDEXES, needsLength, buildCreateTableSQL } from "./domain/tableBuilder.js";
import { highlight } from "./presentation/highlight.js";
import { MONO, SANS, BG, SURF, SURF2, BORDER, TEXT, MUTED, AMBER, GREEN, RED, BLUE, ACCENT, CHART_COLORS } from "./presentation/theme.js";

/* ══════════════════════════════════════════════════════════════
   PRACTICE TAB COMPONENT
══════════════════════════════════════════════════════════════ */
function PracticeTab({ activeDb, isMobile }) {
  const [selectedId, setSelectedId] = useState(PRACTICE_PROBLEMS[0].id);
  const [userSql, setUserSql] = useState('-- Write your SQL here\n\n');
  const [result, setResult]     = useState(null);
  const [execError, setExecError] = useState(null);
  const [checkResult, setCheckResult] = useState(null);
  const [showHint, setShowHint]       = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [completed, setCompleted] = useState(new Set());
  const [listOpen, setListOpen]   = useState(true);

  // Autocomplete state
  const [suggestions, setSuggestions] = useState([]);
  const [suggSel, setSuggSel]         = useState(0);
  const [suggAnchor, setSuggAnchor]   = useState(null);

  const taRef       = useRef(null);
  const hlRef       = useRef(null);
  const lnRef       = useRef(null);
  const suggListRef = useRef(null);

  const problem = PRACTICE_PROBLEMS.find(p => p.id === selectedId);

  // Reset when switching problems
  function selectProblem(id) {
    if (id === selectedId) return;
    setSelectedId(id);
    setUserSql('-- Write your SQL here\n\n');
    setResult(null);
    setExecError(null);
    setCheckResult(null);
    setShowHint(false);
    setShowSolution(false);
    setSuggestions([]);
    setSuggAnchor(null);
  }

  // Autocomplete pool — all keywords + table/col names from the DB
  const suggPool = useMemo(() => {
    const tables = activeDb?.tables || {};
    const kws  = [...SQL_KW].map(k => ({ label: k, kind: 'kw' }));
    const fns  = [...SQL_FN].map(f => ({ label: f, kind: 'fn' }));
    const tbls = Object.keys(tables).map(t => ({ label: t, kind: 'tbl' }));
    const seen = new Set();
    const cols = Object.values(tables).flatMap(t =>
      t.cols.filter(c => { if (seen.has(c)) return false; seen.add(c); return true; })
            .map(c => ({ label: c, kind: 'col' }))
    );
    return [...kws, ...fns, ...tbls, ...cols];
  }, [activeDb]);

  function computeSuggestions(ta) {
    const pos  = ta.selectionStart;
    const text = ta.value;
    let start  = pos;
    while (start > 0 && /\w/.test(text[start - 1])) start--;
    const word = text.slice(start, pos);
    if (word.length < 1) { setSuggestions([]); setSuggAnchor(null); return; }
    const wu = word.toUpperCase();
    const matches = suggPool
      .filter(s => s.label.toUpperCase().startsWith(wu) && s.label.toUpperCase() !== wu)
      .slice(0, 20);
    if (!matches.length) { setSuggestions([]); setSuggAnchor(null); return; }
    const before   = text.slice(0, start);
    const lineIdx  = text.slice(0, pos).split('\n').length - 1;
    const colInLine = before.split('\n')[before.split('\n').length - 1].length;
    const LINE_H   = 13 * 1.65;
    const CHAR_W   = 7.82;
    const PAD_TOP  = 12;
    const PAD_LEFT = 60;
    const top  = PAD_TOP + (lineIdx + 1) * LINE_H - (ta.scrollTop || 0);
    const left = PAD_LEFT + colInLine * CHAR_W;
    setSuggestions(matches);
    setSuggSel(0);
    setSuggAnchor({ top, left, wordStart: start, word });
  }

  function applySuggestion(label) {
    const ta = taRef.current;
    if (!ta || !suggAnchor) return;
    const cursorPos = ta.selectionStart;
    const before = userSql.slice(0, suggAnchor.wordStart);
    const after  = userSql.slice(cursorPos);
    const newSql = before + label + after;
    setUserSql(newSql);
    const newPos = suggAnchor.wordStart + label.length;
    requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = newPos; ta.focus(); });
    setSuggestions([]); setSuggAnchor(null);
  }

  const onScroll = useCallback(() => {
    if (hlRef.current && taRef.current) {
      hlRef.current.scrollTop = taRef.current.scrollTop;
      hlRef.current.scrollLeft = taRef.current.scrollLeft;
    }
    if (lnRef.current && taRef.current) {
      lnRef.current.scrollTop = taRef.current.scrollTop;
    }
  }, []);

  const runQuery = useCallback(() => {
    setSuggestions([]); setSuggAnchor(null);
    try {
      const res  = activeDb.run(userSql);
      const last = res[res.length - 1];
      setResult(last);
      setExecError(null);
      setCheckResult(null);
    } catch(e) {
      setExecError(e.message);
      setResult(null);
    }
  }, [activeDb, userSql]);

  const checkAnswer = () => {
    if (!result) { setCheckResult({ ok: false, msg: 'Run your query first before checking.' }); return; }
    const cr = problem.check(result.rows, result.cols);
    setCheckResult(cr);
    if (cr.ok) setCompleted(c => new Set([...c, selectedId]));
  };

  const onKeyDown = (e) => {
    // Suggestions navigation
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggSel(s => { const n = Math.min(s+1, suggestions.length-1); requestAnimationFrame(()=>{ suggListRef.current?.children[n]?.scrollIntoView({block:'nearest'}); }); return n; });
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggSel(s => { const n = Math.max(s-1, 0); requestAnimationFrame(()=>{ suggListRef.current?.children[n]?.scrollIntoView({block:'nearest'}); }); return n; });
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); setSuggestions([]); setSuggAnchor(null); return; }
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); applySuggestion(suggestions[suggSel].label); return; }
    }
    // Ctrl+Enter → run
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runQuery(); return; }
    // Tab → 2-space indent
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = taRef.current;
      const s = ta.selectionStart, en = ta.selectionEnd;
      const nv = userSql.slice(0, s) + '  ' + userSql.slice(en);
      setUserSql(nv);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 2; });
    }
    // Auto-indent on Enter
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const ta = taRef.current;
      const s = ta.selectionStart, en = ta.selectionEnd;
      const beforeCursor = userSql.slice(0, s);
      const lines = beforeCursor.split('\n');
      const currentLine = lines[lines.length - 1];
      const indentMatch = currentLine.match(/^(\s*)/);
      const currentIndent = indentMatch ? indentMatch[1] : '';
      let openCount = 0, closeCount = 0;
      for (const ch of currentLine) {
        if (['(','[','{'].includes(ch)) openCount++;
        if ([')',']','}'].includes(ch)) closeCount++;
      }
      const newIndent = currentIndent + (openCount > closeCount ? '  ' : '');
      const nv = userSql.slice(0, s) + '\n' + newIndent + userSql.slice(en);
      setUserSql(nv);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 1 + newIndent.length; });
    }
    // Smart bracket deletion
    const closingMap = { '(': ')', '[': ']', '{': '}' };
    const findMatchingClosing = (text, openPos, openBracket) => {
      const closeBracket = closingMap[openBracket];
      let depth = 1;
      for (let i = openPos + 1; i < text.length; i++) {
        if (text[i] === openBracket) depth++;
        if (text[i] === closeBracket) { depth--; if (depth === 0) return i; }
      }
      return -1;
    };
    if (e.key === 'Backspace') {
      const ta = taRef.current;
      const s = ta.selectionStart;
      const charBefore = userSql[s - 1];
      if (['(','[','{'].includes(charBefore)) {
        const matchingPos = findMatchingClosing(userSql, s - 1, charBefore);
        if (matchingPos !== -1) {
          e.preventDefault();
          const nv = userSql.slice(0, s - 1) + userSql.slice(s, matchingPos) + userSql.slice(matchingPos + 1);
          setUserSql(nv);
          requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s - 1; });
          return;
        }
      }
    }
    if (e.key === 'Delete') {
      const ta = taRef.current;
      const s = ta.selectionStart;
      const charAt = userSql[s];
      if (['(','[','{'].includes(charAt)) {
        const matchingPos = findMatchingClosing(userSql, s, charAt);
        if (matchingPos !== -1) {
          e.preventDefault();
          const nv = userSql.slice(0, s) + userSql.slice(s + 1, matchingPos) + userSql.slice(matchingPos + 1);
          setUserSql(nv);
          requestAnimationFrame(() => { taRef.current.selectionStart = taRef.current.selectionEnd = s; });
          return;
        }
      }
    }
    // Skip over matching closing bracket
    if ([')',']','}'].includes(e.key)) {
      const ta = taRef.current;
      const s = ta.selectionStart;
      if (userSql[s] === e.key) {
        e.preventDefault();
        requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 1; });
        return;
      }
    }
    // Auto-close brackets
    if (['(','[','{'].includes(e.key)) {
      e.preventDefault();
      const ta = taRef.current;
      const s = ta.selectionStart, en = ta.selectionEnd;
      const closing = closingMap[e.key];
      const selectedText = userSql.slice(s, en);
      const nv = userSql.slice(0, s) + e.key + selectedText + closing + userSql.slice(en);
      setUserSql(nv);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 1; });
    }
  };

  const diffColor = d => d === 'Hard' ? RED : d === 'Medium' ? AMBER : GREEN;

  const edS = {
    fontFamily: MONO, fontSize: '13px', lineHeight: '1.65',
    padding: '12px 16px 12px 60px', tabSize: 2,
    whiteSpace: 'pre-wrap', wordBreak: 'break-all',
    textAlign: 'left', letterSpacing: 'normal',
  };

  const highlighted = useMemo(() => highlight(userSql), [userSql]);
  const lineCount   = useMemo(() => userSql.split('\n').length, [userSql]);

  return (
    <div style={{display:'flex',flex:1,overflow:'hidden',flexDirection:isMobile?'column':'row'}}>

      {/* ── Problem List Sidebar ── */}
      {(!isMobile || listOpen) && (
        <aside style={{width:isMobile?'100%':220,maxHeight:isMobile?220:'none',borderRight:isMobile?'none':`1px solid ${BORDER}`,borderBottom:isMobile?`1px solid ${BORDER}`:'none',background:SURF,display:'flex',flexDirection:'column',overflow:'hidden',flexShrink:0}}>
          <div style={{padding:'0 12px',height:35,display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
            <span style={{fontSize:10,fontWeight:700,letterSpacing:'0.1em',color:MUTED,textTransform:'uppercase',fontFamily:SANS}}>
              Problems &nbsp;<span style={{color:GREEN}}>{completed.size}/{PRACTICE_PROBLEMS.length}</span>
            </span>
            {isMobile && <button onClick={()=>setListOpen(false)} style={{background:'transparent',border:'none',color:MUTED,cursor:'pointer',fontSize:13}}>✕</button>}
          </div>
          <div style={{overflowY:'auto',flex:1}}>
            {PRACTICE_PROBLEMS.map((p, i) => (
              <div key={p.id} onClick={()=>{ selectProblem(p.id); if(isMobile)setListOpen(false); }}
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
            <button onClick={()=>setListOpen(true)} className="btn-hover"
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
                <button onClick={()=>{ setUserSql('-- Write your SQL here\n\n'); setSuggestions([]); }} className="btn-hover"
                  style={{padding:'3px 9px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>Clear</button>
                <button onClick={runQuery} className="btn-hover"
                  style={{padding:'3px 12px',background:BLUE,color:'#fff',border:'none',borderRadius:2,fontWeight:600,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>&#9654; Run</button>
                <button onClick={checkAnswer} className="btn-hover"
                  style={{padding:'3px 12px',background:GREEN,color:'#111',border:'none',borderRadius:2,fontWeight:600,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>Check</button>
              </div>
            </div>

            {/* Code Editor area */}
            <div style={{flex:1,position:'relative',overflow:'hidden',minHeight:isMobile?110:0}}>
              {/* Line numbers */}
              <div ref={lnRef} style={{position:'absolute',left:0,top:0,bottom:0,width:44,background:BG,borderRight:`1px solid ${BORDER}22`,overflowY:'hidden',pointerEvents:'none',zIndex:2}}>
                <div style={{...edS,padding:'12px 8px 12px 0',color:'#4E4E4E',textAlign:'right',userSelect:'none',fontSize:'13px'}}>
                  {Array.from({length:lineCount},(_,i)=>`${i+1}\n`).join('')}
                </div>
              </div>
              {/* Highlight overlay */}
              <pre ref={hlRef} aria-hidden
                style={{...edS,position:'absolute',top:0,left:0,right:0,bottom:0,margin:0,overflow:'hidden',pointerEvents:'none',zIndex:1,color:TEXT,background:BG}}
                dangerouslySetInnerHTML={{__html:highlighted+'<br/>'}}/>
              {/* Textarea */}
              <textarea ref={taRef} value={userSql}
                onChange={e=>{ setUserSql(e.target.value); computeSuggestions(e.target); }}
                onScroll={onScroll}
                onKeyDown={onKeyDown}
                onBlur={()=>setTimeout(()=>{ setSuggestions([]); setSuggAnchor(null); }, 150)}
                spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off"
                style={{...edS,position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%',background:'transparent',color:'transparent',caretColor:TEXT,zIndex:3,overflowY:'auto',overflowX:'auto',resize:'none',outline:'none',border:'none'}}/>
              {/* Autocomplete dropdown */}
              {suggestions.length > 0 && suggAnchor && (
                <div style={{position:'absolute',top:suggAnchor.top,left:Math.min(suggAnchor.left, 'calc(100% - 220px)'),zIndex:20,
                  background:SURF2,border:`1px solid ${BORDER}`,borderRadius:2,overflow:'hidden',
                  boxShadow:'0 4px 16px rgba(0,0,0,0.5)',minWidth:180,maxWidth:260,pointerEvents:'all'}}>
                  <div style={{padding:'3px 8px',fontSize:10,color:MUTED,fontFamily:MONO,letterSpacing:'0.06em',borderBottom:`1px solid ${BORDER}`,background:SURF,whiteSpace:'nowrap'}}>
                    SUGGESTIONS &nbsp;<span style={{opacity:0.5}}>&#x2191;&#x2193; Tab Esc</span>
                  </div>
                  <div ref={suggListRef} style={{maxHeight:200,overflowY:'auto',overflowX:'hidden'}}>
                    {suggestions.map((s, i) => {
                      const kindColor = s.kind==='kw'?ACCENT:s.kind==='fn'?'#DCDCAA':s.kind==='tbl'?GREEN:'#9CDCFE';
                      const kindLabel = s.kind==='kw'?'kw':s.kind==='fn'?'fn':s.kind==='tbl'?'tbl':'col';
                      return (
                        <div key={i} onMouseDown={e2=>{e2.preventDefault(); applySuggestion(s.label);}}
                          style={{display:'flex',alignItems:'center',gap:6,padding:'4px 8px',cursor:'pointer',
                            background: i===suggSel ? `${ACCENT}22` : 'transparent',
                            borderLeft: `2px solid ${i===suggSel ? ACCENT : 'transparent'}`,
                            color: i===suggSel ? TEXT : MUTED}}>
                          <span style={{fontSize:9,fontFamily:MONO,fontWeight:700,color:kindColor,padding:'1px 4px',borderRadius:2,flexShrink:0,minWidth:24,textAlign:'center'}}>{kindLabel}</span>
                          <span style={{fontFamily:MONO,fontSize:12,flex:1,textAlign:'left'}}>
                            <span style={{color:ACCENT,fontWeight:700}}>{s.label.slice(0, suggAnchor.word.length)}</span>
                            {s.label.slice(suggAnchor.word.length)}
                          </span>
                          {i === suggSel && <span style={{fontSize:9,color:MUTED,flexShrink:0}}>Tab</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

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
              <button onClick={()=>setShowHint(h=>!h)} className="btn-hover"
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
              <button onClick={()=>setShowSolution(s=>!s)} className="btn-hover"
                style={{width:'100%',padding:'8px 14px',background:'transparent',border:'none',display:'flex',alignItems:'center',gap:8,cursor:'pointer',textAlign:'left'}}>
                <span style={{fontSize:12,color:MUTED}}>{showSolution?'▾':'▸'}</span>
                <span style={{fontSize:11,fontWeight:700,color:MUTED,fontFamily:SANS}}>Show Solution</span>
              </button>
              {showSolution && (
                <div style={{borderTop:`1px solid ${BORDER}22`}}>
                  <div style={{padding:'4px 8px',display:'flex',justifyContent:'flex-end'}}>
                    <button onClick={()=>setUserSql(problem.solutionSql)} className="btn-hover"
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

const TABLE_W = 230;
const HEADER_H = 38;
const COL_ROW_H = 26;
const TABLE_PAD_B = 8;

function ERDiagram({ schema, schemaVer }) {
  const tableNames = Object.keys(schema);
  const [positions, setPositions] = useState({});
  const [dragging, setDragging] = useState(null); // { tname, ox, oy }
  const containerRef = useRef(null);
  const relationships = useMemo(() => {
    void schemaVer;
    return detectRelationships(schema);
  }, [schema, schemaVer]);

  // Derive positions for current tables while preserving dragged positions
  const layout = useMemo(() => {
    void schemaVer;
    const names = Object.keys(schema);
    const cols = Math.max(2, Math.ceil(Math.sqrt(names.length)));
    const next = {};
    names.forEach((t, i) => {
      next[t] = positions[t] || { x: 60 + (i % cols) * 310, y: 60 + Math.floor(i / cols) * 320 };
    });
    return next;
  }, [schema, schemaVer, positions]);

  const onMouseDown = useCallback((e, tname) => {
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    setDragging({ tname, ox: e.clientX - rect.left - layout[tname].x, oy: e.clientY - rect.top - layout[tname].y });
  }, [layout]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = Math.max(0, e.clientX - rect.left - dragging.ox);
      const y = Math.max(0, e.clientY - rect.top - dragging.oy);
      setPositions(p => ({ ...p, [dragging.tname]: { x, y } }));
    };
    const onUp = () => setDragging(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [dragging]);

  function tblH(tname) { return HEADER_H + (schema[tname]?.cols.length || 0) * COL_ROW_H + TABLE_PAD_B; }

  function connPt(tname, colName, prefer) {
    const pos = layout[tname] || { x: 0, y: 0 };
    const tbl = schema[tname];
    if (!tbl) return { x: pos.x, y: pos.y };
    const colIdx = tbl.cols.indexOf(colName);
    const y = pos.y + HEADER_H + colIdx * COL_ROW_H + COL_ROW_H / 2;
    return { x: prefer === 'right' ? pos.x + TABLE_W : pos.x, y };
  }

  // Compute SVG canvas size
  const canvasW = Math.max(900, ...tableNames.map(t => (layout[t]?.x || 0) + TABLE_W + 80));
  const canvasH = Math.max(600, ...tableNames.map(t => (layout[t]?.y || 0) + tblH(t) + 80));

  const fkSet = new Set(relationships.map(r => `${r.fromTable}.${r.fromCol}`));
  const pkSet = new Set(tableNames.map(t => `${t}.id`));

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'auto', background: BG, cursor: dragging ? 'grabbing' : 'default' }}>
      {/* SVG connection layer */}
      <svg style={{ position: 'absolute', top: 0, left: 0, width: canvasW, height: canvasH, pointerEvents: 'none', zIndex: 0 }}>
        <defs>
          {relationships.map((rel, i) => (
            <marker key={i} id={`arrow-${i}`} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill={rel.color} opacity="0.9"/>
            </marker>
          ))}
        </defs>
        {relationships.map((rel, i) => {
          const fp = layout[rel.fromTable], tp = layout[rel.toTable];
          if (!fp || !tp) return null;
          // Decide side based on relative position
          const fromRight = fp.x + TABLE_W / 2 < tp.x + TABLE_W / 2;
          const from = connPt(rel.fromTable, rel.fromCol, fromRight ? 'right' : 'left');
          const to = connPt(rel.toTable, rel.toCol, fromRight ? 'left' : 'right');
          const bend = Math.min(120, Math.abs(from.x - to.x) * 0.5 + 40);
          const cp1x = from.x + (fromRight ? bend : -bend);
          const cp2x = to.x + (fromRight ? -bend : bend);
          return (
            <g key={i}>
              <path d={`M${from.x},${from.y} C${cp1x},${from.y} ${cp2x},${to.y} ${to.x},${to.y}`}
                stroke={rel.color} strokeWidth={2.5} fill="none" opacity={0.85} markerEnd={`url(#arrow-${i})`}/>
              {/* FK dot */}
              <circle cx={from.x} cy={from.y} r={5} fill={rel.color} opacity={0.9}/>
              {/* PK double ring */}
              <circle cx={to.x} cy={to.y} r={7} fill="none" stroke={rel.color} strokeWidth={2} opacity={0.8}/>
              <circle cx={to.x} cy={to.y} r={3.5} fill={rel.color} opacity={0.9}/>
            </g>
          );
        })}
      </svg>

      {/* Table boxes */}
      {tableNames.map(tname => {
        const tbl = schema[tname];
        const pos = layout[tname] || { x: 0, y: 0 };
        const relColors = {};
        relationships.filter(r => r.fromTable === tname).forEach(r => { relColors[r.fromCol] = r.color; });
        const isDragging = dragging?.tname === tname;

        return (
          <div key={tname + schemaVer} style={{
            position: 'absolute', left: pos.x, top: pos.y, width: TABLE_W, zIndex: isDragging ? 100 : 1,
            borderRadius: 4, overflow: 'hidden', border: `1px solid ${isDragging ? ACCENT : BORDER}`,
            boxShadow: isDragging ? `0 8px 24px rgba(0,0,0,0.6)` : '0 2px 8px rgba(0,0,0,0.4)',
            transition: isDragging ? 'none' : 'box-shadow 0.2s',
          }}>
            {/* Header */}
            <div onMouseDown={e => onMouseDown(e, tname)}
              style={{ background: '#37373D', padding: '0 12px', height: HEADER_H, display: 'flex', alignItems: 'center', gap: 8, cursor: 'grab', userSelect: 'none', borderBottom: `1px solid ${BORDER}` }}>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" style={{flexShrink:0}}>
                <rect x="1" y="2" width="14" height="12" rx="1" stroke={ACCENT} strokeWidth="1.4" fill="none"/>
                <line x1="1" y1="6" x2="15" y2="6" stroke={ACCENT} strokeWidth="1"/>
                <line x1="5" y1="2" x2="5" y2="14" stroke={ACCENT} strokeWidth="1"/>
              </svg>
              <span style={{ fontSize: 12, fontWeight: 600, color: TEXT, fontFamily: MONO }}>{tname}</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, color: MUTED, fontFamily: MONO }}>{tbl.rows.length} rows</span>
            </div>
            {/* Column rows */}
            {tbl.cols.map((col, ci) => {
              const isFK = fkSet.has(`${tname}.${col}`);
              const isPK = pkSet.has(`${tname}.${col}`);
              const colColor = isPK ? AMBER : isFK ? (relColors[col] || '#3B82F6') : '#7D8590';
              const colType = inferColType(tbl, col, ci);
              return (
                <div key={col} style={{
                  display: 'flex', alignItems: 'center', gap: 7, padding: `0 10px`,
                  height: COL_ROW_H, background: ci % 2 === 0 ? SURF : SURF2,
                  borderTop: `1px solid ${BORDER}`,
                }}>
                  <span style={{ fontSize: 9, color: colColor, lineHeight: 1, flexShrink: 0, fontFamily: MONO, fontWeight: 700, minWidth: 16 }}>
                    {isPK ? 'PK' : isFK ? 'FK' : ''}
                  </span>
                  <span style={{ fontSize: 11, fontFamily: MONO, color: isPK ? ACCENT : isFK ? (relColors[col] || ACCENT) : TEXT, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left' }}>{col}</span>
                  <span style={{ fontSize: 10, fontFamily: MONO, color: MUTED, flexShrink: 0, textAlign: 'right' }}>{colType}</span>
                </div>
              );
            })}
            <div style={{ height: TABLE_PAD_B, background: SURF }}/>
          </div>
        );
      })}

      {/* Legend */}
      <div style={{ position: 'fixed', bottom: 32, right: 24, background: SURF2, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '10px 14px', zIndex: 200, minWidth: 160 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, fontFamily: SANS }}>Legend</div>
        {[{ label: 'Primary Key', color: ACCENT, tag: 'PK' }, { label: 'Foreign Key', color: AMBER, tag: 'FK' }, { label: 'Column', color: MUTED, tag: '' }].map(l => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
            <span style={{ fontSize: 9, fontFamily: MONO, fontWeight: 700, color: l.color, minWidth: 18 }}>{l.tag}</span>
            <span style={{ fontSize: 11, fontFamily: MONO, color: l.color }}>{l.label}</span>
          </div>
        ))}
        <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 8, paddingTop: 8 }}>
          {relationships.map((rel, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{ width: 18, height: 2, background: rel.color, borderRadius: 1, flexShrink: 0 }}/>
              <span style={{ fontSize: 10, fontFamily: MONO, color: TEXT }}>{rel.fromTable}.{rel.fromCol} → {rel.toTable}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 6, fontSize: 10, color: MUTED, fontFamily: SANS }}>Drag tables to reposition</div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   FOLDER / WORKSPACE SYSTEM
══════════════════════════════════════════════════════════════ */
let folderIdCounter = 1;
function makeFolder(name, seeded = false) {
  const db = new Database();
  if (!seeded) db.tables = {};
  return { id: folderIdCounter++, name, db, expanded: true };
}

/* ══════════════════════════════════════════════════════════════
   TABLE BUILDER COMPONENT
══════════════════════════════════════════════════════════════ */
function makeCol() {
  return { id: Date.now()+Math.random(), name:'', type:'VARCHAR', length:'255', defaultVal:'None', nullable:true, index:'---', autoInc:false, comment:'' };
}

function TableBuilder({ onRunSQL, onSendToEditor }) {
  const [tableName, setTableName] = useState('new_table');
  const [cols, setCols] = useState([makeCol(), makeCol(), makeCol()]);
  const [ifNotExists, setIfNotExists] = useState(true);
  const [customDefaults, setCustomDefaults] = useState({});
  const [previewOpen, setPreviewOpen] = useState(true);

  function updateCol(id, patch) {
    setCols(cs => cs.map(c => c.id === id ? {...c,...patch} : c));
  }
  function addCol() { setCols(cs => [...cs, makeCol()]); }
  function removeCol(id) { setCols(cs => cs.filter(c => c.id !== id)); }
  function moveCol(id, dir) {
    setCols(cs => {
      const i = cs.findIndex(c => c.id === id);
      const j = i + dir;
      if (j < 0 || j >= cs.length) return cs;
      const next = [...cs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  const generatedSQL = buildCreateTableSQL({ tableName, ifNotExists, cols, customDefaults });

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
          <button onClick={()=>setPreviewOpen(p=>!p)} className="btn-hover"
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
                        <input value={customDefaults[col.id]||''} onChange={e=>setCustomDefaults(d=>({...d,[col.id]:e.target.value}))}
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
              <button onClick={()=>navigator.clipboard?.writeText(generatedSQL)} className="btn-hover"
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


const DEFAULT_SQL = `-- SQL Codelab · Tables: employees, departments, products, orders
-- Press Run or Ctrl+Enter to execute

SELECT
  e.name,
  d.name AS department,
  e.salary
FROM employees e
JOIN departments d ON e.department_id = d.id
WHERE e.salary > 80000
ORDER BY e.salary DESC;`;

let editorCounter = 1;
function makeEditor(sql = DEFAULT_SQL) {
  return { id: Date.now() + Math.random(), name: `Query ${editorCounter++}`, sql, results: null, execErr: null, lintErrors: [] };
}

export default function SQLCodelab() {
  const [tab, setTab] = useState('editor');
  // ── Multi-editor tabs ──
  const [editors, setEditors] = useState(() => [makeEditor()]);
  const [activeId, setActiveId] = useState(() => editors[0]?.id);
  const [renamingId, setRenamingId] = useState(null);
  const [renameVal, setRenameVal] = useState('');

  const [resultView, setResultView] = useState('table');
  const [cookCat, setCookCat] = useState('basics');
  const [cookSidebarOpen, setCookSidebarOpen] = useState(true);

  // ── Mobile detection ──
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [schemaVer, setSchemaVer] = useState(0);
  const [expandedTbls, setExpandedTbls] = useState(new Set(['employees','departments']));
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [copiedSnippet, setCopiedSnippet] = useState(null);

  // ── Autocomplete ──
  const [suggestions, setSuggestions] = useState([]);
  const [suggSel, setSuggSel] = useState(0);
  const [suggAnchor, setSuggAnchor] = useState(null);

  // ── Sidebar ──
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(210);
  const sidebarDrag = useRef(null);

  // ── Results panel ──
  const [resultsOpen, setResultsOpen] = useState(true);
  const [resultsHeight, setResultsHeight] = useState(42); // percent
  const resultsDrag = useRef(null);

  // ── Folder / Workspace system ──
  const [folders, setFolders] = useState(() => [makeFolder('Default DB', true)]);
  const [activeFolderId, setActiveFolderId] = useState(() => folders[0].id);
  const [folderVer, setFolderVer] = useState(0);
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [folderRenameVal, setFolderRenameVal] = useState('');
  const [expandedFolderIds, setExpandedFolderIds] = useState(() => new Set([folders[0].id]));
  const taRef = useRef(null);
  const hlRef = useRef(null);
  const lnRef = useRef(null);
  const suggListRef = useRef(null);

  // ── Active folder / db ──
  const activeFolder = folders.find(f => f.id === activeFolderId) || folders[0];
  const activeDb = activeFolder?.db;
  const schema = activeDb?.tables || {};

  // Active editor shorthand
  const activeEditor = editors.find(e => e.id === activeId) || editors[0];
  const sql = activeEditor?.sql || '';

  const updateActive = useCallback((patch) => {
    setEditors(eds => eds.map(e => e.id === activeId ? { ...e, ...patch } : e));
  }, [activeId]);
  const setSQL = useCallback((v) => updateActive({ sql: v }), [updateActive]);

  // ── Sidebar resize ──
  const startSidebarDrag = useCallback((e) => {
    e.preventDefault();
    sidebarDrag.current = { startX: e.clientX, startW: sidebarWidth };
    const onMove = (ev) => {
      const delta = ev.clientX - sidebarDrag.current.startX;
      setSidebarWidth(Math.max(140, Math.min(400, sidebarDrag.current.startW + delta)));
    };
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [sidebarWidth]);

  // ── Results resize ──
  const startResultsDrag = useCallback((e) => {
    e.preventDefault();
    const container = e.currentTarget.closest('[data-editor-container]');
    if (!container) return;
    const totalH = container.getBoundingClientRect().height;
    resultsDrag.current = { startY: e.clientY, startPct: resultsHeight, totalH };
    const onMove = (ev) => {
      const delta = ev.clientY - resultsDrag.current.startY;
      const deltaPct = (delta / resultsDrag.current.totalH) * 100;
      setResultsHeight(Math.max(15, Math.min(75, resultsDrag.current.startPct - deltaPct)));
    };
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [resultsHeight]);

  const onScroll = useCallback(() => {
    if(hlRef.current&&taRef.current){hlRef.current.scrollTop=taRef.current.scrollTop;hlRef.current.scrollLeft=taRef.current.scrollLeft;}
    if(lnRef.current&&taRef.current){lnRef.current.scrollTop=taRef.current.scrollTop;}
  }, []);

  useEffect(() => {
    const t=setTimeout(()=>{try{updateActive({lintErrors:lint(sql)});}catch{updateActive({lintErrors:[]});}},400);
    return()=>clearTimeout(t);
  }, [sql, updateActive]);

  const highlighted = highlight(sql);
  const lineCount = sql.split('\n').length;
  const lintErrors = activeEditor?.lintErrors || [];

  const run = () => {
    setSortCol(null);
    if (!activeDb) return;
    try{const res=activeDb.run(sql);updateActive({results:res,execErr:null});setSchemaVer(v=>v+1);}
    catch(e){updateActive({execErr:e.message,results:null});}
  };

  useEffect(() => {
    const h=(e)=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run();}};
    window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h);
  }, [run]);

  // ── Autocomplete pool ──
  const tables = activeDb?.tables || {};
  const kws = [...SQL_KW].map(k => ({ label: k, kind: 'kw' }));
  const fns = [...SQL_FN].map(f => ({ label: f, kind: 'fn' }));
  const tbls = Object.keys(tables).map(t => ({ label: t, kind: 'tbl' }));
  const seenCols = new Set();
  const cols = Object.values(tables).flatMap(t =>
    t.cols.filter(c => { if (seenCols.has(c)) return false; seenCols.add(c); return true; })
          .map(c => ({ label: c, kind: 'col' }))
  );
  const suggPool = [...kws, ...fns, ...tbls, ...cols];

  function computeSuggestions(ta) {
    const pos = ta.selectionStart;
    const text = ta.value;
    // Find the word ending at cursor
    let start = pos;
    while (start > 0 && /\w/.test(text[start - 1])) start--;
    const word = text.slice(start, pos);
    if (word.length < 1) { setSuggestions([]); setSuggAnchor(null); return; }
    const wu = word.toUpperCase();
    const matches = suggPool
      .filter(s => s.label.toUpperCase().startsWith(wu) && s.label.toUpperCase() !== wu)
      .slice(0, 20);
    if (matches.length === 0) { setSuggestions([]); setSuggAnchor(null); return; }
    // Calculate pixel position of caret inside the editor
    const before = text.slice(0, start);
    const lines = before.split('\n');
    const lineIdx = text.slice(0, pos).split('\n').length - 1;
    const colInLine = lines[lines.length - 1].length;
    const LINE_H = 13 * 1.65;
    const CHAR_W = 7.82;
    const PAD_TOP = 12;
    const PAD_LEFT = 60;
    const top = PAD_TOP + (lineIdx + 1) * LINE_H - (ta.scrollTop || 0);
    const left = PAD_LEFT + colInLine * CHAR_W;
    setSuggestions(matches);
    setSuggSel(0);
    setSuggAnchor({ top, left, wordStart: start, word });
  }

  function applySuggestion(label) {
    const ta = taRef.current;
    if (!ta || !suggAnchor) return;
    const cursorPos = ta.selectionStart;
    const before = sql.slice(0, suggAnchor.wordStart);
    const after = sql.slice(cursorPos);
    const newSql = before + label + after;
    setSQL(newSql);
    const newPos = suggAnchor.wordStart + label.length;
    requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = newPos; ta.focus(); });
    setSuggestions([]); setSuggAnchor(null);
  }

  const onKeyDown = (e) => {
    // Handle open suggestion list
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggSel(s => {
          const next = Math.min(s + 1, suggestions.length - 1);
          requestAnimationFrame(() => { suggListRef.current?.children[next]?.scrollIntoView({ block: 'nearest' }); });
          return next;
        });
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggSel(s => {
          const next = Math.max(s - 1, 0);
          requestAnimationFrame(() => { suggListRef.current?.children[next]?.scrollIntoView({ block: 'nearest' }); });
          return next;
        });
        return;
      }
      if (e.key === 'Escape')    { e.preventDefault(); setSuggestions([]); setSuggAnchor(null); return; }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        applySuggestion(suggestions[suggSel].label);
        return;
      }
    }
    // Default Tab = 2-space indent
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = taRef.current;
      const s = ta.selectionStart, en = ta.selectionEnd;
      const nv = sql.slice(0, s) + '  ' + sql.slice(en);
      setSQL(nv);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 2; });
    }
    // Auto-indentation on Enter (skip if Ctrl/Meta held — that's the Run shortcut)
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const ta = taRef.current;
      const s = ta.selectionStart, en = ta.selectionEnd;
      // Get the current line
      const beforeCursor = sql.slice(0, s);
      const lines = beforeCursor.split('\n');
      const currentLine = lines[lines.length - 1];
      // Calculate indentation of current line
      const indentMatch = currentLine.match(/^(\s*)/);
      const currentIndent = indentMatch ? indentMatch[1] : '';
      // Check if current line has unmatched opening brackets
      let openCount = 0, closeCount = 0;
      for (const ch of currentLine) {
        if (['(', '[', '{'].includes(ch)) openCount++;
        if ([')', ']', '}'].includes(ch)) closeCount++;
      }
      const extraIndent = openCount > closeCount ? '  ' : '';
      const newIndent = currentIndent + extraIndent;
      const nv = sql.slice(0, s) + '\n' + newIndent + sql.slice(en);
      setSQL(nv);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 1 + newIndent.length; });
    }
    // Smart bracket deletion: delete matching closing bracket when opening bracket is deleted
    const closingMap = { '(': ')', '[': ']', '{': '}' };
    // Helper to find matching closing bracket
    const findMatchingClosing = (text, openPos, openBracket) => {
      const closeBracket = closingMap[openBracket];
      let depth = 1;
      for (let i = openPos + 1; i < text.length; i++) {
        if (text[i] === openBracket) depth++;
        if (text[i] === closeBracket) {
          depth--;
          if (depth === 0) return i;
        }
      }
      return -1;
    };
    // Backspace: delete opening bracket and matching closing bracket
    if (e.key === 'Backspace') {
      const ta = taRef.current;
      const s = ta.selectionStart;
      const charBeforeCursor = sql[s - 1];
      if (['(', '[', '{'].includes(charBeforeCursor)) {
        const matchingPos = findMatchingClosing(sql, s - 1, charBeforeCursor);
        if (matchingPos !== -1) {
          e.preventDefault();
          const nv = sql.slice(0, s - 1) + sql.slice(s, matchingPos) + sql.slice(matchingPos + 1);
          setSQL(nv);
          requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s - 1; });
          return;
        }
      }
    }
    // Delete: delete opening bracket and matching closing bracket
    if (e.key === 'Delete') {
      const ta = taRef.current;
      const s = ta.selectionStart;
      const charAtCursor = sql[s];
      if (['(', '[', '{'].includes(charAtCursor)) {
        const matchingPos = findMatchingClosing(sql, s, charAtCursor);
        if (matchingPos !== -1) {
          e.preventDefault();
          const nv = sql.slice(0, s) + sql.slice(s + 1, matchingPos) + sql.slice(matchingPos + 1);
          setSQL(nv);
          requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s; });
          return;
        }
      }
    }
    // Smart bracket handling: exit if cursor is before matching closing bracket
    if ([')' , ']', '}'].includes(e.key)) {
      const ta = taRef.current;
      const s = ta.selectionStart;
      // If next char is the closing bracket we're typing, skip insertion and move cursor forward
      if (sql[s] === e.key) {
        e.preventDefault();
        requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 1; });
        return;
      }
    }
    // Auto-close brackets (opening brackets)
    if (['(', '[', '{'].includes(e.key)) {
      e.preventDefault();
      const ta = taRef.current;
      const s = ta.selectionStart, en = ta.selectionEnd;
      const closing = closingMap[e.key];
      const selectedText = sql.slice(s, en);
      const nv = sql.slice(0, s) + e.key + selectedText + closing + sql.slice(en);
      setSQL(nv);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + e.key.length; });
    }
  };

  // ── Multi-editor management ──
  function addEditor() {
    const ed = makeEditor('-- New query\nSELECT * FROM employees LIMIT 5;');
    setEditors(eds => [...eds, ed]);
    setActiveId(ed.id);
  }
  function closeEditor(id, e) {
    e.stopPropagation();
    setEditors(eds => {
      const next = eds.filter(e => e.id !== id);
      if (next.length === 0) {
        const fresh = makeEditor();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) setActiveId(next[next.length - 1].id);
      return next;
    });
  }
  function startRename(ed, e) {
    e.stopPropagation(); e.preventDefault();
    setRenamingId(ed.id); setRenameVal(ed.name);
  }
  function commitRename() {
    if (renameVal.trim()) updateActive({ name: renameVal.trim() });
    setRenamingId(null);
  }

  // ── Export ──
  function exportSQL() {
    const blob = new Blob([sql], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${activeEditor?.name || 'query'}.sql`;
    a.click(); URL.revokeObjectURL(url);
  }

  const results = activeEditor?.results;
  const execErr = activeEditor?.execErr;

  // ── Folder management ──
  function addFolder() {
    const f = makeFolder(`Database ${folders.length + 1}`, false);
    setFolders(prev => [...prev, f]);
    setActiveFolderId(f.id);
    setExpandedFolderIds(s => new Set([...s, f.id]));
    setFolderVer(v => v + 1);
    setSchemaVer(v => v + 1);
  }
  function deleteFolder(id, e) {
    e?.stopPropagation();
    if (folders.length <= 1) return;
    const remaining = folders.filter(f => f.id !== id);
    setFolders(remaining);
    if (activeFolderId === id) {
      const next = remaining[0];
      setActiveFolderId(next.id);
    }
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
      const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n;
    });
  }
  function startFolderRename(f, e) {
    e?.stopPropagation(); e?.preventDefault();
    setRenamingFolderId(f.id); setFolderRenameVal(f.name);
  }
  function commitFolderRename() {
    if (folderRenameVal.trim()) {
      setFolders(prev => prev.map(f =>
        f.id === renamingFolderId ? { ...f, name: folderRenameVal.trim() } : f
      ));
      setFolderVer(v => v + 1);
    }
    setRenamingFolderId(null);
  }
  const displayResult = results?.filter(r=>r.kind==='rows').at(-1);
  const messages = results?.filter(r=>r.kind==='msg');

  const sortedResult = sortResultRows(displayResult, sortCol, sortDir);

  const chartConfig = sortedResult ? getChartConfig(sortedResult.cols, sortedResult.rows) : null;

  const edS = {fontFamily:MONO,fontSize:'13px',lineHeight:'1.65',padding:'12px 16px 12px 60px',tabSize:2,whiteSpace:'pre-wrap',wordBreak:'break-all',textAlign:'left', letterSpacing:'normal'};

  function copySnippet(sql, id) {
    navigator.clipboard.writeText(sql).catch(()=>{});
    setCopiedSnippet(id);setTimeout(()=>setCopiedSnippet(null),1500);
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

      {/* ── HEADER / TITLE BAR ── */}
      <header style={{display:'flex',alignItems:'center',height:35,borderBottom:`1px solid ${BORDER}`,background:'#323233',flexShrink:0}}>
        <div style={{display:'flex',alignItems:'center',gap:8,padding:'0 16px',height:'100%',borderRight:`1px solid ${BORDER}`,flexShrink:0}}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <rect x="1" y="2" width="6" height="12" rx="1" fill={ACCENT} opacity="0.9"/>
            <rect x="9" y="2" width="6" height="5" rx="1" fill={ACCENT} opacity="0.55"/>
            <rect x="9" y="9" width="6" height="5" rx="1" fill={AMBER} opacity="0.9"/>
          </svg>
          <span style={{fontFamily:MONO,fontSize:12,fontWeight:600,color:TEXT}}>SQL Codelab</span>
        </div>
        <div style={{display:'flex',height:'100%'}}>
          {[{id:'editor',label:'Editor'},{id:'tablebuilder',label:'Table Builder'},{id:'cookbook',label:'Cookbook'},{id:'erdiagram',label:'ER Diagram'},{id:'practice',label:'Practice'}].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} className="btn-hover" style={{
              padding:'0 16px', border:'none', height:'100%',
              background: tab===t.id ? BG : 'transparent',
              color: tab===t.id ? TEXT : MUTED,
              fontFamily:SANS, fontSize:12, fontWeight:400, cursor:'pointer',
              borderRight:`1px solid ${BORDER}`,
              borderTop: tab===t.id ? `1px solid ${ACCENT}` : '1px solid transparent',
              position:'relative', top: tab===t.id ? 0 : 0,
            }}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={{marginLeft:'auto',display:'flex',gap:8,alignItems:'center',paddingRight:14}}>
          {lintErrors.length>0&&<span style={{fontSize:11,color:RED,fontFamily:MONO}}>⚠ {lintErrors.length} problem{lintErrors.length>1?'s':''}</span>}
        </div>
      </header>

      {tab==='editor' ? (
        /* ── EDITOR TAB ── */
        <div style={{display:'flex',flex:1,overflow:'hidden'}}>

          {/* Sidebar */}
          {sidebarOpen && (
            <aside style={{width:sidebarWidth,borderRight:`1px solid ${BORDER}`,background:SURF,display:'flex',flexDirection:'column',overflow:'hidden',flexShrink:0}}>

              {/* Explorer header */}
              <div style={{padding:'0 8px 0 12px',height:35,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0,borderBottom:`1px solid ${BORDER}`}}>
                <span style={{fontSize:11,fontWeight:700,letterSpacing:'0.08em',color:MUTED,textTransform:'uppercase',userSelect:'none',fontFamily:SANS}}>Explorer</span>
                <div style={{display:'flex',gap:2}}>
                  <button title="New Database" onClick={addFolder} className="btn-hover"
                    style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:17,lineHeight:'1',padding:'2px 4px',borderRadius:3}}>+</button>
                  <button onClick={()=>setSidebarOpen(false)} title="Close Explorer" className="btn-hover"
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
                  const folderTables = Object.entries(folder.db?.tables || {});
                  return (
                    <div key={folder.id + '-' + folderVer}>
                      <div className="folder-row" onClick={() => openFolder(folder.id)}
                        style={{display:'flex',alignItems:'center',gap:0,padding:'3px 6px 3px 14px',cursor:'pointer',userSelect:'none',
                          borderLeft:`2px solid ${isActive ? ACCENT : 'transparent'}`,
                          background: isActive ? `${ACCENT}15` : 'transparent',
                          position:'relative'}}>
                        <span onClick={e=>toggleFolderExpand(folder.id,e)}
                          style={{fontSize:10,color:MUTED,width:14,flexShrink:0,display:'inline-block',
                            transform:isExpanded?'rotate(90deg)':'none',textAlign:'center',transition:'transform 0.1s'}}>›</span>
                        {/* Folder icon — simple SVG, no Fragment */}
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{flexShrink:0,marginRight:5}}>
                          <path d="M1 4a1 1 0 011-1h4.5l1.5 1.5H14a1 1 0 011 1v6a1 1 0 01-1 1H2a1 1 0 01-1-1V4z"
                            fill={isActive || isExpanded ? ACCENT : MUTED} opacity={isActive || isExpanded ? '0.7' : '0.45'}/>
                        </svg>
                        {renamingFolderId === folder.id ? (
                          <input autoFocus value={folderRenameVal}
                            onChange={e=>setFolderRenameVal(e.target.value)}
                            onBlur={commitFolderRename}
                            onKeyDown={e=>{if(e.key==='Enter')commitFolderRename();if(e.key==='Escape')setRenamingFolderId(null);}}
                            onClick={e=>e.stopPropagation()}
                            style={{flex:1,background:SURF2,border:`1px solid ${ACCENT}`,borderRadius:2,color:TEXT,fontFamily:MONO,fontSize:11,padding:'1px 4px',outline:'none'}}/>
                        ) : (
                          <span onDoubleClick={e=>startFolderRename(folder,e)}
                            style={{flex:1,fontSize:12,fontFamily:MONO,color:isActive?TEXT:MUTED,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontWeight:isActive?600:400}}>
                            {folder.name}
                          </span>
                        )}
                        <div className="folder-actions" style={{display:'flex',gap:2,opacity:0,transition:'opacity 0.1s',flexShrink:0,marginLeft:2}}>
                          <button title="Rename" onClick={e=>startFolderRename(folder,e)} className="btn-hover"
                            style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:12,padding:'0 3px',lineHeight:1}}>✎</button>
                          {folders.length > 1 && (
                            <button title="Delete" onClick={e=>deleteFolder(folder.id,e)} className="btn-hover"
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
                                onClick={()=>setExpandedTbls(s=>{const n=new Set(s);n.has(tname)?n.delete(tname):n.add(tname);return n;})}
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
                <button onClick={()=>{activeDb?.seed();setSchemaVer(v=>v+1);updateActive({results:null,execErr:null});}} className="btn-hover"
                  style={{width:'100%',padding:'5px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
                  Reset Active DB
                </button>
              </div>
            </aside>
          )}

          {/* Sidebar resize handle */}
          {sidebarOpen && (
            <div className="resize-handle-x" onMouseDown={startSidebarDrag} style={{borderRight:`1px solid ${BORDER}`}}/>
          )}

          {/* Main Editor + Results */}
          <div data-editor-container style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

            {/* Editor Tabs + Toolbar */}
            <div style={{display:'flex',flexDirection:'column',background:SURF,borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
              {/* Tab bar */}
              <div style={{display:'flex',alignItems:'stretch',overflowX:'auto',borderBottom:`1px solid ${BORDER}`,height:35,background:SURF}}>
                {!sidebarOpen && (
                  <button onClick={()=>setSidebarOpen(true)} title="Show Explorer" className="btn-hover"
                    style={{padding:'0 12px',background:'none',border:'none',borderRight:`1px solid ${BORDER}`,color:MUTED,cursor:'pointer',fontSize:15,flexShrink:0}}>
                    ☰
                  </button>
                )}
                {editors.map(ed=>(
                  <div key={ed.id} className="editor-tab" onClick={()=>setActiveId(ed.id)}
                    style={{display:'flex',alignItems:'center',gap:6,padding:'0 12px',cursor:'pointer',
                      borderRight:`1px solid ${BORDER}`,flexShrink:0,
                      background: ed.id===activeId ? BG : SURF,
                      borderTop: ed.id===activeId ? `1px solid ${ACCENT}` : '1px solid transparent',
                      minWidth:100, maxWidth:180}}>
                    {renamingId===ed.id ? (
                      <input autoFocus value={renameVal} onChange={e=>setRenameVal(e.target.value)}
                        onBlur={commitRename} onKeyDown={e=>{if(e.key==='Enter')commitRename();if(e.key==='Escape')setRenamingId(null);}}
                        onClick={e=>e.stopPropagation()}
                        style={{background:'transparent',border:'none',outline:'none',color:TEXT,fontFamily:MONO,fontSize:12,width:'100%'}}/>
                    ) : (
                      <span onDoubleClick={e=>startRename(ed,e)} style={{fontSize:12,fontFamily:MONO,color:ed.id===activeId?TEXT:MUTED,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1}}>
                        {ed.name}
                      </span>
                    )}
                    <button onClick={e=>closeEditor(ed.id,e)} className="btn-hover"
                      style={{background:'none',border:'none',color:MUTED,cursor:'pointer',fontSize:12,lineHeight:1,padding:'0 1px',flexShrink:0,opacity:ed.id===activeId?0.7:0.3}}>✕</button>
                  </div>
                ))}
                <button onClick={addEditor} title="New tab" className="btn-hover"
                  style={{padding:'0 12px',background:'none',border:'none',borderRight:`1px solid ${BORDER}`,color:MUTED,cursor:'pointer',fontSize:18,flexShrink:0}}>+</button>
              </div>
              {/* Toolbar */}
              <div style={{display:'flex',alignItems:'center',gap:6,padding:'5px 12px'}}>
                <button onClick={run} className="btn-hover" style={{display:'flex',alignItems:'center',gap:5,padding:'4px 12px',background:BLUE,color:'#fff',border:'none',borderRadius:2,fontWeight:600,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
                  ▶ Run
                </button>
                <button onClick={()=>setSQL(DEFAULT_SQL)} className="btn-hover" style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
                  Reset
                </button>
                <button onClick={()=>setSQL('')} className="btn-hover" style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
                  Clear
                </button>
                <button onClick={exportSQL} className="btn-hover"
                  style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:12,fontFamily:SANS,cursor:'pointer'}}>
                  Export .sql
                </button>
                <div style={{marginLeft:'auto',fontSize:11,color:MUTED,fontFamily:MONO}}>Ctrl+Enter to run</div>
              </div>
            </div>

            {/* Code Editor (flex height = 100% - resultsHeight if open, else 100%) */}
            <div style={{flex: resultsOpen ? `0 0 ${100 - resultsHeight}%` : '1', position:'relative',overflow:'hidden',borderBottom: resultsOpen ? `1px solid ${BORDER}` : 'none'}}>
              {/* Line numbers */}
              <div ref={lnRef} style={{position:'absolute',left:0,top:0,bottom:0,width:44,background:BG,borderRight:`1px solid ${BORDER}22`,overflowY:'hidden',pointerEvents:'none',zIndex:2}}>
                <div style={{...edS,padding:'12px 8px 12px 0',color:'#4E4E4E',textAlign:'right',userSelect:'none',fontSize:'13px'}}>
                  {Array.from({length:lineCount},(_,i)=>`${i+1}\n`).join('')}
                </div>
              </div>
              {/* Highlight overlay */}
              <pre ref={hlRef} aria-hidden style={{...edS,position:'absolute',top:0,left:0,right:0,bottom:0,margin:0,overflow:'hidden',pointerEvents:'none',zIndex:1,color:TEXT}} dangerouslySetInnerHTML={{__html:highlighted+'<br/>'}}/>
              {/* Textarea */}
              <textarea ref={taRef} value={sql} onChange={e=>{ setSQL(e.target.value); computeSuggestions(e.target); }} onScroll={onScroll} onKeyDown={onKeyDown}
                onBlur={()=>setTimeout(()=>{ setSuggestions([]); setSuggAnchor(null); }, 150)}
                spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off"
                style={{...edS,position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%',background:'transparent',color:'transparent',caretColor:TEXT,zIndex:3,overflowY:'auto',overflowX:'auto'}}/>
              {/* Autocomplete dropdown */}
              {suggestions.length > 0 && suggAnchor && (
                <div style={{position:'absolute',top:suggAnchor.top,left:Math.min(suggAnchor.left, 'calc(100% - 220px)'),zIndex:20,
                  background:SURF2,border:`1px solid ${BORDER}`,borderRadius:2,overflow:'hidden',
                  boxShadow:'0 4px 16px rgba(0,0,0,0.5)',minWidth:180,maxWidth:260,pointerEvents:'all'}}>
                  <div style={{padding:'3px 8px',fontSize:10,color:MUTED,fontFamily:MONO,letterSpacing:'0.06em',borderBottom:`1px solid ${BORDER}`,background:SURF,whiteSpace:'nowrap'}}>
                    SUGGESTIONS &nbsp;<span style={{opacity:0.5}}>↑↓ Tab Esc</span>
                  </div>
                  <div ref={suggListRef} style={{maxHeight:200,overflowY:'auto',overflowX:'hidden'}}>
                  {suggestions.map((s, i) => {
                    const kindColor = s.kind==='kw'?ACCENT:s.kind==='fn'?'#DCDCAA':s.kind==='tbl'?GREEN:'#9CDCFE';
                    const kindLabel = s.kind==='kw'?'kw':s.kind==='fn'?'fn':s.kind==='tbl'?'tbl':'col';
                    return (
                      <div key={i} onMouseDown={e=>{e.preventDefault(); applySuggestion(s.label);}}
                        style={{display:'flex',alignItems:'center',gap:6,padding:'4px 8px',cursor:'pointer',
                          background: i===suggSel ? `${ACCENT}22` : 'transparent',
                          borderLeft: `2px solid ${i===suggSel ? ACCENT : 'transparent'}`,
                          color: i===suggSel ? TEXT : MUTED}}>
                        <span style={{fontSize:9,fontFamily:MONO,fontWeight:700,color:kindColor,padding:'1px 4px',borderRadius:2,flexShrink:0,minWidth:24,textAlign:'center'}}>
                          {kindLabel}
                        </span>
                        <span style={{fontFamily:MONO,fontSize:12,flex:1}}>
                          <span style={{color:ACCENT,fontWeight:700}}>{s.label.slice(0, suggAnchor.word.length)}</span>
                          {s.label.slice(suggAnchor.word.length)}
                        </span>
                        {i === suggSel && <span style={{fontSize:9,color:MUTED,flexShrink:0}}>Tab</span>}
                      </div>
                    );
                  })}
                  </div>
                </div>
              )}
            </div>

            {/* Lint Errors */}
            {lintErrors.length>0&&(
              <div style={{background:'#1C1414',borderBottom:`1px solid #5C2020`,padding:'5px 14px',flexShrink:0,maxHeight:90,overflowY:'auto'}}>
                {lintErrors.map((e,i)=>(
                  <div key={i} style={{display:'flex',gap:8,alignItems:'flex-start',fontSize:12,fontFamily:MONO,color:'#F48771',lineHeight:'1.6'}}>
                    <span style={{color:RED,flexShrink:0,fontWeight:700}}>error</span>
                    <span style={{color:MUTED,flexShrink:0}}>L{e.line}</span>
                    <span>{e.msg}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Results resize handle */}
            {resultsOpen && (
              <div className="resize-handle-y" onMouseDown={startResultsDrag} style={{borderTop:`1px solid ${BORDER}44`}}/>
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
                        <button key={v} onClick={()=>setResultView(v)} className="btn-hover"
                          style={{padding:'2px 9px',borderRadius:2,border:`1px solid ${resultView===v?ACCENT:BORDER}`,background:resultView===v?`${ACCENT}20`:'transparent',color:resultView===v?ACCENT:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
                          {v==='table'?'Table':v==='chart'?'Bar':' Pie'}
                        </button>
                      ))}
                    </div>
                  </>}
                  {execErr&&<span style={{fontSize:11,color:RED,fontFamily:MONO,marginLeft:4}}>Error</span>}
                  <button onClick={()=>setResultsOpen(false)} title="Close results" className="btn-hover"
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
                              <th key={col} onClick={()=>{if(sortCol===col)setSortDir(d=>d==='asc'?'desc':'asc');else{setSortCol(col);setSortDir('asc');}}}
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
                <button onClick={()=>setResultsOpen(true)} className="btn-hover"
                  style={{marginLeft:'auto',padding:'2px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
                  Show Results
                </button>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'tablebuilder' ? (
        /* ── TABLE BUILDER TAB ── */
        <TableBuilder
          onRunSQL={(sql) => {
            setSQL(sql);
            try {
              const res = activeDb.run(sql);
              updateActive({ results: res, execErr: null });
              setSchemaVer(v => v + 1);
            } catch(e) {
              updateActive({ execErr: e.message, results: null });
            }
          }}
          onSendToEditor={(sql) => { setSQL(sql); setTab('editor'); }}
        />
      ) : tab === 'erdiagram' ? (
        /* ── ER DIAGRAM TAB ── */
        <ERDiagram schema={schema} schemaVer={schemaVer + folderVer + activeFolderId} />
      ) : tab === 'practice' ? (
        /* ── PRACTICE TAB ── */
        <PracticeTab activeDb={activeDb} isMobile={isMobile} />
      ) : (
        /* ── COOKBOOK TAB ── */
        <div style={{display:'flex',flex:1,overflow:'hidden',flexDirection:isMobile?'column':'row'}}>
          {/* Category Sidebar */}
          {(!isMobile||cookSidebarOpen)&&(
            <aside style={{width:isMobile?'100%':190,maxHeight:isMobile?200:'none',borderRight:isMobile?'none':`1px solid ${BORDER}`,borderBottom:isMobile?`1px solid ${BORDER}`:'none',background:SURF,overflowY:'auto',flexShrink:0}}>
              <div style={{padding:'8px 12px 6px',fontSize:10,fontWeight:700,letterSpacing:'0.1em',color:MUTED,textTransform:'uppercase',fontFamily:SANS,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                <span>Categories</span>
                {isMobile&&<button onClick={()=>setCookSidebarOpen(false)} style={{background:'transparent',border:'none',color:MUTED,cursor:'pointer',fontSize:14,lineHeight:1,padding:'0 2px'}}>✕</button>}
              </div>
              <div style={{display:'flex',flexDirection:isMobile?'row':'column',flexWrap:isMobile?'wrap':'nowrap',gap:isMobile?2:0,padding:isMobile?'4px 8px 8px':0}}>
                {COOKBOOK.map(cat=>(
                  <div key={cat.id} onClick={()=>{setCookCat(cat.id);if(isMobile)setCookSidebarOpen(false);}} className="schema-row"
                    style={{display:'flex',alignItems:'center',gap:8,padding:isMobile?'5px 10px':'7px 14px',cursor:'pointer',
                      background:cookCat===cat.id?`${ACCENT}18`:'transparent',
                      borderLeft:isMobile?'none':`2px solid ${cookCat===cat.id?ACCENT:'transparent'}`,
                      borderRadius:isMobile?3:0,
                      border:isMobile?`1px solid ${cookCat===cat.id?ACCENT:BORDER}`:undefined,
                      transition:'background 0.1s'}}>
                    <span style={{fontSize:12,fontFamily:MONO,fontWeight:cookCat===cat.id?600:400,color:cookCat===cat.id?TEXT:MUTED}}>{cat.label}</span>
                  </div>
                ))}
              </div>
            </aside>
          )}

          {/* Snippet Grid */}
          <div style={{flex:1,overflowY:'auto',padding:isMobile?12:20}}>
            {isMobile&&!cookSidebarOpen&&(
              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}>
                <button onClick={()=>setCookSidebarOpen(true)} className="btn-hover"
                  style={{padding:'4px 10px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer'}}>
                  ☰ Categories
                </button>
                <span style={{fontSize:12,color:TEXT,fontFamily:MONO,fontWeight:600}}>{COOKBOOK.find(c=>c.id===cookCat)?.label}</span>
              </div>
            )}
            {COOKBOOK.filter(c=>c.id===cookCat).map(cat=>(
              <div key={cat.id}>
                <h2 style={{margin:'0 0 14px',fontSize:14,fontWeight:600,color:TEXT,textAlign:'left',fontFamily:SANS,letterSpacing:'0.01em'}}>
                  {cat.label}
                  <span style={{marginLeft:10,fontSize:11,fontWeight:400,color:MUTED}}>{cat.items.length} snippets</span>
                </h2>
                <div style={{display:'grid',gridTemplateColumns:`repeat(auto-fill,minmax(${isMobile?'260px':'380px'},1fr))`,gap:isMobile?10:14}}>
                  {cat.items.map((item,idx)=>(
                    <div key={idx} className="snippet-card" style={{background:SURF,border:`1px solid ${BORDER}`,borderRadius:2,overflow:'hidden',transition:'border-color 0.12s'}}>
                      <div style={{padding:'10px 14px 8px',display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                        <div style={{minWidth:0,flex:1}}>
                          <div style={{fontSize:12,fontWeight:600,color:TEXT,marginBottom:3,fontFamily:SANS}}>{item.title}</div>
                          <div style={{fontSize:11,color:MUTED,lineHeight:'1.4',fontFamily:SANS}}>{item.desc}</div>
                        </div>
                        <div style={{display:'flex',gap:5,marginLeft:12,flexShrink:0}}>
                          <button onClick={()=>copySnippet(item.sql,`${cat.id}-${idx}`)} className="btn-hover"
                            style={{padding:'3px 9px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer',whiteSpace:'nowrap'}}>
                            {copiedSnippet===`${cat.id}-${idx}`?'Copied':'Copy'}
                          </button>
                          <button onClick={()=>{setSQL(item.sql);setTab('editor');}} className="btn-hover"
                            style={{padding:'3px 9px',background:BLUE,border:'none',borderRadius:2,color:'#fff',fontSize:11,fontFamily:SANS,cursor:'pointer',whiteSpace:'nowrap'}}>
                            Run
                          </button>
                        </div>
                      </div>
                      <pre style={{margin:0,padding:'8px 14px 10px',background:BG,fontSize:isMobile?11:12,fontFamily:MONO,lineHeight:'1.6',overflowX:'auto',color:TEXT,textAlign:'left'}} dangerouslySetInnerHTML={{__html:highlight(item.sql)}}/>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Bar */}
      <div style={{display:'flex',alignItems:'stretch',height:22,background:BLUE,fontSize:11,fontFamily:MONO,color:'rgba(255,255,255,0.9)',flexShrink:0}}>
        <span style={{padding:'0 10px',display:'flex',alignItems:'center',gap:5,borderRight:'1px solid rgba(255,255,255,0.15)',color:lintErrors.length?'#FFD2CE':'rgba(255,255,255,0.9)'}}>
          {lintErrors.length?`⚠ ${lintErrors.length} problem${lintErrors.length>1?'s':''}`:'✓ No problems'}
        </span>
        <span style={{padding:'0 10px',display:'flex',alignItems:'center',borderRight:'1px solid rgba(255,255,255,0.15)'}}>
          {activeFolder?.name}
        </span>
        <span style={{padding:'0 10px',display:'flex',alignItems:'center',borderRight:'1px solid rgba(255,255,255,0.15)'}}>Tables: {Object.keys(schema).length}</span>
        {sortedResult&&<span style={{padding:'0 10px',display:'flex',alignItems:'center'}}>Last: {sortedResult.rows.length} rows</span>}
        <span style={{marginLeft:'auto',padding:'0 10px',display:'flex',alignItems:'center',borderLeft:'1px solid rgba(255,255,255,0.15)'}}>{lineCount} lines · SQL · UTF-8</span>
      </div>
    </div>
  );
}