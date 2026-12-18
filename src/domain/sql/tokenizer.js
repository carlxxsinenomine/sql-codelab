import { SQL_KW, SQL_FN } from './keywords.js'

function tokenize(input) {
  const toks = []; let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) { let j=i; while(j<input.length&&/\s/.test(input[j]))j++; toks.push({t:'ws',v:input.slice(i,j),s:i}); i=j; continue; }
    if (ch==='-'&&input[i+1]==='-') { let j=i; while(j<input.length&&input[j]!=='\n')j++; toks.push({t:'comment',v:input.slice(i,j),s:i}); i=j; continue; }
    if (ch==='/'&&input[i+1]==='*') { let j=i+2; while(j<input.length&&!(input[j]==='*'&&input[j+1]==='/'))j++; toks.push({t:'comment',v:input.slice(i,j+2),s:i}); i=j+2; continue; }
    if (ch==="'"||ch==='"') { let q=ch,j=i+1; while(j<input.length&&input[j]!==q)j++; toks.push({t:'string',v:input.slice(i,j+1),s:i}); i=j+1; continue; }
    if (ch==='`') { let j=i+1; while(j<input.length&&input[j]!=='`')j++; toks.push({t:'ident',v:input.slice(i+1,j),s:i}); i=j+1; continue; }
    if (/\d/.test(ch)||(ch==='.'&&/\d/.test(input[i+1]||''))) { let j=i; while(j<input.length&&/[\d.]/.test(input[j]))j++; toks.push({t:'number',v:input.slice(i,j),s:i}); i=j; continue; }
    if (/[a-zA-Z_]/.test(ch)) { let j=i; while(j<input.length&&/\w/.test(input[j]))j++; const w=input.slice(i,j),u=w.toUpperCase(); toks.push({t:SQL_KW.has(u)?'kw':SQL_FN.has(u)?'fn':'ident',v:w,s:i}); i=j; continue; }
    const two=input.slice(i,i+2);
    if(['<=','>=','!=','<>','||'].includes(two)){toks.push({t:'op',v:two,s:i});i+=2;continue;}
    if(/[=<>+\-*/!%]/.test(ch)){toks.push({t:'op',v:ch,s:i});i++;continue;}
    toks.push({t:/[(),;.[\]]/.test(ch)?'punct':'unknown',v:ch,s:i}); i++;
  }
  return toks;
}

export { tokenize }
