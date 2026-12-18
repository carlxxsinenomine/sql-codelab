import { ACCENT, BORDER, GREEN, MONO, MUTED, SURF, SURF2, TEXT } from '../theme.js';

function AutocompleteDropdown({ suggestions, suggSel, suggAnchor, listRef, onApply }) {
  return (
    <div style={{position:'absolute',top:suggAnchor.top,left:Math.min(suggAnchor.left, 'calc(100% - 220px)'),zIndex:20,
      background:SURF2,border:`1px solid ${BORDER}`,borderRadius:2,overflow:'hidden',
      boxShadow:'0 4px 16px rgba(0,0,0,0.5)',minWidth:180,maxWidth:260,pointerEvents:'all'}}>
      <div style={{padding:'3px 8px',fontSize:10,color:MUTED,fontFamily:MONO,letterSpacing:'0.06em',borderBottom:`1px solid ${BORDER}`,background:SURF,whiteSpace:'nowrap'}}>
        SUGGESTIONS &nbsp;<span style={{opacity:0.5}}>&#x2191;&#x2193; Tab Esc</span>
      </div>
      <div ref={listRef} style={{maxHeight:200,overflowY:'auto',overflowX:'hidden'}}>
        {suggestions.map((s, i) => {
          const kindColor = s.kind==='kw'?ACCENT:s.kind==='fn'?'#DCDCAA':s.kind==='tbl'?GREEN:'#9CDCFE';
          const kindLabel = s.kind==='kw'?'kw':s.kind==='fn'?'fn':s.kind==='tbl'?'tbl':'col';
          return (
            <div key={i} onMouseDown={e2=>{e2.preventDefault(); onApply(s.label);}}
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
  );
}

export { AutocompleteDropdown };
