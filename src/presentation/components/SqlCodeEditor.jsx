import { highlight } from '../highlight.js';
import { BG, BORDER, MONO, TEXT } from '../theme.js';
import { AutocompleteDropdown } from './AutocompleteDropdown.jsx';

const EDITOR_STYLE = {
  fontFamily: MONO,
  fontSize: '13px',
  lineHeight: '1.65',
  padding: '12px 16px 12px 60px',
  tabSize: 2,
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-all',
  textAlign: 'left',
  letterSpacing: 'normal',
};

function SqlCodeEditor({ value, onChange, editor, style }) {
  const {
    taRef,
    hlRef,
    lnRef,
    suggListRef,
    suggestions,
    suggSel,
    suggAnchor,
    clearSuggestions,
    onScroll,
    computeSuggestions,
    applySuggestion,
    onKeyDown,
  } = editor;
  const highlighted = highlight(value);
  const lineCount = value.split('\n').length;

  return (
    <div style={{position:'relative',overflow:'hidden',...style}}>
      {/* Line numbers */}
      <div ref={lnRef} style={{position:'absolute',left:0,top:0,bottom:0,width:44,background:BG,borderRight:`1px solid ${BORDER}22`,overflowY:'hidden',pointerEvents:'none',zIndex:2}}>
        <div style={{...EDITOR_STYLE,padding:'12px 8px 12px 0',color:'#4E4E4E',textAlign:'right',userSelect:'none',fontSize:'13px'}}>
          {Array.from({length:lineCount},(_,i)=>`${i+1}\n`).join('')}
        </div>
      </div>
      {/* Highlight overlay */}
      <pre ref={hlRef} aria-hidden
        style={{...EDITOR_STYLE,position:'absolute',top:0,left:0,right:0,bottom:0,margin:0,overflow:'hidden',pointerEvents:'none',zIndex:1,color:TEXT,background:BG}}
        dangerouslySetInnerHTML={{__html:highlighted+'<br/>'}}/>
      {/* Textarea */}
      <textarea ref={taRef} value={value}
        onChange={e=>{ onChange(e.target.value); computeSuggestions(e.target); }}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        onBlur={()=>setTimeout(()=>{ clearSuggestions(); }, 150)}
        spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off"
        style={{...EDITOR_STYLE,position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%',background:'transparent',color:'transparent',caretColor:TEXT,zIndex:3,overflowY:'auto',overflowX:'auto',resize:'none',outline:'none',border:'none'}}/>
      {/* Autocomplete dropdown */}
      {suggestions.length > 0 && suggAnchor && (
        <AutocompleteDropdown
          suggestions={suggestions}
          suggSel={suggSel}
          suggAnchor={suggAnchor}
          listRef={suggListRef}
          onApply={applySuggestion}
        />
      )}
    </div>
  );
}

export { SqlCodeEditor };
