import { BORDER, MONO, MUTED, RED } from '../theme.js';

function LintErrorsPanel({ lintErrors }) {
  if (lintErrors.length === 0) return null;
  return (
    <div style={{background:'#1C1414',borderBottom:`1px solid #5C2020`,padding:'5px 14px',flexShrink:0,maxHeight:90,overflowY:'auto'}}>
      {lintErrors.map((e,i)=>(
        <div key={i} style={{display:'flex',gap:8,alignItems:'flex-start',fontSize:12,fontFamily:MONO,color:'#F48771',lineHeight:'1.6'}}>
          <span style={{color:RED,flexShrink:0,fontWeight:700}}>error</span>
          <span style={{color:MUTED,flexShrink:0}}>L{e.line}</span>
          <span>{e.msg}</span>
        </div>
      ))}
    </div>
  );
}

export { LintErrorsPanel };
