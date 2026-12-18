import { tokenize } from '../domain/sql/tokenizer.js'

const HL = {kw:'#569CD6',fn:'#DCDCAA',string:'#CE9178',number:'#B5CEA8',comment:'#6A9955',op:'#C9D1D9',ident:'#9CDCFE',punct:'#6E7681'};

function highlight(sql) {
  return tokenize(sql).map(tok => {
    const e = tok.v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const c = HL[tok.t];
    return (c && tok.t !== 'ws') ? `<span style="color:${c}">${e}</span>` : e;
  }).join('');
}

export { highlight }
