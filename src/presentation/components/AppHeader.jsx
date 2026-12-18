import { ACCENT, AMBER, BG, BORDER, MONO, MUTED, RED, SANS, TEXT } from '../theme.js';

const TABS = [
  { id: 'editor', label: 'Editor' },
  { id: 'tablebuilder', label: 'Table Builder' },
  { id: 'cookbook', label: 'Cookbook' },
  { id: 'erdiagram', label: 'ER Diagram' },
  { id: 'practice', label: 'Practice' },
];

function AppHeader({ tab, onSelectTab, lintErrors }) {
  return (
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
        {TABS.map(t=>(
          <button key={t.id} onClick={()=>onSelectTab(t.id)} className="btn-hover" style={{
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
  );
}

export { AppHeader };
