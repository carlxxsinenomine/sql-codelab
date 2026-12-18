import { BLUE, MONO } from '../theme.js';

function StatusBar({ lintErrors, activeFolderName, tableCount, sortedResult, lineCount }) {
  return (
    <div style={{display:'flex',alignItems:'stretch',height:22,background:BLUE,fontSize:11,fontFamily:MONO,color:'rgba(255,255,255,0.9)',flexShrink:0}}>
      <span style={{padding:'0 10px',display:'flex',alignItems:'center',gap:5,borderRight:'1px solid rgba(255,255,255,0.15)',color:lintErrors.length?'#FFD2CE':'rgba(255,255,255,0.9)'}}>
        {lintErrors.length?`⚠ ${lintErrors.length} problem${lintErrors.length>1?'s':''}`:'✓ No problems'}
      </span>
      <span style={{padding:'0 10px',display:'flex',alignItems:'center',borderRight:'1px solid rgba(255,255,255,0.15)'}}>
        {activeFolderName}
      </span>
      <span style={{padding:'0 10px',display:'flex',alignItems:'center',borderRight:'1px solid rgba(255,255,255,0.15)'}}>Tables: {tableCount}</span>
      {sortedResult&&<span style={{padding:'0 10px',display:'flex',alignItems:'center'}}>Last: {sortedResult.rows.length} rows</span>}
      <span style={{marginLeft:'auto',padding:'0 10px',display:'flex',alignItems:'center',borderLeft:'1px solid rgba(255,255,255,0.15)'}}>{lineCount} lines · SQL · UTF-8</span>
    </div>
  );
}

export { StatusBar };
