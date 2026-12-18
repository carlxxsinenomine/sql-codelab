import { tokenize } from './tokenizer.js'
import { SQLParser } from './parser.js'

function lint(sql){
  const errors=[];let depth=0,inStr=false,strCh='';
  const lines=sql.split('\n');
  for(let li=0;li<lines.length;li++){
    const line=lines[li];let inLC=false;
    for(let ci=0;ci<line.length;ci++){
      const ch=line[ci];
      if(inLC)continue;
      if(inStr){if(ch===strCh)inStr=false;continue;}
      if(ch==='-'&&line[ci+1]==='-'){inLC=true;continue;}
      if(ch==="'"||ch==='"'){inStr=true;strCh=ch;continue;}
      if(ch==='(')depth++;
      if(ch===')'){depth--;if(depth<0){errors.push({line:li+1,col:ci+1,msg:'Unexpected closing parenthesis',sev:'error'});depth=0;}}
    }
  }
  if(inStr)errors.push({line:lines.length,col:1,msg:'Unclosed string literal',sev:'error'});
  if(depth>0)errors.push({line:lines.length,col:1,msg:`${depth} unclosed parenthesis`,sev:'error'});
  sql.split(';').map(s=>s.trim()).filter(Boolean).forEach(s=>{
    try{new SQLParser(tokenize(s)).stmt();}
    catch(e){errors.push({line:1,col:1,msg:e.message,sev:'error'});}
  });
  return errors;
}

export { lint }
