import { COOKBOOK } from '../../application/content.js';
import { highlight } from '../highlight.js';
import { ACCENT, BG, BLUE, BORDER, MONO, MUTED, SANS, SURF, TEXT } from '../theme.js';

function CookbookTab({
  isMobile,
  cookCat,
  onSelectCategory,
  cookSidebarOpen,
  onOpenSidebar,
  onCloseSidebar,
  copiedSnippet,
  onCopySnippet,
  onRunSnippet,
}) {
  return (
    <div style={{display:'flex',flex:1,overflow:'hidden',flexDirection:isMobile?'column':'row'}}>
      {/* Category Sidebar */}
      {(!isMobile||cookSidebarOpen)&&(
        <aside style={{width:isMobile?'100%':190,maxHeight:isMobile?200:'none',borderRight:isMobile?'none':`1px solid ${BORDER}`,borderBottom:isMobile?`1px solid ${BORDER}`:'none',background:SURF,overflowY:'auto',flexShrink:0}}>
          <div style={{padding:'8px 12px 6px',fontSize:10,fontWeight:700,letterSpacing:'0.1em',color:MUTED,textTransform:'uppercase',fontFamily:SANS,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            <span>Categories</span>
            {isMobile&&<button onClick={onCloseSidebar} style={{background:'transparent',border:'none',color:MUTED,cursor:'pointer',fontSize:14,lineHeight:1,padding:'0 2px'}}>✕</button>}
          </div>
          <div style={{display:'flex',flexDirection:isMobile?'row':'column',flexWrap:isMobile?'wrap':'nowrap',gap:isMobile?2:0,padding:isMobile?'4px 8px 8px':0}}>
            {COOKBOOK.map(cat=>(
              <div key={cat.id} onClick={()=>onSelectCategory(cat.id)} className="schema-row"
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
            <button onClick={onOpenSidebar} className="btn-hover"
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
                      <button onClick={()=>onCopySnippet(item.sql,`${cat.id}-${idx}`)} className="btn-hover"
                        style={{padding:'3px 9px',background:'transparent',border:`1px solid ${BORDER}`,borderRadius:2,color:MUTED,fontSize:11,fontFamily:SANS,cursor:'pointer',whiteSpace:'nowrap'}}>
                        {copiedSnippet===`${cat.id}-${idx}`?'Copied':'Copy'}
                      </button>
                      <button onClick={()=>onRunSnippet(item.sql)} className="btn-hover"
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
  );
}

export { CookbookTab };
